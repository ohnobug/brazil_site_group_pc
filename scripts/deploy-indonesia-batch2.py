"""Scoped deployment: thirty independent frontends; one existing management stack."""
import concurrent.futures,fcntl,hashlib,json,os,re,subprocess,sys,time,urllib.error,urllib.request
from pathlib import Path
from datetime import datetime,timezone

packet=json.load(sys.stdin);action=packet['action'];root=Path('/opt/brazil-site-group')
batch=root/'backups/indonesia-batch2-20261211';os.umask(0o077)
assert (batch/'checkpoint.json').exists(),'Save native baseline before deployment'
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
profiles=packet['profiles'];assert len(profiles)==30
image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+packet['pcRevision']
admin='46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:'+packet['adminRevision']
recovery='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+packet['recoveryRevision']
base=['docker','compose','--env-file',str(root/'images.env'),'-f',str(root/'compose.yaml')]
compose=['docker','compose','--project-name','brazil-indo2','--env-file',str(root/'images.indonesia-batch2.env'),'-f',str(root/'compose.indonesia-batch2.yaml')]
def run(args,**kwargs):
 return subprocess.run(args,check=True,text=True,capture_output=True,**kwargs).stdout
def inspect(name):return json.loads(run(['docker','inspect',name]))[0]
def emit(data):print(json.dumps(data,ensure_ascii=False),flush=True)
def save(name,data):(batch/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2))
def actual_images():return {s:inspect('brazil-site-group-'+s+'-1')['Config']['Image'] for s in ['pc','api','admin']}
before=packet['before'];actual=actual_images()
assert actual['pc']==before['PC_IMAGE'] and actual['api']==before['API_IMAGE'],'Existing PC/API release changed; stop without overwriting'
assert actual['admin'] in [before['ADMIN_IMAGE'],admin],'Concurrent Admin release changed'
client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def get(url,host=None):
 req=urllib.request.Request(url,headers={'User-Agent':'SiteGroup-Release-Check/1.0','DNT':'1',**({'Host':host} if host else {})})
 try:
  with client.open(req,timeout=35) as response:return response.status,response.read(),dict(response.headers)
 except urllib.error.HTTPError as e:return e.code,e.read(),dict(e.headers)
def ip(name):return inspect(name)['NetworkSettings']['Networks']['brazil-platform']['IPAddress']
def candidate_check(p):
 service='brazil-indo2-indo2-'+p['key']+'-1';container=inspect(service);address='http://'+ip(service)+':3000'
 expected_image=packet.get('siteImages',{}).get(p['domain'],image)
 assert container['State']['Health']['Status']=='healthy'
 assert container['Config']['Image']==expected_image and container['HostConfig']['ReadonlyRootfs']
 assert container['Config']['User']=='1000:1000' and not container['HostConfig']['PortBindings']
 assert 'SITE_DOMAIN='+p['domain'] in container['Config']['Env']
 status,body,_=get(address+'/',p['domain']);html=body.decode()
 assert status==200 and 'lang="id-ID"' in html and 'Untuk pembaca di Indonesia' in html
 version='20261211-4' if p['key'] in ['intanspin','rasiwin','pinangspin'] else '20261211-3'
 assert 'r-family-'+['arcade','catalog','journal'][p['layout']%3] in html and 'site.css?v='+version in html
 assert '<link rel="canonical" href="https://'+p['domain']+'/">' in html
 status,css,headers=get(address+'/nusantara2/site.css',p['domain']);assert status==200 and len(css)>10000 and 'text/css' in headers.get('Content-Type','')
 assert hashlib.sha256(css).hexdigest()==packet.get('siteCssHashes',{}).get(p['domain'],packet['cssSha256'])
 status,brand,_=get(address+'/nusantara2/brands/'+p['key']+'.svg',p['domain']);assert status==200 and hashlib.sha256(brand).hexdigest()==packet['brandHashes'][p['key']]
 status,_,_=get(address+'/',next(q['domain'] for q in profiles if q['domain']!=p['domain']));assert status==421
 api='http://'+ip('brazil-site-group-api-1')+':8000/v1/public/site?domain='+p['domain']
 status,payload,_=get(api);assert status==200
 data=json.loads(payload);assert data['site']['id']==p['id'] and data['site']['domain']==p['domain']
 assert data['site']['language']=='id-ID' and data['site']['umami']['domain']==p['domain']
 assert data['site']['umami']['websiteId'] in html
 published={a['id']:a for a in data['articles']};assert set(published)=={e['id'] for e in p['entries']}
 pages=0
 for e in p['entries']:
  status,body,_=get(address+e['path'],p['domain']);assert status==200,(p['domain'],e['path'],status)
  assert published[e['id']]['body'] in body.decode(),(p['domain'],e['path'],'native body differs')
  pages+=1
 images=0
 for img in packet['images']:
  if img['siteId']!=p['id']:continue
  status,body,_=get(address+img['src'],p['domain']);assert status==200 and hashlib.sha256(body).hexdigest()==img['sha256'];images+=1
 return {'domain':p['domain'],'container':container['Name'].lstrip('/'),'image':expected_image,'health':'healthy','pages':pages,'images':images,'hostIsolation':True,'centralApi':True,'readOnly':True,'user':container['Config']['User'],'portsPublished':False}

