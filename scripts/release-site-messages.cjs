const fs=require('node:fs'),zlib=require('node:zlib'),{spawn}=require('node:child_process');
const folder='reports/site-messages-2026-12-09/',action=process.argv[2];
if(!['candidate','promote','verify'].includes(action))throw Error('Expected candidate/promote/verify');
const reviewed=JSON.parse(fs.readFileSync('E:/brazil_site_group/reports/site-messages-2026-12-09/preview-validation.json'));if(!reviewed.passed||reviewed.scenes!==9)throw Error('Browser review missing');
const images={};for(const service of ['api','admin','pc']){const build=JSON.parse(fs.readFileSync(folder+'build-'+service+'.json'));const sha=build.actions.filter(a=>a.lastBuiltRevision?.SHA1).at(-1)?.lastBuiltRevision.SHA1;if(build.building||build.result!=='SUCCESS'||!/^[a-f0-9]{40}$/.test(sha||''))throw Error('Build incomplete: '+service);images[service]='46.250.237.49:8443/brazil-site-group/brazil-site-group-'+service+':'+sha;}
const revisions={api:'56034e057a5546f8f3beda0007b012fb135f60bb',admin:'167f2bab6db53e8594ce7b77e84264b3b71ff1dc',pc:'e5a8bb968836683c723da7c4f96d98cec5ef9dff'};
for(const [service,sha] of Object.entries(revisions))if(images[service].split(':').at(-1)!==sha)throw Error('CI is not the reviewed revision: '+service);
const expected={API_IMAGE:'46.250.237.49:8443/brazil-site-group/brazil-site-group-api:53c7c802ee2ed0efa09044d33fe4a538e59d616f',ADMIN_IMAGE:'46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:bab225be41aa6d0f96d2e98b117244be5629c30a',PC_IMAGE:'46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:d960783c8c1064182d40a4e55bfeec72efa2486e'};
if(action==='promote'){const c=JSON.parse(fs.readFileSync(folder+'candidate.json'));if(JSON.stringify(c.images)!==JSON.stringify(images)||!c.validation?.contact?.passed)throw Error('Candidate does not match release');}
const source='E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/';
const packet={profiles:Object.values(JSON.parse(fs.readFileSync('src/generated/region-portals.json'))),images:JSON.parse(fs.readFileSync(source+'provenance.json')).images,existingSites:JSON.parse(fs.readFileSync(source+'runtime-before.json')).native.sites};
const verifier=fs.readFileSync('scripts/verify-ph-bd-runtime.cjs','utf8');
const contactVerifier=String.raw`const http=require('http'),fs=require('fs'),crypto=require('crypto');const packet=JSON.parse(fs.readFileSync(0,'utf8')),api=process.env.NUXT_API_BASE;const get=(host,path,options={},body='')=>new Promise((resolve,reject)=>{const q=http.request('http://127.0.0.1:3000'+path,{...options,headers:{host,...options.headers}},r=>{let text='';r.setEncoding('utf8');r.on('data',v=>text+=v);r.on('end',()=>resolve({status:r.statusCode,body:text,headers:r.headers}));});q.on('error',reject);q.setTimeout(20000,()=>q.destroy(Error('Timeout')));q.end(body);});(async()=>{let count=0;for(const site of [...packet.profiles,...packet.existingSites]){const r=await get(site.domain,'/contact');if(r.status!==200||!r.body.includes('name="message"')||!r.body.includes('name="nonce"')||!r.body.includes(site.domain)||r.body.includes('type="email"')||!r.body.includes('data-website-id='))throw Error('Contact route failed: '+site.domain);const home=await get(site.domain,'/');if(!home.body.includes('href="/contact'))throw Error('Contact link missing: '+site.domain);count++;}const domain=packet.profiles[0].domain,r=await get(domain,'/contact'),fields=Object.fromEntries(['nonce','id','pagePath'].map(k=>[k,r.body.match(new RegExp('name="'+k+'" value="([^"]+)"'))[1]]));fields.message='Deployment verification only: private contact form delivery. No editorial correction requested.';fields.name='System delivery check';const cookie=r.headers['set-cookie'].map(c=>c.split(';')[0]).join('; '),headers={Origin:'https://'+domain,Cookie:cookie,'Content-Type':'application/x-www-form-urlencoded'},body=new URLSearchParams(fields).toString();const bad=await get(domain,'/contact/send',{method:'POST',headers:{...headers,Origin:'https://unrelated.example'}},body);if(bad.status!==403)throw Error('Origin guard failed');const sent=await get(domain,'/contact/send',{method:'POST',headers},body);if(sent.status!==200||!sent.body.includes('role="status"'))throw Error('Delivery not acknowledged');const repeat=await get(domain,'/contact/send',{method:'POST',headers},body);if(repeat.status!==200)throw Error('Retry failed');const denied=await fetch(api+'/v1/admin/sites/'+packet.profiles[0].id+'/messages');if(denied.status!==401)throw Error('Inbox publicly accessible');console.log('CONTACT_JSON='+JSON.stringify({passed:true,sites:count,privateInbox:true,noEmailRequired:true,testMessageId:fields.id,testSiteId:packet.profiles[0].id}));})().catch(e=>{console.error(e);process.exitCode=1});`;
const data={action,images,expected,packet,verifier,contactVerifier};
const remote=String.raw`
import base64,contextlib,gzip,json,os,subprocess,sys,time
from datetime import datetime,timezone
from pathlib import Path
os.umask(0o077)
sys.path.insert(0,'/opt/brazil-site-group/deploy')
import production_runtime as runtime
payload=json.loads(gzip.decompress(base64.b64decode('${zlib.gzipSync(Buffer.from(JSON.stringify(data))).toString('base64')}')))
action=payload['action'];images=payload['images'];root=runtime.ROOT
folder=root/'backups/site-messages-20261209';folder.mkdir(mode=0o700,parents=True,exist_ok=True)
def run(args,**kwargs):return subprocess.run(args,check=True,text=True,**kwargs)
def scoped_backup():
 checkpoint=folder/('checkpoint-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));checkpoint.mkdir(mode=0o700)
 for name,source in [('images.env',root/'images.env'),('managed.conf',root/'nginx/managed.conf')]: (checkpoint/name).write_text(source.read_text())
 snapshot="""import json,os\nfrom sqlalchemy import MetaData,Table,inspect,select\nfrom app.storage import Database,sites,categories,articles,tasks,published,ads,analytics_sites,state\ndb=Database(os.environ['DATABASE_URL'])\nselected=[state,sites,categories,articles,tasks,published,ads,analytics_sites]\nif inspect(db.engine).has_table('site_reader_messages'):selected.append(Table('site_reader_messages',MetaData(),autoload_with=db.engine))\nwith db.connect() as c:\n for table in selected:\n  print(json.dumps({'table':table.name,'rows':[dict(row) for row in c.execute(select(table)).mappings()]},ensure_ascii=False,default=str),flush=True)\n"""
 target=checkpoint/'core-content-and-messages.jsonl.gz'
 p=subprocess.Popen(['docker','exec','-i','brazil-site-group-production-api-1','.venv/bin/python','-u','-c',snapshot],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 try:
  with gzip.open(target,'wb') as archive:
   while chunk:=p.stdout.read(1024*1024):archive.write(chunk)
  error=p.stderr.read().decode();assert p.wait()==0,'Scoped native backup failed: '+error
  with gzip.open(target,'rb') as archive:
   while archive.read(1024*1024):pass
 except BaseException:
  p.terminate();target.unlink(missing_ok=True);raise
 (checkpoint/'scope.json').write_text(json.dumps({'services':['api','admin','pc'],'schemaChange':'additive site_reader_messages table only','coreContentAndMessages':True,'originalMediaModified':False,'collectionArchivesModified':False,'dataRollback':False}))
 print('Scoped content, messages and release checkpoint: '+str(checkpoint)+' ('+str(target.stat().st_size)+' bytes)',flush=True)
runtime.backup=scoped_backup
def node(container,script,packet):
 p=run(['docker','exec','-i',container,'node','-e',script],input=json.dumps(packet),capture_output=True)
 return p.stdout
def validate(pc,api,admin):
 out=node(pc,payload['verifier'].replace('http://api:8000','http://'+api+':8000'),payload['packet'])
 native=json.loads(next(s[12:] for s in out.splitlines() if s.startswith('RESULT_JSON=')))
 out=node(pc,payload['contactVerifier'],payload['packet']);contact=json.loads(next(s[13:] for s in out.splitlines() if s.startswith('CONTACT_JSON=')))
 code="""import json,os\nfrom sqlalchemy import select\nfrom app.main import create_app\nfrom app.site_messages import messages,StatusChange\napp=create_app();db=app.state.db\nwith db.connect() as c:\n row=c.execute(select(messages).where(messages.c.id==MESSAGE_ID)).mappings().one()\n assert row['site_id']==SITE_ID and row['message'].startswith('Deployment verification only:')\n revision=row['revision']\nendpoint=next(r.endpoint for r in app.routes if getattr(r,'path','')=='/v1/admin/sites/{site_id}/messages/{message_id}')\nendpoint(SITE_ID,MESSAGE_ID,StatusChange(status='spam',revision=revision))\nprint(json.dumps({'durable':True,'testMarkedSpam':True}))\n""".replace('MESSAGE_ID',repr(contact['testMessageId'])).replace('SITE_ID',repr(contact['testSiteId']))
 run(['docker','exec','-i',api,'.venv/bin/python','-'],input=code,capture_output=True)
 out=node(pc,"fetch('http://"+admin+"/').then(r=>r.text()).then(async html=>{if(!html.includes('/brazil-admin/assets/'))throw Error('Wrong admin build base');const match=html.match(/src=\"([^\"]+\\.js)\"/);if(!match)throw Error('Admin entry missing');const entry=await(await fetch('http://"+admin+"'+match[1].replace('/brazil-admin',''))).text();if(!entry.includes('MessagesPanel-'))throw Error('Inbox not present in admin build');console.log('ok')}).catch(e=>{console.error(e);process.exitCode=1})",{})
 return {'native':{k:native[k] for k in ['sites','pages','sourceImages','uniqueAnalyticsIds','existingSitesChecked']},'contact':contact,'admin':True}
if action=='candidate':
 current=dict(line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line)
 for key,value in payload['expected'].items():assert current[key]==value,'Concurrent production release before candidate: '+key
 names={s:'site-messages-candidate-'+s+'-20261209' for s in images}
 for name in names.values():assert subprocess.run(['docker','inspect',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode!=0,'Candidate already exists'
 runtime.backup()
 (folder/'images-before.env').write_text((root/'images.env').read_text())
 (folder/'managed-before.conf').write_text((root/'nginx/managed.conf').read_text())
 for image in images.values():run(['docker','pull',image],stdout=subprocess.DEVNULL)
 config=json.loads(subprocess.check_output(['docker','inspect','brazil-site-group-production-api-1'],text=True))[0]
 env=folder/'candidate.env';env.write_text('\n'.join(v for v in config['Config']['Env'] if not v.startswith('COLLECTION_WORKER_ENABLED='))+'\nCOLLECTION_WORKER_ENABLED=false\n')
 try:
  run(['docker','run','-d','--name',names['api'],'--label','codex.task=site-messages-20261209','--network','brazil-production','--env-file',str(env),'--volumes-from','brazil-site-group-production-api-1:ro',images['api']],stdout=subprocess.DEVNULL)
  run(['docker','run','-d','--name',names['admin'],'--label','codex.task=site-messages-20261209','--network','brazil-production',images['admin']],stdout=subprocess.DEVNULL)
  run(['docker','run','-d','--name',names['pc'],'--label','codex.task=site-messages-20261209','--network','brazil-production','-e','NUXT_API_BASE=http://'+names['api']+':8000','-e','PORT=3000','-e','HOST=0.0.0.0',images['pc']],stdout=subprocess.DEVNULL)
  for i in range(60):
   try:node(names['pc'],"Promise.all([fetch('http://127.0.0.1:3000/healthz'),fetch(process.env.NUXT_API_BASE+'/healthz')]).then(rs=>{if(rs.some(r=>!r.ok))throw Error()}).catch(()=>process.exit(1))",{});break
   except subprocess.CalledProcessError:
    if i==59:raise
    time.sleep(1)
  result=validate(names['pc'],names['api'],names['admin'])
 finally:
  env.unlink(missing_ok=True)
  for name in reversed(list(names.values())):subprocess.run(['docker','rm','-f',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 print('ACTION_JSON='+json.dumps({'action':action,'images':images,'validation':result,'checkpoint':str(folder)}),flush=True)
elif action=='promote':
 original=runtime.exclusive
 @contextlib.contextmanager
 def guarded(name):
  with original(name):
   if name=='.promotion.lock':
    current=dict(line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line)
    for key,value in payload['expected'].items():assert current[key]==value,'Concurrent production release: '+key
   yield
 runtime.exclusive=guarded
 original_verify=runtime.verify_public
 result=None
 def verify_release():
  global result
  original_verify()
  result=validate('brazil-site-group-production-pc-1','brazil-site-group-production-api-1','brazil-site-group-production-admin-1')
 runtime.verify_public=verify_release
 runtime.promote(images)
 digests={s:json.loads(subprocess.check_output(['docker','inspect',image],text=True))[0]['RepoDigests'] for s,image in images.items()}
 print('ACTION_JSON='+json.dumps({'action':action,'completedAt':datetime.now(timezone.utc).isoformat(),'images':images,'digests':digests,'previous':payload['expected'],'validation':result,'checkpoint':str(folder),'dataRollback':False}),flush=True)
else:
 result=validate('brazil-site-group-production-pc-1','brazil-site-group-production-api-1','brazil-site-group-production-admin-1')
 print('ACTION_JSON='+json.dumps({'action':action,'images':images,'validation':result}),flush=True)
`;
const child=spawn('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';child.stdout.on('data',d=>{out+=d;process.stdout.write(d)});child.stderr.on('data',d=>{err+=d;process.stderr.write(d)});child.stdin.end(remote);child.on('close',status=>{fs.writeFileSync(folder+action+'.log',out+err);const result=out.split('\n').find(s=>s.startsWith('ACTION_JSON='));if(result)fs.writeFileSync(folder+(action==='promote'?'production':action)+'.json',JSON.stringify(JSON.parse(result.slice(12)),null,2)+'\n');process.exitCode=status||0;});
