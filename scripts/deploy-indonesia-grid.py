import concurrent.futures,fcntl,hashlib,json,os,subprocess,sys,urllib.request
from pathlib import Path
from datetime import datetime,timezone
packet=json.load(sys.stdin);action=packet['action'];root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-grid-polish-20261211';os.umask(0o077);batch.mkdir(exist_ok=True,mode=0o700)
def run(args):return subprocess.run(args,check=True,capture_output=True,text=True).stdout
def inspect(name):return json.loads(run(['docker','inspect',name]))[0]
def sha(value):return hashlib.sha256(value).hexdigest()
def save(name,data):(batch/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2))
def emit(data):print(json.dumps(data,ensure_ascii=False),flush=True)
profiles=packet['profiles'];assert len(profiles)==30
def management():return {s:{'image':inspect('brazil-site-group-'+s+'-1')['Config']['Image'],'id':inspect('brazil-site-group-'+s+'-1')['Id']} for s in ['pc','api','admin']}
def fronts():return {p['domain']:{'container':'brazil-indo2-indo2-'+p['key']+'-1','image':inspect('brazil-indo2-indo2-'+p['key']+'-1')['Config']['Image'],'id':inspect('brazil-indo2-indo2-'+p['key']+'-1')['Id']} for p in profiles}
if action=='snapshot':
 result={'savedAt':datetime.now(timezone.utc).isoformat(),'management':management(),'sites':fronts(),'gatewaySha256':sha((root/'nginx/managed.conf').read_bytes()),'frontendEnvSha256':sha((root/'images.indonesia-batch2.env').read_bytes())}
 assert all(s['image'].split(':')[-1] in ['592239622509ff0ed0561d77022d474ed93071b7','350a2db124eca8d609c790a1d3eea2f987c8f1ef'] for s in result['sites'].values()),'A site has a later release: inspect before changing it'
 if (batch/'before.json').exists():assert json.loads((batch/'before.json').read_text())['sites']==result['sites'],'Saved baseline changed'
 else:save('before',result);(batch/'images-before.env').write_text((root/'images.indonesia-batch2.env').read_text())
 emit(result);raise SystemExit(0)
before=json.loads((batch/'before.json').read_text());assert management()==before['management'],'Existing management changed'
assert sha((root/'nginx/managed.conf').read_bytes())==before['gatewaySha256'],'Gateway changed'
image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+packet['revision']
compose=['docker','compose','--project-name','brazil-indo2','--env-file',str(root/'images.indonesia-batch2.env'),'-f',str(root/'compose.indonesia-batch2.yaml')]
if action=='deploy':
 lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 assert fronts()==before['sites'],'Another frontend release changed; preserve it'
 artifact=json.loads(run(['docker','image','inspect',image]))[0];assert artifact['RepoDigests']
 dest=root/'images.indonesia-batch2.env';current=dest.read_text();assert sha(current.encode())==before['frontendEnvSha256']
 values=dict(line.split('=',1) for line in current.splitlines() if line);keys={'INDO2_'+p['key'].upper()+'_IMAGE' for p in profiles};assert set(values)==keys
 dest.write_text(''.join(k+'='+image+'\n' for k in values))
 for offset in range(0,30,10):
  run(compose+['up','--no-deps','-d','--wait','--wait-timeout','180',*['indo2-'+p['key'] for p in profiles[offset:offset+10]]]);emit({'event':'group-ready','count':min(offset+10,30)})
 assert management()==before['management'];save('release',{'image':image,'imageId':artifact['Id'],'digests':artifact['RepoDigests'],'managementUnchanged':True,'databaseWritten':False,'gatewayChanged':False});emit({'event':'deployed','sites':30,'image':image})
elif action=='verify':
 client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
 def get(url,host=None):
  with client.open(urllib.request.Request(url,headers={'User-Agent':'SiteGroup-Grid-Check/1.0','DNT':'1',**({'Host':host} if host else {})}),timeout=35) as response:return response.status,response.read()
 api_ip=inspect('brazil-site-group-api-1')['NetworkSettings']['Networks']['brazil-platform']['IPAddress']
 def check(p):
  container=inspect('brazil-indo2-indo2-'+p['key']+'-1');assert container['Config']['Image']==image and container['State']['Health']['Status']=='healthy'
  address='http://'+container['NetworkSettings']['Networks']['brazil-platform']['IPAddress']+':3000';status,body=get(address+'/',p['domain']);assert status==200 and b'20261211-grid1' in body and b'Untuk pembaca di Indonesia' in body
  status,css=get(address+'/nusantara2/site.css',p['domain']);assert status==200 and sha(css)==packet['cssSha256']
  _,payload=get('http://'+api_ip+':8000/v1/public/site?domain='+p['domain']);data=json.loads(payload);articles={a['id']:a for a in data['articles']}
  assert all(e['id'] in articles for e in p['entries']);assert data['site']['domain']==p['domain']
  for e in p['entries']:
   status,body=get(address+e['path'],p['domain']);assert status==200 and articles[e['id']]['body'] in body.decode(),(p['domain'],e['path'])
  imgs=[i for i in packet['images'] if i['siteId']==p['id']]
  for i in imgs:
   status,body=get(address+i['src'],p['domain']);assert status==200 and sha(body)==i['sha256']
  return {'domain':p['domain'],'pages':len(p['entries']),'images':len(imgs),'healthy':True,'image':image}
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,profiles))
 result={'checkedAt':datetime.now(timezone.utc).isoformat(),'sites':30,'pages':sum(r['pages'] for r in results),'images':sum(r['images'] for r in results),'results':results,'managementUnchanged':management()==before['management'],'gatewayUnchanged':sha((root/'nginx/managed.conf').read_bytes())==before['gatewaySha256'],'passed':True};assert result['managementUnchanged'] and result['gatewayUnchanged'];save('verification',result);emit(result)
else:raise ValueError('Unsupported action')
