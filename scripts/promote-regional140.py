"""Roll out the verified image and only enable indexing on HTTPS-confirmed domains."""
import sys,json,pathlib,subprocess,time,os,fcntl,urllib.request,hashlib
from pathlib import Path
packet=json.load(sys.stdin)
root=Path('/opt/brazil-site-group');batch=root/'backups/regional140-20261214'
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
os.umask(0o077)
def run(args):
 r=subprocess.run(args,capture_output=True,text=True,timeout=300)
 if r.returncode:raise RuntimeError(r.stderr[-850:])
 return r.stdout
def put(p,text):
 t=p.with_suffix(p.suffix+'.regional140.next')
 with t.open('x') as f:f.write(text)
 t.replace(p)
def jsonfile(p):return json.loads(p.read_text())
def emit(o):print(json.dumps(o),flush=True)
def name(p):return 'brazil-r140-r140-'+p['key']+'-1'
planfile=batch/'deployment-plan.json';plan=jsonfile(planfile)
stage='25a48920ec5571e46af8007fd67d46d9b2e96c2e'
release='6413d6aa21ef46008115c18c53b25997019ce1fa'
assert plan['revision'] in (stage,release) and plan['host']==packet['host']
approved=packet['build']
assert approved['result']=='SUCCESS' and any(a.get('lastBuiltRevision',{}).get('SHA1')==release for a in approved['actions'])
image=plan['image'].split('regional140:')[0]+'regional140:'+release
artifact=json.loads(run(['docker','image','inspect',image]))[0]
assert artifact['Config']['Labels']['org.opencontainers.image.revision']==release
previous=batch/'preindex-plan.json';cf=root/'compose.regional140.yaml';ev=root/'images.regional140.env'
if not previous.exists():
 assert plan['revision']==stage and jsonfile(cf)==packet['compose']
 for p in (ev,cf):(batch/('preindex-'+p.name)).write_bytes(p.read_bytes())
 previous.write_bytes(planfile.read_bytes())
before=jsonfile(previous)
assert before['revision']==stage and before['profiles']==plan['profiles']
approved_hosts={r['domain'] for r in packet['checks']['results'] if r['passed'] and r['tracker']}
ready=set(jsonfile(batch/'gateway.json')['readyDomains'])
assert approved_hosts<=ready
profiles=plan['profiles'];names=[name(p) for p in profiles]
cs=json.loads(run(['docker','inspect',*names]))
config=jsonfile(cf)
assert set(config['services'])==set(packet['compose']['services'])
active=[];work=[];newenv=''
for c,p in zip(cs,profiles):
 d=p['domain'];key='r140-'+p['key']
 assert c['Name']=='/'+name(p) and c['Image'] in (before['imageId'],artifact['Id'])
 assert c['Config']['Labels']['site-group.domain']==d
 target=config['services'][key];base=packet['compose']['services'][key]
 assert all(v==base[k] for k,v in target.items() if k not in ('environment','healthcheck'))
 assert {k:v for k,v in target['environment'].items() if k!='PUBLIC_INDEXING'}=={k:v for k,v in base['environment'].items() if k!='PUBLIC_INDEXING'}
 is_live='PUBLIC_INDEXING=1' in c['Config']['Env']
 if is_live:assert d in ready
 enable=is_live or d in approved_hosts
 target['environment']['PUBLIC_INDEXING']='1' if enable else '0'
 target['healthcheck']={'test':['CMD','wget','-q','-O','-','http://127.0.0.1:3000/healthz'],'interval':'90s','start_interval':'3s','timeout':'8s','retries':3,'start_period':'12s'}
 newenv+='R140_'+p['key'].upper()+'_IMAGE='+image+'\n'
 if enable:active.append(d)
 if c['Image']!=artifact['Id'] or is_live!=enable:work.append(key)
expected=(batch/'preindex-images.regional140.env').read_text()
assert ev.read_text() in (expected,newenv)
put(cf,json.dumps(config,indent=2)+'\n');put(ev,newenv)
compose=['docker','compose','--project-name','brazil-r140','--env-file',str(ev),'-f',str(cf)]
for offset in range(0,len(work),5):
 run(compose+['up','--timeout','5','--pull','never','--no-deps','-d','--wait','--wait-timeout','160',*work[offset:offset+5]])
 emit({'healthy':min(offset+5,len(work)),'total':len(work)})
cs=json.loads(run(['docker','inspect',*names]))
for c,p in zip(cs,profiles):
 assert c['State']['Health']['Status']=='healthy' and c['Image']==artifact['Id']
 assert ('PUBLIC_INDEXING=1' in c['Config']['Env'])==(p['domain'] in active)
plan.update(revision=release,image=image,imageId=artifact['Id'],digests=artifact.get('RepoDigests',[]),staging=len(active)!=len(profiles),enabledDomains=active)
put(planfile,json.dumps(plan,indent=2))
emit({'event':'promoted','imageId':artifact['Id'],'image':image,'active':len(active),'total':len(profiles),'digests':plan['digests'],'domains':active})
