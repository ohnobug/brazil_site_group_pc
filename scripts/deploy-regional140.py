"""Append and verify this batch only. All managed content stays in the central API."""
import concurrent.futures,fcntl,hashlib,json,os,re,subprocess,sys,tarfile,time,urllib.request,urllib.error
from pathlib import Path,PurePosixPath
from datetime import datetime,timezone
packet=json.load(sys.stdin);host=packet['host'];action=packet['action'];root=Path('/opt/brazil-site-group');batch=root/'backups/regional140-20261214';os.umask(0o077);batch.mkdir(exist_ok=True)
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
profiles=[p for p in packet['profiles'].values() if p['host']==host];assert len(profiles)==(110 if host=='46.250.237.49' else 30)
revision=packet['revision'];assert re.fullmatch('[a-f0-9]{40}',revision)
build=packet['build'];assert build['result']=='SUCCESS' and any(a.get('lastBuiltRevision',{}).get('SHA1')==revision for a in build['actions'])
image='46.250.237.49:8443/brazil-site-group/brazil-site-group-regional140:'+revision
def run(args,**kwargs):
 result=subprocess.run(args,text=True,capture_output=True,**kwargs)
 if result.returncode:raise RuntimeError(result.stderr[-1600:])
 return result.stdout
def inspect(name):return json.loads(run(['docker','inspect',name]))[0]
def save(name,value):(batch/(name+'.json')).write_text(json.dumps(value,ensure_ascii=False,indent=2))
def emit(value):print(json.dumps(value,ensure_ascii=False),flush=True)
def inventory():return {c['Name'].lstrip('/'):{'id':c['Id'],'image':c['Config']['Image'],'imageId':c['Image']} for c in json.loads(run(['docker','inspect',*run(['docker','ps','-q']).split()]))}
def preserved():
 current=inventory()
 for before in packet['before']['containers']:
  assert before['name'] in current and current[before['name']]['id']==before['id'] and current[before['name']]['image']==before['image'],'Existing container changed: '+before['name']
 return len(packet['before']['containers'])
def address(name):return 'http://'+inspect(name)['NetworkSettings']['Networks']['brazil-platform']['IPAddress']
client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def get(url,domain):
 try:
  with client.open(urllib.request.Request(url,headers={'Host':domain,'DNT':'1','User-Agent':'Regional140-Release-Check/1.0'}),timeout=30) as response:return response.status,response.read()
 except urllib.error.HTTPError as e:return e.code,e.read()
compose=['docker','compose','--project-name','brazil-r140','--env-file',str(root/'images.regional140.env'),'-f',str(root/'compose.regional140.yaml')]
if action=='media':
 rows=[i for i in packet['media']['images'] if i['siteId'] in {p['id'] for p in profiles}];expected={next(p['key'] for p in profiles if p['id']==i['siteId'])+'/'+Path(i['src']).name:i for i in rows};seen=set()
 archive_path=batch/('media-'+host+'.tar.gz');base=root/'media/regional140-20261214';base.mkdir(parents=True,exist_ok=True);base.chmod(0o755)
 for p in profiles:
  directory=base/p['key'];directory.mkdir(exist_ok=True);directory.chmod(0o755)
 with tarfile.open(archive_path) as archive:
  for member in archive:
   name=member.name;parts=PurePosixPath(name).parts;assert member.isfile() and name in expected and len(parts)==2 and '..' not in parts and name not in seen,'Invalid media archive member'
   raw=archive.extractfile(member).read();assert hashlib.sha256(raw).hexdigest()==expected[name]['sha256'];dest=base.joinpath(*parts)
   if dest.exists():assert hashlib.sha256(dest.read_bytes()).hexdigest()==expected[name]['sha256'],'Existing batch image differs'
   else:
    with dest.open('xb') as file:file.write(raw)
    dest.chmod(0o644)
   seen.add(name)
 assert seen==set(expected);save('media-installed',{'host':host,'sites':len(profiles),'images':len(seen)});emit({'event':'media-installed','sites':len(profiles),'images':len(seen)})
