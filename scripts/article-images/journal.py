from pathlib import Path
import json,sys,os,hashlib,shutil
p=Path('/opt/brazil-site-group/releases/telamundo-journal-35590804772f/site')
gallery=Path('/opt/brazil-site-group/nginx/promotions-20261216/assets/covers-20261217-b0c53d2256')
items=[r for r in json.load(open('plan.json')) if r['stack']=='tel']
stage=sys.argv[1]
assert stage in ('test','pilot','remaining') and len(items)==8
h=lambda x:hashlib.sha256(x).hexdigest()
def save(f,data):
 tmp=f.with_name(f.name+'.add-illustration')
 with tmp.open('xb') as w:w.write(data)
 tmp.chmod(0o644)
 os.replace(tmp,f)
for j,r in enumerate(items):
 if stage!='test' and (j==0)!=(stage=='pilot'):continue
 f=p/r['path'][1:];dest=p/r['src'][1:];src=gallery/dest.name
 assert f.parent==p and dest.parent==p/'art-1229' and not f.is_symlink()
 data=f.read_bytes();body=json.load(open('../corrected.json'))[r['domain']]['items']
 body=next(q['body'] for q in body if q['id']==r['id'])
 assert data.count(body.encode())==1 and h(src.read_bytes())==r['sha']
 updated=body.replace('</p>','</p>'+r['figure'],1).encode()
 assert h(updated)==r['result']
 revised=data.replace(body.encode(),updated)
 assert b'_country-promotion' not in revised and revised.count(b'reel-example')==1
 if stage!='test':
  saved=Path('originals/tel'); saved.mkdir(parents=True,exist_ok=True)
  copy=saved/f.name
  if not copy.exists():shutil.copy2(f,copy)
  assert copy.read_bytes()==data and f.read_bytes()==data
  dest.parent.mkdir(exist_ok=True);dest.parent.chmod(0o755)
  assert not dest.exists() or h(dest.read_bytes())==r['sha']
  save(dest,src.read_bytes())
  save(f,revised)
 print(stage,r['id'],h(data),h(revised),flush=True)

