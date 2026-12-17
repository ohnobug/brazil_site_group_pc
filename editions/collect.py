from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests,sys,json,hashlib
from bs4 import BeautifulSoup
out=Path(sys.argv[1])/'html'
out.mkdir(parents=True,exist_ok=True)
inventory=json.loads(Path('inventory.json').read_text(encoding='utf8'))
examples='pgpawana.com merantireel.com pgkesumba.com pglamuru.com embunreel.com'.split()
def get(d):
    p=out/(d+'.html')
    if p.exists():return
    for n in range(3):
        try:
            r=requests.get('https://'+d+'/',proxies=dict(https='http://127.0.0.1:7891'),timeout=15)
            r.raise_for_status()
            assert r.url.split('/')[2].removeprefix('www.')==d and b'<body' in r.content.lower()
            p.write_bytes(r.content)
            return
        except Exception as e:err=repr(e)[:90]
    print(d,err,flush=True)
with ThreadPoolExecutor(10) as pool:list(pool.map(get,examples+sorted(set(inventory)-set(examples))))
print('pages',len(list(out.glob('*.html'))))
