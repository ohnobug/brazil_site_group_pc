"""Generate exact matches only for failed same-site requests. No blanket /images/ alias."""
from pathlib import Path
import os,sys,re,json,shutil,hashlib,collections,subprocess,fcntl
from gateway import article_routes
base=Path('/opt/brazil-site-group')
ng=base/'nginx'
managed=ng/'managed.conf'
helper=base/'deploy/gateway.py'
saved=Path('originals')
staging=Path('article-routes')
live=ng/staging
pc=base/'release-pc-41488495/public'
nginx='brazil-site-group-production-nginx-1'
old='e9d63b31a221411cb8fbc579df829fab832eb04174913195444451e8003f373f'
initial='0f6214bc1ca7833371c9cc8723027d3f882ed7f052b74c29f2d3c6e4ef72332a'
sha=lambda b:hashlib.sha256(b).hexdigest()
def update(f,b):
 if f.is_file() and f.read_bytes()==b:return
 tmp=f.with_name('.'+f.name+'.article-tmp')
 with tmp.open('xb') as h:h.write(b)
 tmp.chmod(0o644)
 os.replace(tmp,f)
def run(*args):
 return subprocess.check_output(['docker','exec',nginx,'nginx',*args],stderr=subprocess.STDOUT).decode()
def install():
 saved.mkdir(exist_ok=True)
 for f,h in [(managed,old),(helper,initial)]:
  assert sha(f.read_bytes())==h,(f,sha(f.read_bytes()))
  ff=saved/f.name
  if not ff.exists():shutil.copy2(f,ff)
  assert sha(ff.read_bytes())==h
 groups=collections.defaultdict(dict)
 def add(d,u,f):
  assert re.fullmatch('[a-z0-9.-]+',d) and re.fullmatch('/[a-zA-Z0-9-._/]+',u) and '..' not in u and '//' not in u,(d,u)
  assert f.is_file() and f.stat().st_size>320 and not f.is_symlink(),(d,u,f)
  groups[d][u]=f
 for j in json.load(open('plan.json')):
  if j['stack'] in ['tel','harbor']:continue
  f=ng/'promotions-20261216/assets/covers-20261217-b0c53d2256'/Path(j['src']).name
  assert sha(f.read_bytes())==j['sha']
  add(j['domain'],j['src'],f)
 unknown=[]
 for d,u in json.load(open('broken.json')):
  assert u.startswith(('/images/','/images-v1/'))
  key=u.split('/',2)[2]
  assert re.fullmatch('[a-zA-Z0-9._/-]+',key) and '..' not in key
  f=ng/'site-images'/key
  if not f.exists():
   src=pc/d/'images'/key
   if not src.is_file():src=pc/'images'/key
   if not src.is_file():
    unknown.append((d,u));continue
   f=ng/'article-files'/src.relative_to(pc)
   if sys.argv[1]=='apply':
    f.parent.mkdir(parents=True,exist_ok=True,mode=0o755)
    for a in f.parents:
     if a==ng:break
     a.chmod(0o755)
    assert not f.exists() or f.read_bytes()==src.read_bytes()
    update(f,src.read_bytes())
   else:
    assert src.stat().st_size>320
    groups[d][u]=f
    continue
  add(d,u,f)
 print('unresolved',len(unknown),unknown[:3],flush=True)
 assert not unknown
 staging.mkdir(exist_ok=True)
 checks={}
 for host,entries in groups.items():
  chunks=[]
  for u,f in sorted(entries.items()):
   name=f.relative_to(ng).as_posix()
   assert re.fullmatch('[a-zA-Z0-9._/-]+',name)
   chunks.append(f'location = {u} {{ alias /etc/nginx/conf.d/{name}; add_header Cache-Control "public, max-age=86400"; add_header X-Content-Type-Options nosniff; }}\n')
   if f.exists():checks[host+u]=sha(f.read_bytes())
  update(staging/(host+'.inc'),''.join(chunks).encode())
 assert len(list(staging.glob('*.inc')))==len(groups)
 conf=article_routes(managed.read_text(),staging)
 for d in groups:assert conf.count('/article-routes/'+d+'.inc;')==1,d
 assert article_routes(conf,staging)==conf
 print('planned',len(groups),sum(map(len,groups.values())),len(checks),flush=True)
 if sys.argv[1]!='apply':return
 assert not live.exists()
 shutil.copytree(staging,live);live.chmod(0o755)
 Path('checks.json').write_text(json.dumps(checks))
 assert sha(managed.read_bytes())==old and sha(helper.read_bytes())==initial
 with open('route-receipt.json','w') as rec:
  json.dump(dict(before=old,after=sha(conf.encode()),generator=sha(Path('gateway.py').read_bytes()),hosts=len(groups),urls=len(checks)),rec)
 try:
  update(helper,Path('gateway.py').read_bytes())
  update(managed,conf.encode())
  print(run('-t')[-115:]);print(run('-s','reload')[-115:])
 except BaseException:
  restore()
  raise
def restore():
 rec=json.load(open('route-receipt.json'))
 assert sha(managed.read_bytes()) in (old,rec['after']) and sha(helper.read_bytes()) in (initial,rec['generator'])
 assert sha((saved/managed.name).read_bytes())==old and sha((saved/helper.name).read_bytes())==initial
 update(helper,(saved/helper.name).read_bytes());update(managed,(saved/managed.name).read_bytes())
 if live.is_dir():live.rename(ng/'article-routes-disabled-20261229')
 print(run('-t')[-135:]);print(run('-s','reload')[-115:])
with (base/'.gateway.lock').open('a') as lock:
 fcntl.flock(lock,fcntl.LOCK_EX)
 if sys.argv[1]=='restore':restore()
 else:install()