if action=='launch':
 for target in [image,admin,recovery]:
  cached=json.loads(run(['docker','image','inspect',target]))[0]
  assert cached['RepoDigests'],'Require the CI-published registry digest'
  emit({'event':'image-ready','image':target,'id':cached['Id'],'digests':cached['RepoDigests']})
 spec=packet['compose'];assert len(spec['services'])==30
 config=json.dumps(spec,indent=2)+'\n';env=''.join('INDO2_'+p['key'].upper()+'_IMAGE='+image+'\n' for p in profiles)
 for filename,content in [('compose.indonesia-batch2.yaml',config),('images.indonesia-batch2.env',env)]:
  dest=root/filename
  if dest.exists():assert dest.read_text()==content,'Existing independent deployment differs: '+filename
  else:dest.write_text(content)
 save('deployment-plan',{'createdAt':datetime.now(timezone.utc).isoformat(),'imagesBefore':actual,'frontImage':image,'adminImage':admin,'recoveryImage':recovery,'siteContainers':30,'databaseRollback':False})
 run(compose+['up','--no-deps','-d','--wait','--wait-timeout','180']);emit({'event':'containers-started','count':30})
elif action=='polish':
 old_image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+packet['previousRevision']
 artifact=json.loads(run(['docker','image','inspect',image]))[0];assert artifact['RepoDigests']
 dest=root/'images.indonesia-batch2.env';current=dest.read_text();values=dict(line.split('=',1) for line in current.splitlines() if line)
 keys={'INDO2_'+p['key'].upper()+'_IMAGE' for p in profiles};assert set(values)==keys
 assert all(v in [old_image,image] for v in values.values()),'A site was independently updated; preserve it and stop'
 for p in profiles:
  assert inspect('brazil-indo2-indo2-'+p['key']+'-1')['Config']['Image'] in [old_image,image]
 backup=batch/'images-before-design-polish.env'
 if not backup.exists():backup.write_text(current)
 dest.write_text(''.join(key+'='+image+'\n' for key in values))
 for offset in range(0,30,5):
  names=['indo2-'+p['key'] for p in profiles[offset:offset+5]]
  run(compose+['up','--no-deps','-d','--wait','--wait-timeout','150',*names]);emit({'event':'design-polish-group-ready','services':names})
 save('design-polish',{'previousImage':old_image,'image':image,'imageId':artifact['Id'],'digests':artifact['RepoDigests'],'independentContainers':30,'databaseRetained':True,'gatewayUnchanged':True})
 emit({'event':'design-polish-published','sites':30,'image':image,'previousImage':old_image,'databaseRetained':True})
