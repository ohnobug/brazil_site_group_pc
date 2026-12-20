"""Run from the audit folder using the existing pinned slot-search deployment session."""
import base64
import csv
import gzip
import json
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'slot-search'))
from access import remote

pin = json.loads((here/'before-canonical-20261220.json').read_bytes())
routes = {d:[] for d in pin['domains']}
with Path('../regional-100-2026-12-15/pages.csv').open(encoding='utf-8-sig') as f:
    for row in csv.DictReader(f):
        url = urlsplit(row['页面网址'])
        assert url.scheme=='https' and url.netloc==row['域名'] and not url.query and not url.fragment
        if url.path!='/':
            routes[url.netloc].append(url.path)
assert sum(map(len,routes.values()))==2334
mode = sys.argv[1]
assert mode in ('check','pilot','all','verify','rollback')
revision = subprocess.check_output(['git','-C',str(here),'rev-parse','HEAD'],text=True).strip()
assert not subprocess.check_output(['git','-C',str(here),'status','--porcelain','--','.'])
payload = base64.b64encode(gzip.compress(json.dumps([pin,routes,mode,revision]).encode())).decode()
source = (here/'canonical_edge.py').read_text(encoding='utf-8')
output = remote('new',source+'\nimport gzip,base64\nrun(*json.loads(gzip.decompress(base64.b64decode('+repr(payload)+'))))\n')
status = json.loads(output)
Path('routes-'+mode+'.json').write_bytes(output)
print(status)
