from pathlib import Path
import os, json, subprocess, time

os.chdir("/opt/slots200")
ds = Path("domains.txt").read_text().split()
routes = json.loads(Path("routes.json").read_text())
assert len(set(ds)) == len(ds) == 200 and {r[0] for r in routes if r[1]} == {
    h for d in ds for h in [d, "www." + d]
}
C = Path("/opt/br-id100/certs")


def valid(d, cert):
    return cert.exists() and all(
        "does match"
        in subprocess.check_output(
            ["openssl", "x509", "-in", str(cert), "-checkhost", h, "-noout"], text=True
        )
        for h in (d, "www." + d)
    )


for i in range(0, len(ds), 10):
    group = ds[i : i + 10]
    name = "slots200-set-%02d" % (i // 10 + 1)
    cert = C / "live" / name / "fullchain.pem"
    if not all(valid(d, cert) for d in group):
        assert not cert.exists()
        cmd = [
            "docker",
            "run",
            "--rm",
            "-v",
            str(C) + ":/etc/letsencrypt",
            "-v",
            "/opt/br-id100/acme:/var/www",
            "certbot/certbot@sha256:4f127fb6dd85678252f90895a50ff724508d0623f159c8c846fb4203a012b430",
            "certonly",
            "--webroot",
            "-w",
            "/var/www",
            "--non-interactive",
            "--cert-name",
            name,
            "--keep-until-expiring",
        ]
        for d in group:
            cmd.extend(["-d", d, "-d", "www." + d])
        r = subprocess.run(cmd)
        if r.returncode:
            raise RuntimeError(name)
    assert all(valid(d, cert) for d in group)
    print("verified", name, flush=True)
