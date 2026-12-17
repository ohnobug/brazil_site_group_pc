"""Run from editions with python tela/release.py OUTPUT deploy|verify|contact|rollback."""
import base64
import hashlib
import json
import subprocess
import sys
from pathlib import Path

out = Path(sys.argv[1])
mode = sys.argv[2]
assert mode in ('deploy','verify','contact','rollback')
before=json.loads(Path('telamundo-before.json').read_bytes())
files={p.name:base64.b64encode(p.read_bytes() if p.suffix in ('.webp','.woff2') else p.read_bytes().replace(b'\r\n',b'\n')).decode() for p in sorted(Path('tela/site').iterdir()) if p.is_file()}
for p in [Path('tela/nginx.conf'),Path('../deploy/promotions-20261216/ensure_promotions.py')]:
    files[p.name]=base64.b64encode(p.read_bytes().replace(b'\r\n',b'\n')).decode()
version='telamundo-journal-'+hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()[:12]
if mode=='deploy':
    checks=json.loads((out/'candidate/telamundo.com.br.json').read_text())
    assert len(checks)==3 and all(t['shape']=='revista' and not t['errors'] for t in checks)
args=(mode,before,files if mode=='deploy' else {},version)
program="mode,before,files,version="+repr(args)+"\n"+(Path('tela/origin.py').read_text(encoding="utf8"))
data=subprocess.run(['ssh.exe','-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes',
    'root@216.128.173.106','python3 -'],input=program.encode(),stdout=subprocess.PIPE,check=True).stdout
(out/('telamundo-'+mode+'.json')).write_bytes(data)
print(json.loads(data))
