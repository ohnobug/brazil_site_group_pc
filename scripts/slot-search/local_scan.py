"""Collect rendered response metadata and internal links, no personal data."""

import base64
import concurrent.futures
import gzip
import json
import sys
from pathlib import Path

from access import remote
from market_plan import read, save


def scan(k):
    ds = {
        d: v["r"]
        for d, v in read("../market-20261218/plan.json").items()
        if v["k"] == k
    }
    skip = [
        d
        for d, v in read("../market-20261218/" + k + "-snap.json").items()
        if v[0] == "BR" and "data-guia-br=" not in v[2]
    ]
    assert "telamundo.com.br" not in ds
    src = r"""
from pathlib import Path
import json,subprocess,gzip,base64,concurrent.futures,hashlib,re,html,urllib.parse as url
root=Path(FOLDER)
edge=json.loads(subprocess.check_output(['docker','inspect',EDGE]))[0]
before=dict(gateway=edge['Image'],container=edge['Id'],version=edge['Config']['Image'],mounts=[(m['Source'],m['Destination'])for m in edge['Mounts']],upstreams=subprocess.check_output(['docker','ps','--no-trunc','--format','{{.Names}} {{.Image}} {{.ID}}']).decode().splitlines(),sha256={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [*root.glob('*.conf'),*root.glob('*.inc'),*root.glob('promotions-20261216/*.inc')]})
def request(d,u):
 p=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','14','-w','\n%{http_code}','https://'+d+u],capture_output=True)
 h,_,c=p.stdout.decode('utf8','replace').rpartition('\n')
 return c,h
def fetch(d):
 c,s=request(d,'/sitemap.xml')
 urls=re.findall(r'<loc>https://'+re.escape(d)+r'(/[^<]*)</loc>',s)
 return urls
def clean(h):return ' '.join(html.unescape(re.sub('<[^>]*>',' ',h)).split())
def page(t):
 d,u=t
 c,h=request(d,u)
 def extract(p):
  m=re.search(p,h,re.S|re.I)
  return m[1] if m else ''
 main=extract(r'<main\b[^>]*>(.*?)</main>') or h
 body=clean(re.sub(r'<(style|script|nav|footer|aside)\b.*?</\1>', '',main,flags=re.S|re.I))
 links=set()
 for a in re.findall(r'<a\s[^>]*?href="([^"]+)"',h):
  if a.startswith(('#','mailto:','javascript:','tel:')):continue
  a=url.urlsplit(url.urljoin('https://'+d+u,html.unescape(a)))
  if a.hostname==d and not a.query:links.add(a.path)
 return [d,u,c,extract(r'<html[^>]*lang="([^"]+)"'),extract(r'<title>(.*?)</title>'),clean(extract(r'<h1[^>]*>(.*?)</h1>')),extract(r'<meta name="description" content="([^"]+)"'),extract(r'<link[^>]*rel="canonical"[^>]*href="([^"]+)"'),'noindex' in h[:3200],len(body),sorted(links),body[:220],h.count('data-website-id='),h.count('data-country-promotion='),h.count('data-slot-reading='),h.count('</main>'),h.count('</article>'),re.findall(r'<meta property="og:title" content="([^"]*)"',h)[:1],hashlib.sha256(body.encode()).hexdigest()]
with concurrent.futures.ThreadPoolExecutor(5)as pool:
 maps=dict(zip(ds,pool.map(fetch,ds)))
 todo=[(d,u)for d,urls in maps.items() if d not in skip for u in sorted(set(urls)) if re.fullmatch('/[a-zA-Z0-9._/-]*',u) and '..'not in u]
 pages=list(pool.map(page,todo))
print(base64.b64encode(gzip.compress(json.dumps([before,maps,pages],ensure_ascii=False).encode(),3)).decode())
"""
    res = json.loads(
        gzip.decompress(
            base64.b64decode(
                remote(k, "ds=" + repr(ds) + "\nskip=" + repr(skip) + "\n" + src)
            )
        )
    )
    for name, obj in zip(["before", "maps", "pages"], res):
        dest = k + "-" + name + ".json"
        assert not Path(dest).exists()
        save(dest, obj)
    print(k, len(res[1]), len(res[2]), flush=True)


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(pool.map(scan, sys.argv[1:] or ["br", "asia", "new"]))
