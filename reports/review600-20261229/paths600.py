from pathlib import Path
import re,sys,os,hashlib,json,subprocess,time,shutil,requests,urllib3,concurrent.futures as cf
from urllib.parse import urlsplit,unquote
urllib3.disable_warnings()
here=Path(__file__).resolve().parent
expected=json.loads((here/'before.json').read_text())
sites={d:(c,x,paths) for c,x in expected.items() for d,paths in x['sites'].items()}
sha=lambda b:hashlib.sha256(b).hexdigest()
patch=re.compile(rb'(\b(?:src|href)=["\'])\.\./(?!\.\./)')
def snapshot():
 raw=subprocess.check_output(['docker','exec','br-id100-edge','nginx','-T'],stderr=subprocess.DEVNULL).decode()
 for c,v in expected.items():
  inst=json.loads(subprocess.check_output(['docker','inspect',c]))[0]
  assert inst['Image']==v['image'] and inst['Id']==v['id'] and inst['State']['Running']
  assert v['folder']==next(m['Source'] for m in inst['Mounts'] if m['Destination']=='/srv/web')
 for d,(c,v,files) in sites.items():
  block=raw.split('server_name '+d+' www.'+d+';',1)[1].split('server_name ',1)[0]
  assert 'set $magazine '+c+':80;' in block,d
 assert len(sites)==200
def store(p,data):
 temp=p.with_name('.'+p.name+'.review600-'+str(os.getpid()))
 with temp.open('xb') as f:
  f.write(data);f.flush();os.fsync(f.fileno())
 if p.exists():
  st=p.stat();os.chmod(temp,st.st_mode);os.chown(temp,st.st_uid,st.st_gid)
 else:os.chmod(temp,0o600)
 os.replace(temp,p)
def emit(d,stage,proof):
 j=dict(domain=d,stage=stage,proof=proof,ts=int(time.time()))
 with (here/'ledger.ndjson').open('a') as f:
  print(json.dumps(j),file=f,flush=True);os.fsync(f.fileno())
 print(json.dumps(j),flush=True)
def plan(d):
 c,env,entries=sites[d]
 base=Path(env['folder'])/d
 assert re.fullmatch('[a-z0-9-]+\\.com',d) and base.resolve()==base and len(entries)==12
 tasks=[]
 for u,h in entries.items():
  assert re.fullmatch('/jogos/[a-z0-9-]+/',u)
  p=base/u[1:]/'index.html';bk=here/'originals'/d/u[1:]/'index.html'
  assert p.resolve()==p
  old=bk.read_bytes() if bk.exists() else p.read_bytes();assert sha(old)==h,(d,u,'changed')
  new=patch.sub(rb'\g<1>/',old)
  assert new!=old and b'href="/'+d.split('.')[0].encode()+b'.css"' in new and b'src="/app.js"' in new and b'src="/media/' in new
  assets=set(re.findall(rb'(?:href|src)="(/[^"]*)"',new));check=[]
  for a in assets:
   path=urlsplit(a.decode()).path
   assert not path.startswith('//') and '..' not in path.split('/')
   loc=base/unquote(path).lstrip('/')
   if loc.is_dir():loc=loc/'index.html'
   assert loc.resolve().is_relative_to(base) and loc.is_file(),(d,u,path)
   if path.startswith('/media/') or path in ('/app.js','/'+d.split('.')[0]+'.css','/mark.svg'):check.append(path)
  assert p.read_bytes() in (old,new)
  tasks.append((u,p,bk,old,new,check))
 return tasks
def one(d,action):
 tasks=plan(d)
 if action=='plan':return len(tasks)
 touched=[]
 try:
  for u,p,bk,old,new,check in tasks:
   if not bk.exists():
    bk.parent.mkdir(parents=True,exist_ok=True);store(bk,old)
   assert bk.read_bytes()==old
   if p.read_bytes()==new:continue
   assert p.read_bytes()==old
   store(p,new);touched.append((p,new,old))
  emit(d,'updated',{'backup':str(here/'originals'/d),'files':len(tasks),'fresh':len(touched)})
  s=requests.Session();s.trust_env=False
  def get(u):
   r=s.get('https://127.0.0.1'+u,headers={'Host':d,'User-Agent':'Publisher asset validation'},verify=False,allow_redirects=False,timeout=(3,10));assert r.status_code==200,(d,u,r.status_code)
   return r.content
  assets=set()
  for u,p,bk,old,new,files in tasks:
   assert p.read_bytes()==new
   h=get(u)
   assert not patch.search(h) and b'<h1' in h and b'src="/media/' in h and b'src="/app.js"' in h and b'.css"' in h
   assets.update(files)
  for f in assets:
   b=get(f);assert b and b'<html' not in b[:400].lower()
   if f.endswith('.webp'):assert b.startswith(b'RIFF') and b[8:12]==b'WEBP'
  proof={u:sha(new) for u,p,bk,old,new,files in tasks}
  store(here/(d+'.receipt'),json.dumps(proof).encode());emit(d,'origin',{'pages':len(tasks),'assets':len(assets),'release':sites[d][0]})
 except Exception as e:
  for p,new,old in reversed(touched):
   if p.read_bytes()==new:store(p,old)
  emit(d,'hold',{'exception':str(e)[:180],'rolledBackThisAttempt':len(touched)})
  raise
if __name__=='__main__':
 snapshot();action=sys.argv[1];assert action in ('plan','apply')
 domains=sys.argv[2:] or sorted(sites)
 count=0
 for d in domains:
  try:one(d,action);count+=1
  except Exception as e:
   print(json.dumps({'error':d,'reason':repr(e)[:180]}),flush=True)
   if action=='apply':break
 print('checked',count,len(domains),flush=True)