elif action=='artfix':
 selected=[p for p in profiles if p['key'] in ['intanspin','rasiwin','pinangspin']];assert len(selected)==3
 target=packet['siteImages'][selected[0]['domain']];artifact=json.loads(run(['docker','image','inspect',target]))[0];assert artifact['RepoDigests']
 untouched={p['domain']:inspect('brazil-indo2-indo2-'+p['key']+'-1')['Id'] for p in profiles if p not in selected}
 dest=root/'images.indonesia-batch2.env';current=dest.read_text();values=dict(line.split('=',1) for line in current.splitlines() if line)
 changes={'INDO2_'+p['key'].upper()+'_IMAGE':target for p in selected}
 assert all(values[k] in [image,target] for k in changes),'A selected site has a newer independent release'
 backup=batch/'images-before-art-review.env'
 if not backup.exists():backup.write_text(current)
 updated='\n'.join(line.split('=',1)[0]+'='+changes[line.split('=',1)[0]] if line.split('=',1)[0] in changes else line for line in current.splitlines())+'\n'
 after=dict(line.split('=',1) for line in updated.splitlines() if line);assert all(after[k]==v for k,v in values.items() if k not in changes)
 dest.write_text(updated);run(compose+['up','--no-deps','-d','--wait','--wait-timeout','150',*['indo2-'+p['key'] for p in selected]])
 assert all(inspect('brazil-indo2-indo2-'+p['key']+'-1')['Id']==untouched[p['domain']] for p in profiles if p not in selected)
 result={'event':'art-review-published','sites':3,'domains':[p['domain'] for p in selected],'image':target,'imageId':artifact['Id'],'digests':artifact['RepoDigests'],'otherContainersUnchanged':27,'originalImagesAndDatabaseRetained':True}
 save('art-review',result);emit(result)
elif action=='candidate':
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(candidate_check,profiles))
 result={'checkedAt':datetime.now(timezone.utc).isoformat(),'sites':len(results),'pages':sum(r['pages'] for r in results),'images':sum(r['images'] for r in results),'results':results,'passed':True}
 save('candidate',result);emit({'event':'candidate-verified',**result})
