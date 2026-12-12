"""Add only thirty new frontends, retaining all existing services and managed data."""
import concurrent.futures,fcntl,hashlib,json,os,re,subprocess,sys,urllib.request,urllib.error
from pathlib import Path
from datetime import datetime,timezone
packet=json.load(sys.stdin);action=packet['action'];root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-batch3-20261212'
os.umask(0o077);assert (batch/'checkpoint.json').exists()
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
profiles=list(packet['profiles'].values());assert len(profiles)==30
revision=packet['revision'];assert re.fullmatch('[a-f0-9]{40}',revision)
build=packet['build'];assert build['result']=='SUCCESS' and any(a.get('lastBuiltRevision',{}).get('SHA1')==revision for a in build['actions'])
image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+revision
base=['docker','compose','--env-file',str(root/'images.env'),'-f',str(root/'compose.yaml')]
compose=['docker','compose','--project-name','brazil-indo3','--env-file',str(root/'images.indonesia-batch3.env'),'-f',str(root/'compose.indonesia-batch3.yaml')]
def run(args,**kwargs):return subprocess.run(args,check=True,text=True,capture_output=True,**kwargs).stdout
def inspect(name):return json.loads(run(['docker','inspect',name]))[0]
def emit(data):print(json.dumps(data,ensure_ascii=False),flush=True)
def save(name,data):(batch/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2))
def check_existing_images():
 for name in ['api','admin','pc']:
  current=inspect('brazil-site-group-'+name+'-1')
  before=next(c for c in packet['before']['containers'] if c['name']=='brazil-site-group-'+name+'-1')
  assert current['Config']['Image']==before['image'],'Existing release changed; stop without overwriting'
check_existing_images()
client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def get(url,host=None):
 request=urllib.request.Request(url,headers={'User-Agent':'SiteGroup-Release-Check/1.0','DNT':'1',**({'Host':host} if host else {})})
 try:
  with client.open(request,timeout=35) as r:return r.status,r.read(),dict(r.headers)
 except urllib.error.HTTPError as e:return e.code,e.read(),dict(e.headers)
def address(name):return 'http://'+inspect(name)['NetworkSettings']['Networks']['brazil-platform']['IPAddress']
def candidate(p):
 name='brazil-indo3-indo3-'+p['key']+'-1';container=inspect(name);url=address(name)+':3000'
 assert container['State']['Health']['Status']=='healthy' and container['Config']['Image']==image
 assert container['HostConfig']['ReadonlyRootfs'] and container['Config']['User']=='1000:1000' and not container['HostConfig']['PortBindings']
 assert 'SITE_DOMAIN='+p['domain'] in container['Config']['Env']
 mounts=[m for m in container['Mounts'] if m['Type']=='bind']
 assert len(mounts)==1 and not mounts[0]['RW'] and mounts[0]['Source']==str(root/'media/indonesia-batch3-20261212'/p['key'])
 status,raw,_=get(url+'/',p['domain']);html=raw.decode()
 assert status==200 and 'lang="id-ID"' in html and 'Untuk pembaca di Indonesia' in html
 assert 'r-family-'+['observatory','botanical','dispatch'][p['layout']%3] in html and 'site.css?v=20261212-batch3-1' in html
 assert '<link rel="canonical" href="https://'+p['domain']+'/">' in html
 status,css,headers=get(url+'/nusantara3/site.css',p['domain'])
 assert status==200 and hashlib.sha256(css).hexdigest()==packet['cssSha256'] and 'text/css' in headers.get('Content-Type','')
 status,_,_=get(url+'/',next(q['domain'] for q in profiles if q['id']!=p['id']));assert status==421
 status,payload,_=get(address('brazil-site-group-api-1')+':8000/v1/public/site?domain='+p['domain']);assert status==200
 data=json.loads(payload);assert data['site']['id']==p['id'] and data['site']['language']=='id-ID' and data['site']['umami']['domain']==p['domain']
 assert data['site']['umami']['websiteId'] in html
 published={a['id']:a for a in data['articles']};assert set(published)=={e['id'] for e in p['entries']}
 for e in p['entries']:
  status,body,_=get(url+e['path'],p['domain']);assert status==200,(p['domain'],e['path'],status)
  assert published[e['id']]['body'] in body.decode(),(p['domain'],e['path'],'native body mismatch')
 images=[i for i in packet['media']['images'] if i['siteId']==p['id']]
 for i in images:
  status,body,_=get(url+i['src'],p['domain']);assert status==200 and hashlib.sha256(body).hexdigest()==i['sha256'],i['src']
 return {'domain':p['domain'],'service':'indo3-'+p['key'],'container':name,'image':image,'healthy':True,'pages':len(p['entries']),'images':len(images),'readOnlyRoot':True,'readOnlyOwnMediaOnly':True,'noPublishedPorts':True,'unifiedApi':True,'hostIsolation':True}
