import re, json, sys, subprocess, os, zipfile, hashlib, concurrent.futures as cf, urllib.request, uuid
from pathlib import Path

os.chdir("/opt/slots200")


def run(*args):
    return subprocess.check_output(list(args), text=True).strip()


ds = Path("domains.txt").read_text().split()
ids = json.loads(Path("stats.json").read_text())
assert len(ds) == len(set(ids.values())) == len(ids) == 200 and set(ds) == set(ids)
assert all(str(uuid.UUID(ids[d])) == ids[d] for d in ds)
assert all(re.fullmatch(r"[a-z]+[.]com", d) for d in ds)
p = Path("slots-200.zip")
assert (
    hashlib.sha256(p.read_bytes()).hexdigest()
    == "12a3844f61eee7f5e372f02058bac3b1586fb857979ba375cc0325f181cf73d6"
)
root = Path("release-6e46ab55")
if not root.exists():
    with zipfile.ZipFile(p) as z:
        z.extractall(root)
langcopy = {
    "pt-BR": "Usamos o Umami e a Cloudflare para medir visitas e visualizações de páginas.",
    "id-ID": "Kami menggunakan Umami dan Cloudflare untuk mengukur kunjungan dan tayangan halaman.",
    "en-PH": "We use Umami and Cloudflare to measure visits and page views.",
    "bn-BD": "ভিজিট ও পৃষ্ঠা দেখার সংখ্যা মাপতে আমরা Umami ও Cloudflare ব্যবহার করি।",
}
for d in ds:
    folder = root / "web" / d
    files = list(folder.glob("*.html"))
    assert len(files) == 20
    tag = f'<script defer src="https://stats.brasilgiro.com/script.js" data-website-id="{ids[d]}" data-domains="{d}" data-do-not-track="true"></script>'
    for f in files:
        t = f.read_text()
        if "data-website-id=" not in t:
            t = t.replace("</head>", tag + "</head>")
            if f.name in ["sobre.html", "tentang.html", "about.html", "porichoy.html"]:
                lang = re.search('<html lang="(.*?)"', t)[1]
                t = t.replace("<h2>", "<p>" + langcopy[lang] + "</p><h2>", 1)
            f.write_text(t)
        assert t.count(tag) == t.count("data-website-id=") == 1
base = run("docker", "image", "inspect", "nginx:alpine", "--format", "{{.Id}}")
assert base == "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8"
name = "slots200-6e46ab55"
conf = dict(
    name="slots200",
    services={
        "magazines": dict(
            container_name=name,
            image=base,
            pull_policy="never",
            restart="unless-stopped",
            networks=["gateway"],
            volumes=[
                "./release-6e46ab55/web:/srv/web:ro",
                "./release-6e46ab55/servers.conf:/etc/nginx/conf.d/default.conf:ro",
            ],
            security_opt=["no-new-privileges:true"],
            logging={
                "driver": "json-file",
                "options": {"max-size": "8m", "max-file": "3"},
            },
        )
    },
    networks={"gateway": {"external": True, "name": "br-id100"}},
)
Path("production.json").write_text(json.dumps(conf, indent=2))
cmd = ["docker", "compose", "-f", "production.json"]
run(*cmd, "config", "--quiet")
run(*cmd, "run", "--rm", "--no-deps", "magazines", "nginx", "-t")
run(*cmd, "up", "-d", "--no-build")
ip = run(
    "docker",
    "inspect",
    name,
    "--format",
    '{{(index .NetworkSettings.Networks "br-id100").IPAddress}}',
)


def test(d):
    folder = root / "web" / d
    files = [f for f in folder.rglob("*") if f.is_file()]
    for file in files:
        path = (
            "/"
            if file.name == "index.html"
            else "/" + file.relative_to(folder).as_posix()
        )
        response = urllib.request.urlopen(
            urllib.request.Request("http://" + ip + path, headers={"Host": d}),
            timeout=8,
        )
        assert response.status == 200 and response.read() == file.read_bytes(), (
            d,
            path,
        )
    return len(files)


with cf.ThreadPoolExecutor(8) as pool:
    counts = list(pool.map(test, ds))
Path("tested.json").write_text(
    json.dumps(dict(image=base, domains=ds, files=sum(counts)))
)
print(len(ds), sum(counts), "local nginx OK")
