import json, sys, os, time, re, ssl, concurrent.futures as cf, urllib.request, hashlib
from pathlib import Path

os.chdir("/opt/slots200")
ds = Path("domains.txt").read_text().split()
ids = json.loads(Path("stats.json").read_text())
assert Path("active.sha256").exists()


def get(url):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 SiteGroup-Monitor/1.0"
        },
    )
    with urllib.request.urlopen(req, timeout=18) as r:
        return r.status, r.url, r.read().decode(), r.headers.get("cf-ray", "")


def test(d):
    row = dict(domain=d)
    for attempt in range(3):
        try:
            base = "https://" + d + "/"
            for kind, url in [
                ("root", base),
                ("www", "https://www." + d + "/"),
                ("http", "http://" + d + "/"),
                ("sitemap", base + "sitemap.xml"),
                ("article", None),
            ]:
                if kind == "article":
                    url = row["page"]
                code, final, body, ray = get(url)
                assert code == 200 and ray, (kind, "status")
                if kind == "sitemap":
                    urls = re.findall(r"<loc>(.*?)</loc>", body)
                    assert len(urls) == 19 and all(v.startswith(base) for v in urls)
                    row["page"] = next(v for v in urls if "-vs-" in v)
                    row["map"] = len(urls)
                    continue
                assert (
                    final == (base if kind != "article" else url)
                    and 'data-site="' + d[:-4] + '"' in body
                ), (kind, "domain")
                assert (
                    body.count('data-website-id="' + ids[d] + '"') == 1
                    and "stats.brasilgiro.com/script.js" in body
                ), (kind, "analytics")
                if kind == "article":
                    assert "data-tones" in body and '"@type": "Article"' in body
                row[kind] = code
                row["lang"] = re.search('<html lang="(.*?)"', body)[1]
            row.update(ok=True, umami=ids[d])
            row.pop("error", None)
            return row
        except Exception as e:
            row.update(ok=False, error=kind + " " + str(e)[:95])
            time.sleep(0.7 + attempt)
    return row


with cf.ThreadPoolExecutor(14) as pool:
    out = []
    for row in pool.map(test, ds):
        out.append(row)
        if len(out) % 25 == 0:
            print(len(out), sum(v["ok"] for v in out), flush=True)
Path("public.json").write_text(json.dumps(out))
print([r for r in out if not r["ok"]][:3], flush=True)
print("umami script", get("https://stats.brasilgiro.com/script.js")[0], flush=True)