if action=='launch':
 artifact=json.loads(run(['docker','image','inspect',image]))[0];assert artifact['RepoDigests']
 spec=packet['compose'];assert len(spec['services'])==30 and spec['name']=='brazil-indo3'
 for p in profiles:
  expected=root/'media/indonesia-batch3-20261212'/p['key'];assert expected.is_dir()
 for i in packet['media']['images']:
  target=root/'media/indonesia-batch3-20261212'/Path(i['src']).relative_to('/nusantara3/source')
  assert hashlib.sha256(target.read_bytes()).hexdigest()==i['sha256']
 config=json.dumps(spec,indent=2)+'\n'
 env=''.join('INDO3_'+p['key'].upper()+'_IMAGE='+image+'\nINDO3_'+p['key'].upper()+'_VIEW=rich\n' for p in profiles)
 for filename,content in [('compose.indonesia-batch3.yaml',config),('images.indonesia-batch3.env',env)]:
  dest=root/filename
  if dest.exists():assert dest.read_text()==content,'Existing batch configuration changed: '+filename
  else:dest.write_text(content)
 plan={'createdAt':datetime.now(timezone.utc).isoformat(),'revision':revision,'image':image,'imageId':artifact['Id'],'digests':artifact['RepoDigests'],'profiles':[{'key':p['key'],'domain':p['domain']} for p in profiles],'previousManagementImages':{c['name']:c['image'] for c in packet['before']['containers'] if c['name'] in ['brazil-site-group-api-1','brazil-site-group-admin-1','brazil-site-group-pc-1']},'databaseRollback':False}
 save('deployment-plan',plan)
 for offset in range(0,30,5):
  names=['indo3-'+p['key'] for p in profiles[offset:offset+5]]
  run(compose+['up','--no-deps','-d','--wait','--wait-timeout','180',*names]);emit({'event':'new-containers-healthy','services':names})
 emit({'event':'launched','sites':30,'image':image,'imageId':artifact['Id'],'digests':artifact['RepoDigests']})
elif action=='candidate':
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(candidate,profiles))
 result={'event':'candidate-verified','sites':len(results),'pages':sum(r['pages'] for r in results),'images':sum(r['images'] for r in results),'results':results,'passed':True}
 assert result['pages']==packet['expectedPages'];save('candidate',result);emit(result)
elif action=='recovery':
 code=r"""
const http=require('http'),{createSiteApp}=require('./dist/src/nusantara3-site'),profiles=Object.values(require('./dist/src/generated/indonesia-batch3.json'));
const get=(port,path,host)=>new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port,path,headers:{host,DNT:'1'}},r=>{let body='';r.setEncoding('utf8');r.on('data',d=>body+=d);r.on('end',()=>resolve({status:r.statusCode,body,location:r.headers.location}));}).on('error',reject));
(async()=>{let sites=0;for(const p of profiles){const app=createSiteApp(p.domain,{rich:false}),server=app.listen(0,'127.0.0.1');await new Promise(r=>server.listening?r():server.once('listening',r));try{const port=server.address().port,home=await get(port,'/',p.domain);if(home.status!==200||!home.body.includes('Bahasa Indonesia'))throw Error('Recovery home '+p.domain);const e=p.entries.find(e=>e.kind!=='home'),alias=await get(port,e.path,p.domain);if(alias.status!==302)throw Error('Recovery alias');const article=await get(port,alias.location,p.domain);if(article.status!==200||!article.body.includes('<h1>')||article.body.length<1000)throw Error('Recovery body');sites++;}finally{await new Promise(r=>server.close(r));}}console.log(JSON.stringify({event:'basic-recovery-verified',sites,image:process.env.RECOVERY_IMAGE,mode:'basic',databaseRetained:true}));})().catch(e=>{console.error(e);process.exitCode=1});
"""
 output=run(['docker','run','--rm','--network','brazil-platform','--read-only','--cap-drop','ALL','--security-opt','no-new-privileges:true','-e','API_BASE=http://api:8000','-e','SITE_VIEW=basic','-e','RECOVERY_IMAGE='+image,image,'node','-e',code])
 result=json.loads(output);assert result['sites']==30;save('recovery',result);emit(result)
