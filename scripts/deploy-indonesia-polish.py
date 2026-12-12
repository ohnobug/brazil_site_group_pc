"""Replace only this batch's verified frontend images; preserve all managed data."""
import concurrent.futures,fcntl,hashlib,json,os,re,subprocess,sys,tempfile,urllib.request,urllib.error
from pathlib import Path
from datetime import datetime,timezone
packet=json.load(sys.stdin);root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-batch3-polish-20261212';os.umask(0o077);batch.mkdir(exist_ok=True)
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
profiles=list(packet['profiles'].values());assert len(profiles)==30
old='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:02f09ce4a73023b6083bede391f186378d2eefa8'
revision=packet['revision'];assert re.fullmatch('[a-f0-9]{40}',revision)
image=old.rsplit(':',1)[0]+':'+revision
assert packet['build']['result']=='SUCCESS' and any(a.get('lastBuiltRevision',{}).get('SHA1')==revision for a in packet['build']['actions'])
def run(args,**kwargs):return subprocess.run(args,check=True,text=True,capture_output=True,**kwargs).stdout
def inspect(name):return json.loads(run(['docker','inspect',name]))[0]
def emit(obj):print(json.dumps(obj,ensure_ascii=False),flush=True)
def save(name,obj):(batch/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2))
def containers():
 return {c['Name'].lstrip('/'):{'id':c['Id'],'image':c['Config']['Image'],'imageId':c['Image']} for c in json.loads(run(['docker','inspect',*run(['docker','ps','-aq']).split()]))}
def database():
 code="""import hashlib,json,os
from sqlalchemy import create_engine,select
from app.storage import sites,categories,articles,tasks,published,ads,analytics_sites
result={}
with create_engine(os.environ['DATABASE_URL']).connect() as conn:
 for t in [sites,categories,articles,tasks,published,ads,analytics_sites]:
  rows=[dict(r) for r in conn.execute(select(t)).mappings()];rows.sort(key=lambda r:str(r.get('id','')))
  result[t.name]={'count':len(rows),'sha256':hashlib.sha256(json.dumps(rows,sort_keys=True,ensure_ascii=False,default=str).encode()).hexdigest()}
print(json.dumps(result))"""
 return json.loads(run(['docker','exec','brazil-site-group-api-1','/app/.venv/bin/python','-c',code]))
def protected():return {'gateway':hashlib.sha256((root/'nginx/managed.conf').read_bytes()).hexdigest(),'compose':hashlib.sha256((root/'compose.indonesia-batch3.yaml').read_bytes()).hexdigest(),'mainImages':hashlib.sha256((root/'images.env').read_bytes()).hexdigest(),'database':database()}
env=root/'images.indonesia-batch3.env'
compose=['docker','compose','--project-name','brazil-indo3','--env-file',str(env),'-f',str(root/'compose.indonesia-batch3.yaml')]
names={'brazil-indo3-indo3-'+p['key']+'-1' for p in profiles}
def write(content):
 with tempfile.NamedTemporaryFile(dir=env.parent,delete=False) as f:f.write(content.encode());target=Path(f.name)
 target.chmod(0o600);target.replace(env)
client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def get(url,host):
 try:
  with client.open(urllib.request.Request(url,headers={'Host':host,'DNT':'1','User-Agent':'SiteGroup-Release-Check/1.0'}),timeout=35) as r:return r.status,r.read()
 except urllib.error.HTTPError as e:return e.code,e.read()
