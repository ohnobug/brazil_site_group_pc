"""Build images separately; install one immutable tag with health-based rollback."""
import argparse
import re
import subprocess
import time
from pathlib import Path


def main():
    import fcntl
    parser = argparse.ArgumentParser()
    parser.add_argument("service", choices=["api", "admin", "pc"])
    parser.add_argument("image")
    parser.add_argument("--root", type=Path, default=Path("/opt/brazil-site-group"))
    args = parser.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9./:_@-]+", args.image):
        parser.error("Invalid image reference")
    path = args.root / "images.env"
    command = ["docker", "compose", "--env-file", str(path), "-f", str(args.root / "compose.yaml")]
    def up():
        subprocess.run([*command, "up", "-d", "--no-deps", "--force-recreate", args.service], check=True)
    with (args.root / ".release.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        before = path.read_text() if path.exists() else ""
        key = args.service.upper() + "_IMAGE"
        values = dict(line.split("=", 1) for line in before.splitlines() if "=" in line and not line.startswith("#"))
        previous_image = values.get(key)
        values[key] = args.image
        temporary = path.with_suffix(".tmp")
        temporary.write_text("".join(f"{name}={value}\n" for name, value in values.items()))
        temporary.replace(path)
        try:
            up()
            for _ in range(60):
                container = subprocess.check_output([*command, "ps", "-q", args.service], text=True).strip()
                if container:
                    status = subprocess.check_output(["docker", "inspect", "--format", "{{.State.Health.Status}}", container], text=True).strip()
                    if status == "healthy":
                        return
                    if status == "unhealthy":
                        break
                time.sleep(2)
            raise RuntimeError("New container did not pass its health check")
        except Exception:
            path.write_text(before)
            if previous_image:
                up()
            else:
                subprocess.run([*command, "stop", args.service], check=True)
            raise


if __name__ == "__main__":
    main()