elif action=='gateway':
 checked=json.loads((batch/'candidate.json').read_text());assert checked['passed'] and checked['pages']==packet['expectedPages'] and checked['images']==len(packet['media']['images'])
 recovery=json.loads((batch/'recovery.json').read_text());assert recovery['sites']==30 and recovery['image']==image
 gate=(root/'.gateway.lock').open('a');fcntl.flock(gate,fcntl.LOCK_EX|fcntl.LOCK_NB)
 dest=root/'nginx/managed.conf';current=dest.read_text();marker='# BEGIN indonesia-batch3-20261212';additions=marker+'\n'+packet['nginx']+'\n# END indonesia-batch3-20261212\n'
 if marker in current:assert current.endswith(additions),'Batch gateway was edited; preserve it and stop'
 else:
  assert all(not re.search(r'\b'+re.escape(p['domain'])+r'\b',current) for p in profiles),'A domain is already configured'
  (batch/'gateway-before.conf').write_text(current);updated=current+('' if current.endswith('\n') else '\n')+additions;dest.write_text(updated)
  try:run(base+['exec','-T','nginx','nginx','-t'])
  except Exception:dest.write_text(current);raise
  run(base+['exec','-T','nginx','nginx','-s','reload'])
  save('gateway',{'beforeSha256':hashlib.sha256(current.encode()).hexdigest(),'afterSha256':hashlib.sha256(updated.encode()).hexdigest(),'previousConfigPreserved':updated.startswith(current)})
 emit({'event':'gateway-published','sites':30,'previousConfigPreserved':True})
elif action=='origin-tls':
 import socket,ssl
 context=ssl.create_default_context()
 hosts=[name for p in profiles for name in [p['domain'],'www.'+p['domain']]]
 def tls(host):
  with socket.create_connection(('127.0.0.1',443),timeout=15) as sock:
   with context.wrap_socket(sock,server_hostname=host) as conn:
    cert=conn.getpeercert();return {'host':host,'tls':conn.version(),'expires':cert['notAfter'],'verified':True}
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:rows=list(pool.map(tls,hosts))
 result={'event':'origin-tls-verified','hosts':len(rows),'results':rows,'passed':len(rows)==60};save('origin-tls',result);emit(result)
elif action=='install-rollback':
 plan=json.loads((batch/'deployment-plan.json').read_text());recovery=json.loads((batch/'recovery.json').read_text())
 assert plan['image']==image and recovery['image']==image and recovery['sites']==30
 code=packet['rollbackSource'];compile(code,'rollback-indonesia-batch3.py','exec')
 dest=root/'deploy/rollback-indonesia-batch3-20261212.py'
 if dest.exists():assert dest.read_text()==code,'Recovery helper was independently edited'
 else:dest.write_text(code);dest.chmod(0o700)
 emit({'event':'recovery-helper-installed','path':str(dest),'verifiedImage':image,'databaseRollback':False})
elif action in ['preserved','snapshot']:
 unchanged=[]
 for old in packet['before']['containers']:
  c=inspect(old['name']);assert c['Id']==old['id'] and c['Config']['Image']==old['image'],'An existing container changed: '+old['name']
  unchanged.append(old['name'])
 containers=[]
 for p in profiles:
  c=inspect('brazil-indo3-indo3-'+p['key']+'-1');assert c['State']['Health']['Status']=='healthy'
  containers.append({'domain':p['domain'],'name':c['Name'].lstrip('/'),'image':c['Config']['Image'],'imageId':c['Image'],'health':c['State']['Health']['Status']})
 result={'event':'existing-system-preserved','existingContainersUnchanged':len(unchanged),'newHealthyContainers':len(containers),'containers':containers,'existingManagementImagesUnchanged':True,'checkedAt':datetime.now(timezone.utc).isoformat()}
 save('runtime-after',result);emit(result)
else:raise ValueError('Unsupported deployment action')