def address(name):return 'http://'+inspect(name)['NetworkSettings']['Networks']['brazil-platform']['IPAddress']
def candidate(p):
 name='brazil-indo3-indo3-'+p['key']+'-1';c=inspect(name);url=address(name)+':3000';assert c['State']['Health']['Status']=='healthy' and c['Config']['Image']==image
 assert c['HostConfig']['ReadonlyRootfs'] and c['Config']['User']=='1000:1000' and not c['HostConfig']['PortBindings']
 mounts=[m for m in c['Mounts'] if m['Type']=='bind'];assert len(mounts)==1 and not mounts[0]['RW'] and mounts[0]['Source']==str(root/'media/indonesia-batch3-20261212'/p['key'])
 status,raw=get(url+'/',p['domain']);html=raw.decode();assert status==200 and 'site.css?v=20261212-polish1' in html and 'Untuk pembaca di Indonesia' in html
 status,css=get(url+'/nusantara3/site.css',p['domain']);assert status==200 and hashlib.sha256(css).hexdigest()==packet['cssSha256']
 for a in packet['assets']:
  status,data=get(url+'/nusantara3/editorial/'+a['name'],p['domain']);assert status==200 and hashlib.sha256(data).hexdigest()==a['sha256']
 status,_=get(url+'/',next(q['domain'] for q in profiles if q['id']!=p['id']));assert status==421
 status,_=get(url+'/api/workspace',p['domain']);assert status==404
 status,payload=get(address('brazil-site-group-api-1')+':8000/v1/public/site?domain='+p['domain'],p['domain']);assert status==200
 data=json.loads(payload);assert data['site']['id']==p['id'] and data['site']['umami']['websiteId'] in html
 published={a['id']:a for a in data['articles']};assert {e['id'] for e in p['entries']}<=set(published)
 for e in p['entries']:
  status,body=get(url+e['path'],p['domain']);assert status==200 and published[e['id']]['body'] in body.decode(),(p['domain'],e['path'])
 images=[i for i in packet['media']['images'] if i['siteId']==p['id']]
 for i in images:
  status,raw=get(url+i['src'],p['domain']);assert status==200 and hashlib.sha256(raw).hexdigest()==i['sha256']
 return {'domain':p['domain'],'healthy':True,'image':image,'pages':len(p['entries']),'sourceImages':len(images),'hostIsolation':True,'privateApiBlocked':True,'readOnlyOwnMedia':True,'analyticsPreserved':True}
if packet['action']=='update':
 assert not (batch/'deployment-plan.json').exists(),'Existing release plan: inspect it before another update'
 inventory=containers();assert all(inventory[n]['image']==old for n in names)
 artifact=json.loads(run(['docker','image','inspect',image]))[0];assert artifact['RepoDigests']
 previous=protected();before=env.read_text();values=dict(line.split('=',1) for line in before.splitlines() if line and not line.startswith('#'))
 keys={'INDO3_'+p['key'].upper()+'_IMAGE' for p in profiles};assert all(values[k]==old for k in keys)
 updated='\n'.join(line.split('=',1)[0]+'='+image if line.split('=',1)[0] in keys else line for line in before.splitlines())+'\n'
 plan={'createdAt':datetime.now(timezone.utc).isoformat(),'revision':revision,'image':image,'oldImage':old,'imageId':artifact['Id'],'digests':artifact['RepoDigests'],'profiles':[{'key':p['key'],'domain':p['domain']} for p in profiles],'inventoryBefore':inventory,'protectedBefore':previous,'databaseRollback':False}
 save('deployment-plan',plan);(batch/'images-before.env').write_text(before)
 helper=root/'deploy/rollback-indonesia-polish-20261212.py';assert not helper.exists() or helper.read_text()==packet['rollbackSource'];helper.write_text(packet['rollbackSource']);helper.chmod(0o700)
 write(updated)
 try:
  for offset in range(0,30,5):
   services=['indo3-'+p['key'] for p in profiles[offset:offset+5]];run(compose+['up','--no-deps','-d','--wait','--wait-timeout','150',*services]);emit({'event':'healthy','services':services})
 except Exception:
  if env.read_text()==updated:
   write(before);run(compose+['up','--no-deps','-d','--wait','--wait-timeout','150',*['indo3-'+p['key'] for p in profiles]])
  raise
 emit({'event':'updated','revision':revision,'sites':30,'image':image,'imageId':artifact['Id'],'digests':artifact['RepoDigests']})
elif packet['action']=='verify':
 plan=json.loads((batch/'deployment-plan.json').read_text());assert plan['image']==image
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(candidate,profiles))
 current=containers();others={n:v for n,v in plan['inventoryBefore'].items() if n not in names};assert all(current.get(n)==v for n,v in others.items()),'Other containers changed'
 after=protected();assert after==plan['protectedBefore'],'Protected data or deployment configuration changed'
 output={'event':'verified','sites':len(results),'pages':sum(r['pages'] for r in results),'sourceImages':sum(r['sourceImages'] for r in results),'otherContainersUnchanged':len(others),'protected':after,'results':results,'passed':True};save('verification',output);emit(output)
else:raise ValueError('Unsupported action')