elif action=='launch':
 assert not (batch/'deployment-plan.json').exists(),'Existing batch deployment: inspect before retry'
 preserved();before=inventory();assert all('brazil-r140-r140-'+p['key']+'-1' not in before for p in profiles)
 artifact=json.loads(run(['docker','image','inspect',image]))[0];assert artifact['Config']['Labels']['org.opencontainers.image.revision']==revision
 memory=int(next(line.split()[1] for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024;assert memory>len(profiles)*24+512,'Insufficient memory budget'
 assert (batch/'media-installed.json').exists()
 if host=='216.128.173.106':assert (root/'cert-trust/regional140-central.pem').is_file()
 assert len(packet['compose']['services'])==len(profiles)
 config=json.dumps(packet['compose'],indent=2)+'\n';env=''.join('R140_'+p['key'].upper()+'_IMAGE='+image+'\n' for p in profiles)
 for name,value in [('compose.regional140.yaml',config),('images.regional140.env',env)]:
  target=root/name
  if target.exists():assert target.read_text()==value,'Existing batch configuration differs'
  else:target.write_text(value);target.chmod(0o600)
 plan={'host':host,'createdAt':datetime.now(timezone.utc).isoformat(),'revision':revision,'image':image,'imageId':artifact['Id'],'digests':artifact.get('RepoDigests',[]),'profiles':[{'domain':p['domain'],'key':p['key']} for p in profiles],'existingContainers':before,'gatewayBeforeSha256':hashlib.sha256((root/'nginx/managed.conf').read_bytes()).hexdigest(),'databaseRollback':False,'staging':True}
 save('deployment-plan',plan);(batch/'gateway-before.conf').write_bytes((root/'nginx/managed.conf').read_bytes())
 (batch/'gateway-owned.conf').write_text(packet['nginx']);(root/'deploy').mkdir(exist_ok=True);helper=root/'deploy/rollback-regional140-20261214.py';assert not helper.exists() or helper.read_text()==packet['rollbackSource'];helper.write_text(packet['rollbackSource']);helper.chmod(0o700)
if action in ('launch','resume'):
 plan=json.loads((batch/'deployment-plan.json').read_text())
 assert image==plan['image'] and plan['imageId']==inspect(image)['Id']
 assert json.loads((root/'compose.regional140.yaml').read_text())==packet['compose']
 assert (root/'images.regional140.env').read_text()==''.join('R140_'+p['key'].upper()+'_IMAGE='+image+'\n' for p in profiles)
 assert (batch/'gateway-owned.conf').read_text()==packet['nginx']
 artifact=inspect(image);preserved()
 for offset in range(0,len(profiles),10):
  names=['r140-'+p['key'] for p in profiles[offset:offset+10]];run(compose+['up','--pull','never','--no-recreate','--no-deps','-d','--wait','--wait-timeout','150',*names]);emit({'event':'healthy','host':host,'completed':min(offset+10,len(profiles)),'sites':len(profiles)})
 emit({'event':'launched','host':host,'sites':len(profiles),'image':image,'imageId':artifact['Id'],'digests':artifact.get('RepoDigests',[])})
elif action=='media':pass
elif action=='gateway':
 gate=(root/'.gateway.lock').open('a');fcntl.flock(gate,fcntl.LOCK_EX|fcntl.LOCK_NB);target=root/'nginx/managed.conf';current=target.read_text();marker='# BEGIN regional140-20261214';addition=marker+'\n'+packet['nginx']+'\n# END regional140-20261214\n'
 assert all(inspect('brazil-r140-r140-'+p['key']+'-1')['State']['Health']['Status']=='healthy' for p in profiles)
 if marker in current:assert addition in current,'Existing batch gateway differs'
 else:
  assert all(not re.search(r'\b'+re.escape(p['domain'])+r'\b',current) for p in profiles),'Domain already configured'
  nginx=next(n for n,v in inventory().items() if (inspect(n)['Config'].get('Labels') or {}).get('com.docker.compose.service')=='nginx')
  updated=current+('' if current.endswith('\n') else '\n')+addition;target.write_text(updated)
  try:run(['docker','exec',nginx,'nginx','-t'])
  except Exception:
   if target.read_text()==updated:target.write_text(current)
   raise
  run(['docker','exec',nginx,'nginx','-s','reload']);save('gateway',{'beforeSha256':hashlib.sha256(current.encode()).hexdigest(),'afterSha256':hashlib.sha256(updated.encode()).hexdigest(),'oldPrefixPreserved':updated.startswith(current),'httpStagingOnly':True})
 emit({'event':'gateway-ready','host':host,'sites':len(profiles),'dnsAndTlsPending':True})
elif action in ('verify','verify-content'):
 plan=json.loads((batch/'deployment-plan.json').read_text());assert plan['image']==image
 def verify(p):
  name='brazil-r140-r140-'+p['key']+'-1';container=inspect(name);url=address(name)+':3000';assert container['Config']['Image']==image and container['State']['Health']['Status']=='healthy';assert container['HostConfig']['ReadonlyRootfs'] and container['Config']['User']=='1000:1000' and not container['HostConfig']['PortBindings']
  mounts=[m for m in container['Mounts'] if m['Type']=='bind'];assert all(not m['RW'] for m in mounts);assert any(m['Source']==str(root/'media/regional140-20261214'/p['key']) and m['Destination']=='/app/media' for m in mounts);assert len(mounts)==(1 if host=='46.250.237.49' else 2)
  status,raw=get(url+'/',p['domain']);body=raw.decode();assert status==200 and 'lang="'+p['language']+'"' in body and p['timezone'] in body and 'noindex, follow' in body
  status,css=get(url+'/regional140/site.css',p['domain']);assert status==200 and hashlib.sha256(css).hexdigest()==packet['cssSha256']
  status,_=get(url+'/',next(q['domain'] for q in profiles if q['id']!=p['id']));assert status==421
  status,_=get(url+'/api/workspace',p['domain']);assert status==404
  # Ask the same domain-pinned reader inside its own process environment; this also verifies BR TLS trust.
  code="import server,json,os;from pathlib import Path;p=json.loads((Path('profiles')/(os.environ['SITE_DOMAIN']+'.json')).read_text());print(json.dumps(server.ContentReader(p).read()))"
  data=json.loads(run(['docker','exec',name,'python','-c',code]));assert data['site']['id']==p['id']
  metric=data['site'].get('umami')
  if action=='verify' or metric:assert metric and metric['domain']==p['domain'] and metric['websiteId'] in body
  assert p['ui']['intro'] in body or __import__('html').escape(p['ui']['intro']) in body
  published={a['id']:a for a in data['articles']}
  for entry in p['entries']:
   status,raw=get(url+entry['path'],p['domain']);assert status==200 and published[entry['id']]['body'] in raw.decode(),(p['domain'],entry['path'],'native body')
  rows=[i for i in packet['media']['images'] if i['siteId']==p['id']]
  for row in rows:
   status,raw=get(url+row['src'],p['domain']);assert status==200 and hashlib.sha256(raw).hexdigest()==row['sha256']
  status,origin=get('http://127.0.0.1/',p['domain']);assert status==200 and '<html lang="'+p['language']+'"' in origin.decode()
  return {'domain':p['domain'],'host':host,'healthy':True,'pages':len(p['entries']),'images':len(rows),'centralApi':True,'uniqueTracker':metric['websiteId'] if metric else None,'readOnly':True,'isolated':True}
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(verify,profiles))
 bound=[r['uniqueTracker'] for r in results if r['uniqueTracker']];assert len(set(bound))==len(bound);count=preserved();output={'event':action,'analyticsCount':len(bound),'analyticsComplete':len(bound)==len(results),'host':host,'sites':len(results),'pages':sum(r['pages'] for r in results),'images':sum(r['images'] for r in results),'existingContainersPreserved':count,'results':results,'passed':True};save('verification',output);emit(output)
else:raise ValueError('Unsupported action')