elif action=='gateway':
 candidate=json.loads((batch/'candidate.json').read_text());assert candidate['passed'] and candidate['pages']==513 and candidate['images']==177
 gateway_lock=(root/'.gateway.lock').open('a');fcntl.flock(gateway_lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 dest=root/'nginx/managed.conf';current=dest.read_text();marker='# BEGIN indonesia-batch2-20261211'
 additions=marker+'\n'+packet['nginx']+'\n# END indonesia-batch2-20261211\n'
 if marker in current:assert current.endswith(additions),'Existing batch gateway content differs'
 else:
  assert all(not re.search(r'\b'+re.escape(p['domain'])+r'\b',current) for p in profiles),'Domain already configured'
  (batch/'gateway-before.conf').write_text(current)
  updated=current+('' if current.endswith('\n') else '\n')+additions
  dest.write_text(updated)
  try:run(base+['exec','-T','nginx','nginx','-t'])
  except Exception:dest.write_text(current);raise
  run(base+['exec','-T','nginx','nginx','-s','reload'])
  save('gateway',{'previousSha256':hashlib.sha256(current.encode()).hexdigest(),'currentSha256':hashlib.sha256(updated.encode()).hexdigest(),'existingConfigPreserved':updated.startswith(current),'independentUpstreams':30})
 emit({'event':'gateway-published','sites':30,'existingConfigPreserved':True})
elif action=='admin':
 env=root/'images.env';current=env.read_text()
 if actual['admin']!=admin:
  lines=current.splitlines();assert sum(line.startswith('ADMIN_IMAGE=') for line in lines)==1
  updated='\n'.join('ADMIN_IMAGE='+admin if line.startswith('ADMIN_IMAGE=') else line for line in lines)+'\n'
  (batch/'admin-images-before.env').write_text(current);env.write_text(updated)
  try:run(base+['up','--no-deps','-d','--wait','--wait-timeout','120','admin'])
  except Exception:
   env.write_text(current);run(base+['up','--no-deps','-d','admin']);raise
 assert actual_images()=={'pc':before['PC_IMAGE'],'api':before['API_IMAGE'],'admin':admin}
 emit({'event':'unified-admin-updated','image':admin,'existingApiUnchanged':True,'existingPcUnchanged':True})
elif action=='recovery':
 script=r"""
const fs=require('fs'),crypto=require('crypto'),http=require('http'),{createSiteApp}=require('./dist/src/nusantara2-site');
const profiles=Object.values(require('./dist/src/generated/indonesia-batch2.json'));
const get=(port,path,host)=>new Promise((resolve,reject)=>{http.get({host:'127.0.0.1',port,path,headers:{host}},r=>{let body='';r.setEncoding('utf8');r.on('data',d=>body+=d);r.on('end',()=>resolve({status:r.statusCode,body,location:r.headers.location}));}).on('error',reject);});
(async()=>{let sites=0;for(const p of profiles){const app=createSiteApp(p.domain,{rich:false}),server=app.listen(0,'127.0.0.1');await new Promise(r=>server.listening?r():server.once('listening',r));try{const port=server.address().port,home=await get(port,'/',p.domain);if(home.status!==200||!home.body.includes('Bahasa Indonesia'))throw Error(p.domain+' recovery home');const entry=p.entries.find(e=>e.kind!=='home'),alias=await get(port,entry.path,p.domain);if(alias.status!==302)throw Error('Recovery alias');const article=await get(port,alias.location,p.domain);if(article.status!==200||!article.body.includes('<h1>')||article.body.length<1000)throw Error('Recovery body');sites++;}finally{await new Promise(r=>server.close(r));}}console.log(JSON.stringify({event:'recovery-verified',sites,image:process.env.RECOVERY_IMAGE,sharedDatabaseRetained:true}));})().catch(e=>{console.error(e);process.exitCode=1});
"""
 output=run(['docker','run','--rm','--network','brazil-platform','--read-only','--cap-drop','ALL','--security-opt','no-new-privileges:true','-e','API_BASE=http://api:8000','-e','SITE_VIEW=basic','-e','RECOVERY_IMAGE='+recovery,recovery,'node','-e',script])
 result=json.loads(output);assert result['sites']==30;save('recovery',result);emit(result)
elif action=='preserved':
 code="""
import json,sys
from sqlalchemy import select,func
from app.storage import Database,sites,categories,articles,tasks,published,analytics_sites
import os
before=json.load(sys.stdin);database=Database(os.environ['DATABASE_URL']);ids=[s['id'] for s in before['sites']]
with database.connect() as c:
 data={r['id']:r['data'] for r in c.execute(select(sites).where(sites.c.id.in_(ids))).mappings()}
 assert len(data)==14
 for old in before['sites']:
  assert all(data[old['id']].get(k)==v for k,v in old.items()),old['domain']
 totals={t.name:c.execute(select(func.count()).select_from(t).where((t.c.id if t is sites else t.c.site_id).in_(ids))).scalar_one() for t in [sites,categories,articles,tasks,published,analytics_sites]}
 assert all(totals[k]==v for k,v in before['counts'].items())
 assert totals['categories']==9 and totals['tasks']==15
 print(json.dumps({'existingNativeSites':14,'originalIdentityAndEnablementPreserved':True,'counts':totals,'passed':True}))
"""
 result=json.loads(run(base+['exec','-T','api','.venv/bin/python','-c',code],input=json.dumps(packet['nativeBefore'])))
 original=(batch/'gateway-before.conf').read_text();gateway=(root/'nginx/managed.conf').read_text()
 assert gateway.startswith(original) and gateway.count('# BEGIN indonesia-batch2-20261211')==1
 result['originalGatewayConfigPreserved']=True;result['managementImages']=actual_images()
 assert result['managementImages']=={'pc':before['PC_IMAGE'],'api':before['API_IMAGE'],'admin':admin}
 save('preserved',result);emit({'event':'existing-system-preserved',**result})
elif action=='snapshot':
 result={'checkedAt':datetime.now(timezone.utc).isoformat(),'managementImages':actual_images(),'containers':[{'domain':p['domain'],'name':'brazil-indo2-indo2-'+p['key']+'-1','state':inspect('brazil-indo2-indo2-'+p['key']+'-1')['State'],'image':inspect('brazil-indo2-indo2-'+p['key']+'-1')['Config']['Image']} for p in profiles]}
 save('runtime-after',result);emit(result)
else:raise ValueError('Unsupported scoped deployment action')
