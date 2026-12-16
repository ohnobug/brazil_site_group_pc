"""Bundle the public roots separately from private editorial sources and QA files."""

from build import *
from zipfile import ZipFile, ZIP_DEFLATED


def package():
    sites = load(WORK / "ready.json")
    for name in ("qa.json", "smoke.json", "shots/issues.json"):
        data = load(WORK / name)
        assert not (data.get("issues") if isinstance(data, dict) else data), name
    assert len(sites) == 200 and len({s["domain"] for s in sites}) == 200
    assert load(WORK / "qa.json")["counts"]["articles"] == sum(
        len(s["pairs"]) for s in sites
    )
    cfg = [
        "server_names_hash_bucket_size 128;",
        "server_names_hash_max_size 2048;",
        "server { listen 80 default_server; server_name _; return 404; }",
    ]
    files = []
    for site in sites:
        domain = site["domain"]
        assert re.fullmatch("[a-z]+[.]com", domain)
        cfg.append(f"""server {{
  listen 80;
  server_name www.{domain};
  return 301 https://{domain}$request_uri;
}}
server {{
  listen 80;
  server_name {domain};
  root /srv/web/{domain};
  index index.html;
  charset utf-8;
  add_header X-Content-Type-Options nosniff;
  location = /index.html {{ if ($request_uri ~ "^/index[.]html") {{ return 301 https://{domain}/; }} }}
  location / {{ try_files $uri $uri/ =404; }}
}}""")
        folder = WORK / "web" / domain
        files.extend(
            f
            for f in folder.rglob("*")
            if f.is_file()
            and f.suffix in {".html", ".js", ".css", ".svg", ".webp", ".txt", ".xml"}
        )
    textfile(WORK / "servers.conf", "\n".join(cfg))
    textfile(
        WORK / "compose.yaml",
        """name: slots200
services:
  magazines:
    image: nginx:stable-alpine
    restart: unless-stopped
    ports:
      - "127.0.0.1:8216:80"
    volumes:
      - ./web:/srv/web:ro
      - ./servers.conf:/etc/nginx/conf.d/default.conf:ro
""",
    )
    files.extend([WORK / "servers.conf", WORK / "compose.yaml"])

    def bundle(name, paths):
        with ZipFile(WORK / name, "w", compression=ZIP_DEFLATED, compresslevel=4) as z:
            for f in sorted(paths):
                z.write(f, f.relative_to(WORK))
        with ZipFile(WORK / name) as z:
            assert not z.testzip()
            print(name, len(z.namelist()), (WORK / name).stat().st_size)

    bundle("slots-200.zip", files)
    sources = [
        WORK / name
        for name in [
            "domains-200-ip.csv",
            "inventory.json",
            "sites.json",
            "ready.json",
            "headlines.json",
            "qa.json",
            "smoke.json",
            "overlap.json",
            "similarity.csv",
            "sites-200.csv",
            "content-index.csv",
        ]
    ]
    for section in ["revised", "final", "heads", "art", "weekly"]:
        sources.extend(
            f
            for f in (WORK / section).rglob("*")
            if f.is_file() and f.suffix in {".json", ".webp"}
        )
    bundle("editorial-inputs-private.zip", sources)
    textfile(
        WORK / "SHA256SUMS.txt",
        "".join(
            hashlib.sha256((WORK / f).read_bytes()).hexdigest() + "  " + f + "\n"
            for f in ["slots-200.zip", "editorial-inputs-private.zip"]
        ),
    )


if __name__ == "__main__":
    package()
