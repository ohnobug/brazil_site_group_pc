// Reclaim only old, unused PC artifacts verified retrievable from the registry.
// Never removes containers, volumes, source/media files or database backups.
const {spawn}=require('child_process'),{root,save}=require('./local-editorial-client.cjs');
const auditFile=process.argv.find(x=>x.startsWith('--audit='))?.slice(8)||root+'/batches/22/pc-cache-reclaim-index-audit.json';
if(require('fs').existsSync(auditFile))throw Error('Preserve the existing cache audit; choose a new task-specific --audit path');
const remote=String.raw`import json,subprocess,shutil,time,re
from datetime import datetime,timezone
prefix='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'
def inspect(kind,value):return json.loads(subprocess.check_output(['docker',kind,'inspect',value],text=True))[0]
def used_images():return set(inspect('container',x)['Image'] for x in subprocess.check_output(['docker','ps','-aq'],text=True).splitlines())
rows=[]
for ident in set(subprocess.check_output(['docker','image','ls','--no-trunc','-q',prefix+'*'],text=True).splitlines()):
 d=inspect('image',ident);tags=d.get('RepoTags') or []
 if tags and all(t.startswith(prefix) for t in tags):rows.append(d)
rows.sort(key=lambda d:d['Created'])
keep={d['Id'] for d in rows[-8:]}|used_images()
for d in rows:
 if any(t.endswith(('03d6c61fc8b8d795a434bafa3f1436673c63b142','ae832e79d332cabd33f5633271c672f997a4a22e','9587e94cce4117ff5aefb1c27a1adb46276a13e7','cca012b7909b43f0c776c32385fbde7a3fae77f7')) for t in d.get('RepoTags') or []):keep.add(d['Id'])
before=shutil.disk_usage('/')._asdict();removed=[];skipped=[]
for d in rows:
 if shutil.disk_usage('/').free>=8*1024**3 or len(removed)>=24:break
 if d['Id'] in keep or d['Created'][:10]>='2026-12-12' or d['Id'] in used_images():continue
 valid=True;proofs=[]
 for tag in d['RepoTags']:
  try:p=subprocess.run(['docker','buildx','imagetools','inspect',tag],capture_output=True,text=True,timeout=40)
  except subprocess.TimeoutExpired:valid=False;break
  if p.returncode:valid=False;break
  # manifest --verbose exposes child manifests but omits the OCI index digest.
  # The top-level Digest from imagetools must match this exact local RepoDigest.
  match=re.search(r'^Digest:\s+(sha256:[a-f0-9]{64})\s*$',p.stdout,re.M)
  known={x.split('@')[-1] for x in d.get('RepoDigests') or []}
  if not match or match.group(1) not in known:valid=False;break
  proofs.append({'tag':tag,'verifiedIndexDigest':match.group(1),'restoreImage':prefix[:-1]+'@'+match.group(1)})
 if not valid:skipped.append({'id':d['Id'],'reason':'Remote immutable artifact could not be verified'});continue
 if d['Id'] in used_images():continue
 results=[]
 for tag in d['RepoTags']:
  p=subprocess.run(['docker','image','rm',tag],capture_output=True,text=True)
  results.append({'tag':tag,'exitCode':p.returncode})
  if p.returncode:break
 entry={'id':d['Id'],'created':d['Created'],'registryProofs':proofs,'removals':results,'freeBytesAfter':shutil.disk_usage('/').free};removed.append(entry)
 print(json.dumps({'event':'old-pc-cache-reclaimed',**entry}),flush=True)
print('CACHE_AUDIT='+json.dumps({'completedAt':datetime.now(timezone.utc).isoformat(),'before':before,'after':shutil.disk_usage('/')._asdict(),'protectedImageIds':sorted(keep),'removed':removed,'skipped':skipped,'scope':'Unused PC image tags older than2026-12-12 with matching registry digests; current containers and latest8 PC artifacts protected','restore':'docker pull <one of the recorded exact immutable tags>','containersRemoved':0,'volumesRemoved':0,'articleOrMediaFilesDeleted':0,'databaseRollback':False}),flush=True)
`;
const child=spawn('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';child.stdout.on('data',x=>{out+=x;process.stdout.write(x)});child.stderr.on('data',x=>{err+=x;process.stderr.write(x)});child.stdin.end(remote);child.once('close',code=>{const line=out.split('\n').find(x=>x.startsWith('CACHE_AUDIT='));if(line)save(auditFile,JSON.parse(line.slice(12)));if(code)process.exitCode=code;});
