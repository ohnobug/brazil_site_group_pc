# Read-only captures for offline browser verification. Never executes remote analytics.
import sys,hashlib,requests,json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin,urlsplit
from bs4 import BeautifulSoup
root=Path(sys.argv[1])
cache=root/'cache'
cache.mkdir(exist_ok=True)
targets={}
for f in sorted((root/'html').glob('*.html')):
    b=BeautifulSoup(f.read_text(encoding='utf8'),'html.parser')
    for n in b.select('link[rel=stylesheet][href],script[src],main img[src],header img[src]'):
        u=urljoin('https://'+f.stem+'/',n.get('src') or n.get('href'))
        parsed=urlsplit(u)
        if parsed.hostname!=f.stem or '/_country-promotion/' in u or 'cdn-cgi' in u or '/_reading-art' in u or '/nusantara3/editorial' in u:continue
        if n.name=='img' and (not n.find_parent('a') or n.find_parent('details')):continue
        key=parsed.path+('?' + parsed.query if parsed.query else '')
        if key.startswith('/assets/') or key.startswith('/css/') or key.startswith('/js/'):key=u
        targets.setdefault(key,u)
(root/'cache-urls.json').write_text(json.dumps(targets),encoding='utf8')
def get(pair):
    k,u=pair
    dest=cache/hashlib.sha256(k.encode()).hexdigest()
    if dest.is_file():return
    try:
        r=requests.get(u,proxies={'https':'http://127.0.0.1:7891'},timeout=12)
        if r.ok and 'html' not in r.headers.get('Content-Type','') and len(r.content)<4500000:dest.write_bytes(r.content)
    except requests.RequestException:pass
with ThreadPoolExecutor(10) as pool:
    list(pool.map(get,sorted(targets.items(),key=lambda it:'.css' not in it[0] and '.js' not in it[0])))
print(len(targets),len(list(cache.glob('*'))))
