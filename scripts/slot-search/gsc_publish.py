"""Pin HTTPS server blocks. Install only the file downloaded for the approved account."""
import base64, json, hashlib, sys, subprocess, gzip, csv, re
from pathlib import Path
from access import remote
here=Path(__file__).parent
read=lambda p:json.loads(Path(p).read_bytes())
pin=read(here/'gsc-baseline-20261219.json')
plan=read('../market-20261218/plan.json')
domains=[r[2] for r in list(csv.reader(Path('../country-discovery-20261219/Search-Console.csv').open(encoding='utf-8-sig')))[1:]]
assert len(domains)==len(set(domains))==614 and set(domains)==set(plan)
assert 'telamundo.com.br' not in domains
assert set(domains[:4])=={'shonarbet.com','pinasslots.com','kiranaspin.com','centraldogiro.com'}
sha=lambda b:hashlib.sha256(b).hexdigest()
def verification():
    digest=Path('verified-filename.sha256').read_text().strip()
    files=[p for p in (Path.home()/'Downloads').glob('google*.html')if sha(p.name.encode())==digest]
    if len(files)!=1:raise ValueError('Need the approved original Google file')
    p=files[0]
    assert not p.is_symlink() and p.stat().st_size<160
    blob=p.read_bytes()
    assert re.fullmatch(r'google[a-f0-9]{12,48}\.html',p.name) and blob.rstrip(b'\r\n')==b'google-site-verification: '+p.name.encode()
    return p.name,blob
def publish(k,stage,action):
    name,data=verification()
    selected=[d for d in domains if plan[d]['k']==k]
    assert action in ('check','apply','rollback','verify') and stage in (1,2)
    if stage==1:assert k=='asia'
    target=domains[:4] if stage==1 else selected
    prior=domains[:4] if k=='asia' and stage==2 else []
    if action=='rollback':prior,target=target,[]
    packet=dict(pin=pin[k],name=name,data=data.decode(),target=target,prior=prior,action=action,stage=stage,selected=selected)
    src=(here/'gsc_edge.py').read_text(encoding='utf8')
    content=base64.b64encode(gzip.compress(json.dumps(packet).encode())).decode()
    print(k,stage,action,len(target),flush=True)
    raw=remote(k,'PACK='+repr(content)+'\n'+src)
    resp=json.loads(raw)
    resp['revision']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=here).decode().strip()
    Path(f'{k}-{stage}-{action}.json').write_text(json.dumps(resp,indent=2),encoding='utf8')
    print('verified',resp['count'],flush=True)
if __name__=='__main__':
    for k in sys.argv[3:]:
        assert k in ('asia','br','new')
        publish(k,int(sys.argv[2]),sys.argv[1])
