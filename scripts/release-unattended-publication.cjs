const fs=require('node:fs'),zlib=require('node:zlib'),{spawn,spawnSync}=require('node:child_process');
const root="C:/Users/22815/.codex/worktrees/sixty-distinct-design-20261209/pc",folder="E:/brazil_site_group/reports/local-model-editorial-2026-12-09/unattended-publication-20261213/",source="E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/";
const action=process.argv[2],revision=process.argv[3];
if(!['candidate','promote','verify'].includes(action)||!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Expected candidate/promote/verify and immutable PC revision');
const audit=JSON.parse(fs.readFileSync(source+'regional-content-quality.json','utf8'));
if(!audit.passed||audit.sites!==60||audit.pages!==1598)throw Error('Regional content is not ready');
const build=JSON.parse(fs.readFileSync(folder+'build-pc.json','utf8'));
if(build.result!=='SUCCESS'||build.building)throw Error('PC build incomplete');
const builtRevision=build.actions?.filter(a=>a.lastBuiltRevision?.SHA1).at(-1)?.lastBuiltRevision.SHA1;
if(builtRevision!==revision)throw Error('CI revision does not match requested immutable image');

const editorialQa=JSON.parse(fs.readFileSync('E:/brazil_site_group/reports/local-model-editorial-2026-12-09/unattended-publication-20261213/preview/validation.json','utf8'));if(!editorialQa.passed||editorialQa.scenes!==1718)throw Error('Editorial preview incomplete');
const qa=JSON.parse(fs.readFileSync('E:/brazil_site_group/reports/local-model-editorial-2026-12-09/unattended-publication-20261213/cover-qa/preview/qa.json','utf8'));if(qa.results.length!==240||qa.results.some(r=>!r.passed))throw Error('Four-width design checks incomplete');
if(editorialQa.packetSha256!==require('node:crypto').createHash('sha256').update(fs.readFileSync(folder+'patches.json')).digest('hex'))throw Error('Preview belongs to another publication packet');
const languageProof=JSON.parse(fs.readFileSync(folder+'language-site-correspondence.json','utf8'));if(!languageProof.passed||languageProof.articles!==859||languageProof.sites!==60||languageProof.errors.length)throw Error('Site/article/illustration language correspondence incomplete');
const before=JSON.parse(fs.readFileSync(folder+'promotion-expected.json','utf8'));
if(action==='promote'){const candidate=JSON.parse(fs.readFileSync(folder+'candidate.json'));if(candidate.image.split(':').at(-1)!==revision||candidate.validation.sites!==60||candidate.validation.pages!==1598)throw Error('Reviewed candidate differs');}
const packet={profiles:Object.values(JSON.parse(fs.readFileSync(root+'/src/generated/region-portals.json','utf8'))),images:JSON.parse(fs.readFileSync(source+'provenance.json','utf8')).images,existingSites:JSON.parse(fs.readFileSync(source+'runtime-before.json','utf8')).native.sites};
const crypto=require('node:crypto');
const editorialAssets=fs.readdirSync(root+'/public/editorial',{recursive:true}).filter(f=>/\.(svg|jpg|ttf|txt)$/.test(f)).map(f=>'public/editorial/'+f.split(String.fromCharCode(92)).join('/'));
const uiFiles=[...editorialAssets,...fs.readdirSync(root+'/views/regions/distinct',{recursive:true}).filter(f=>f.endsWith('.ejs')).map(f=>'views/regions/distinct/'+f.split(String.fromCharCode(92)).join('/')),...['distinct.css','atoms.css','compositions.css','distinct-responsive.css'].map(f=>'public/regions/'+f)];
packet.uiFiles=uiFiles.map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(root+'/'+file)).digest('hex')}));
const verifier=fs.readFileSync(root+'/scripts/verify-ph-bd-runtime.cjs','utf8').replace(' for(const p of packet.profiles){'," for(const asset of packet.uiFiles){if(crypto.createHash('sha256').update(fs.readFileSync(asset.file)).digest('hex')!==asset.sha256)throw Error('UI artifact differs: '+asset.file);}\n for(const p of packet.profiles){").replace(' for(const image of packet.images){'," const contactResults=[];\n for(const site of [...packet.profiles,...packet.existingSites]){\n  let passed=false,last={},attempts=0;\n  for(let attempt=1;attempt<=3;attempt++){\n   attempts=attempt;\n   try{const r=await get(site.domain,'/contact');last={status:r.status,message:r.body.includes('name=\"message\"'),nonce:r.body.includes('name=\"nonce\"'),tracker:r.body.includes('data-website-id=')};if(last.status===200&&last.message&&last.nonce&&last.tracker){passed=true;break}}\n   catch(error){last={error:error.message}}\n   console.log(JSON.stringify({event:'contact-check-retry',domain:site.domain,attempt,...last}));\n   if(attempt<3)await new Promise(resolve=>setTimeout(resolve,5000));\n  }\n  if(!passed)throw Error('Contact regression: '+site.domain+' '+JSON.stringify(last));\n  contactResults.push({domain:site.domain,attempts,...last});\n }\n for(const image of packet.images){").replace('   pages++;',"   if(e.kind==='home'&&!r.body.includes('data-design=\"'+p.key+'\"'))throw Error('New UI absent: '+p.domain);\n   pages++;");
const verifiedScript=verifier.replace('sourceImages:packet.images.length',"contactSitesVerified:contactResults.length,contactRetries:contactResults.reduce((n,r)=>n+r.attempts-1,0),sourceImages:packet.images.length");
const remote=String.raw`
import base64,contextlib,gzip,json,os,subprocess,sys,time
from datetime import datetime,timezone
os.umask(0o077)
sys.path.insert(0,'/opt/brazil-site-group/deploy')
import production_runtime as runtime
root=runtime.ROOT
action=${JSON.stringify(action)}
image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:${revision}'
expected=${JSON.stringify(before)}
packet=gzip.decompress(base64.b64decode('${zlib.gzipSync(Buffer.from(JSON.stringify(packet))).toString('base64')}')).decode()
script=base64.b64decode('${Buffer.from(verifiedScript).toString('base64')}').decode()
def validate(container):
 p=subprocess.run(['docker','exec','-i',container,'node','-e',script],input=packet,text=True,capture_output=True)
 print(p.stdout,flush=True)
 if p.returncode:print(p.stderr,file=sys.stderr);raise RuntimeError('Runtime validation failed')
 return json.loads(next(line[12:] for line in p.stdout.splitlines() if line.startswith('RESULT_JSON=')))
if action=='candidate':
 name='unattended-editorial-candidate-20261213'
 assert subprocess.run(['docker','container','inspect',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode!=0,'Task validation container already exists'
 subprocess.run(['docker','pull',image],check=True)
 try:
  subprocess.run(['docker','run','-d','--name',name,'--label','codex.task=sixty-distinct-design-20261209','--network','brazil-production','-e','NUXT_API_BASE=http://api:8000','-e','HOST=0.0.0.0','-e','PORT=3000',image],check=True)
  for i in range(30):
   if subprocess.run(['docker','exec',name,'node','-e',"fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:break
   time.sleep(1)
  result=validate(name)
 finally:subprocess.run(['docker','rm','-f',name],check=True)
 print('ACTION_JSON='+json.dumps({'action':action,'image':image,'validation':result}),flush=True)
elif action=='verify':
 container=subprocess.check_output([*runtime.COMPOSE,'ps','-q','pc'],text=True).strip()
 current=json.loads(subprocess.check_output(['docker','inspect','--format','{{json .Config.Image}}',container],text=True))
 assert current==image,'Production PC revision differs'
 print('ACTION_JSON='+json.dumps({'action':action,'image':image,'validation':validate(container)}),flush=True)
else:
 previous=None;checkpoint=None;original=runtime.exclusive
 @contextlib.contextmanager
 def guarded(name):
  global previous
  with original(name):
   if name=='.promotion.lock':
    previous=dict(line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line)
    for key in ['PC_IMAGE','ADMIN_IMAGE','API_IMAGE']:assert previous[key]==expected[key],'Concurrent release changed '+key+'; preserve it and integrate before promotion'
   yield
 runtime.exclusive=guarded
 def scoped_checkpoint():
  global checkpoint
  checkpoint=root/'backups/local-model-editorial-20261209/unattended-859'/('release-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ'));checkpoint.mkdir(parents=True,mode=0o700)
  for name,file in [('images.env',root/'images.env'),('managed.conf',root/'nginx/managed.conf')]: (checkpoint/name).write_text(file.read_text())
  (checkpoint/'scope.json').write_text(json.dumps({'services':['pc'],'databaseRollback':False,'databaseSchemaMutation':False,'existingSitesPreserved':55,'newRegionalSites':60}))
 runtime.backup=scoped_checkpoint
 original_public_verify=runtime.verify_public
 def protected_verify(*args,**kwargs):
  result=original_public_verify(*args,**kwargs)
  container=subprocess.check_output([*runtime.COMPOSE,'ps','-q','pc'],text=True).strip()
  validate(container)
  return result
 runtime.verify_public=protected_verify
 runtime.promote({'pc':image})
 after=dict(line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line)
 assert previous['API_IMAGE']==after['API_IMAGE'],'API must not be changed by this release'
 digests={s:json.loads(subprocess.check_output(['docker','inspect',after[s.upper()+'_IMAGE']],text=True))[0]['RepoDigests'] for s in ['pc']}
 print('ACTION_JSON='+json.dumps({'action':action,'completedAt':datetime.now(timezone.utc).isoformat(),'before':previous,'after':after,'digests':digests,'checkpoint':str(checkpoint),'databaseRollback':False,'databaseSchemaMutation':False}),flush=True)
`;
const syntax=spawnSync('C:/ProgramData/miniconda3/python.exe',['-c','import ast,sys;ast.parse(sys.stdin.read())'],{input:remote,encoding:'utf8',windowsHide:true});if(syntax.status)throw Error('Invalid release program: '+syntax.stderr);
const child=spawn('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';
child.stdout.on('data',d=>{out+=d;process.stdout.write(d)});child.stderr.on('data',d=>{err+=d;process.stderr.write(d)});child.stdin.end(remote);
child.on('close',status=>{fs.writeFileSync(folder+action+'.log',out+err);const result=out.split('\n').find(s=>s.startsWith('ACTION_JSON='));if(result)fs.writeFileSync(folder+(action==='promote'?'production':action)+'.json',JSON.stringify(JSON.parse(result.slice(12)),null,2)+'\n');process.exitCode=status||0;});
