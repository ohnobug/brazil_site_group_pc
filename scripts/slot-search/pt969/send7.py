"""Run from a private evidence directory, with ../slot-search on PYTHONPATH."""
from pathlib import Path
import json,gzip,base64,sys,subprocess,hashlib
from access import remote
root=Path(__file__).resolve().parent
git=lambda *a:subprocess.check_output(['git',*a],cwd=root).decode().strip()
mode=sys.argv[1]
assert mode in ('test','apply','verify','rollback')
rev=git('rev-parse','HEAD')
if mode=='apply':
    assert not git('status','--porcelain','--','.')
    assert git('rev-parse','origin/codex/pt-969-20261221')==rev
data={name:(root/name).read_text(encoding='utf-8') for name in ('batch.py','check.py','before.json','baseline7.json','batch.json','second.json','third.json','fourth.json','fifth.json','sixth.json','seventh.json')}
signature=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest()[:12]
info=dict(mode=mode,rev=rev,signature=signature,targets=sys.argv[2:],data=data)
packet=base64.b64encode(gzip.compress(json.dumps(info).encode())).decode()
res=remote('asia','PACKET='+repr(packet)+'\n'+(root/'release7.py').read_text(encoding='utf-8'))
result=json.loads(res)
Path(mode+'-'+signature+'-'+('-'.join(sys.argv[2:]) or 'all')+'.json').write_bytes(res)
for k,z in result.items(): print(k,z.get('checks',''),z.get('image','')[:22],z.get('summary',''))
