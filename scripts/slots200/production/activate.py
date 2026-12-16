from pathlib import Path
import hashlib, os, sys, json, subprocess, time, concurrent.futures as cf, re, urllib.request

os.chdir("/opt/slots200")
P = Path("/opt/br-id100/conf")
target = P / "slots200.conf"


def cmd(*args):
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT).strip()


def reload():
    for args in [["-t"], ["-s", "reload"]]:
        result = subprocess.run(
            ["docker", "exec", "br-id100-edge", "nginx", *args],
            capture_output=True,
            text=True,
        )
        print(result.stderr[:500], flush=True)
        assert result.returncode == 0 and "conflicting server name" not in result.stderr
    time.sleep(2)


def checkbase():
    cmd("sha256sum", "--quiet", "-c", "checkpoint/sha256")
    assert (
        cmd("docker", "inspect", "br-id100-edge", "--format", "{{.Image}}")
        == Path("checkpoint/edge-image.txt").read_text().strip()
    )
    assert not (
        set(Path("checkpoint/docker.txt").read_text().splitlines())
        - set(
            cmd(
                "docker",
                "ps",
                "--no-trunc",
                "--format",
                "{{.Names}} {{.Image}} {{.ID}}",
            ).splitlines()
        )
    )


def switch(n):
    checkbase()
    if target.exists():
        assert target.read_text() == Path("active.conf").read_text()
    if n:
        tmp = P / ".slots200.new"
        tmp.write_text(config(n))
        tmp.replace(target)
    else:
        target.rename(Path("withdrawn.conf"))
    reload()
    if n:
        Path("active.conf").write_text(target.read_text())


def config(n):
    out = "# Slots200 release 6e46ab55\nserver_names_hash_max_size 2048;\n"
    for i, d in enumerate(ds[:n]):
        cert = "slots200-set-%02d" % (i // 10 + 1)
        out += f"""server {{
 listen 80;
 listen 443 ssl;
 server_name {d} www.{d};
 ssl_certificate /etc/letsencrypt/live/{cert}/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/{cert}/privkey.pem;
 location ^~ /.well-known/acme-challenge/ {{ root /var/www; }}
 location / {{
  if ($host != {d}) {{ return 301 https://{d}$request_uri; }}
  set $forwarded "$scheme:$http_x_forwarded_proto";
  if ($forwarded !~ "https") {{ return 301 https://{d}$request_uri; }}
  set $magazine slots200-6e46ab55:80;
  proxy_set_header Host $host;
  proxy_pass http://$magazine;
  add_header Referrer-Policy strict-origin-when-cross-origin;
 }}
}}
"""
    return out


def verify(d):
    def fetch(host):
        return cmd(
            "curl",
            "-fsS",
            "-i",
            "--max-time",
            "12",
            "--resolve",
            host + ":443:127.0.0.1",
            "https://" + host + "/",
        )

    body = fetch(d)
    assert (
        'data-website-id="' + ids[d] + '"' in body
        and 'data-site="' + d[:-4] + '"' in body
    ), d
    assert "location: https://" + d + "/" in fetch("www." + d).lower(), d


def external(d):
    req = urllib.request.Request(
        "https://" + d + "/",
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        assert ids[d] in resp.read().decode(), d


ds = Path("domains.txt").read_text().split()
ids = json.loads(Path("stats.json").read_text())
assert len(set(ds)) == len(ds) == len(ids) == 200 and all(
    re.fullmatch("[a-z]+[.]com", d) for d in ds
)
assert json.loads(Path("tested.json").read_text())["domains"] == ds
if sys.argv[1] == "rollback":
    switch(0)
    print("routes withdrawn")
    sys.exit(0)
assert not target.exists() and not set(ds).intersection(
    Path("/opt/br-id100/domains.txt").read_text().split()
)
assert Path("issue.log").read_text().count("verified slots200-set-") == 20
previous = 0
for n in (10, 50, 100, 150, 200):
    try:
        switch(n)
        with cf.ThreadPoolExecutor(8) as pool:
            list(pool.map(verify, ds[previous:n]))
            list(pool.map(external, [ds[previous], ds[n - 1]]))
        checkbase()
        print("live", n, flush=True)
        previous = n
    except Exception:
        if target.exists() and target.read_text() == config(n):
            if previous:
                target.write_text(config(previous))
                Path("active.conf").write_text(config(previous))
            else:
                target.rename("failed.conf")
            reload()
        raise
Path("active.sha256").write_text(hashlib.sha256(target.read_bytes()).hexdigest())
