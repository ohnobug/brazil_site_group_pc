// Remove one exact unused task-owned local image cache, after proving registry recovery.
const fs=require('fs'),{spawnSync}=require('child_process'),{root,save}=require('./local-editorial-client.cjs');
const apply=process.argv.includes('--apply');process.env.EDITORIAL_SSH_PROXY='1';
const remote=String.raw`import json,pathlib,shutil,subprocess,sys
sys.path.insert(0,'/opt/brazil-site-group/deploy')
import production_runtime as runtime
target='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:13d9ef31498804cf6af667672303ae71bff02057'
expected='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:e3b9632df719090673be6f7aa14ae293f8937995'
def call(args):return subprocess.check_output(args,text=True)
with runtime.exclusive('.promotion.lock'):
 images=dict(l.split('=',1) for l in (runtime.ROOT/'images.env').read_text().splitlines() if l.startswith(('PC_IMAGE=','ADMIN_IMAGE=','API_IMAGE=')))
 assert images['PC_IMAGE']==expected,'Production baseline changed'
 assert target not in images.values(),'Target is a current release'
 info=json.loads(call(['docker','image','inspect',target]))[0]
 assert info['RepoTags']==[target],'Cache has shared tags'
 ids=call(['docker','ps','-aq']).split()
 containers=json.loads(call(['docker','inspect',*ids])) if ids else []
 assert not any(c['Image']==info['Id'] for c in containers),'A running or stopped container uses this image'
 manifest=json.loads(call(['docker','manifest','inspect','--insecure',target]))
 assert manifest.get('schemaVersion')==2 and (manifest.get('layers') or manifest.get('manifests')),'Remote recovery copy not proven'
 before=shutil.disk_usage(runtime.ROOT).free
 removed=False
 if ${apply?'True':'False'}:
  subprocess.run(['docker','image','rm',target],check=True,stdout=sys.stderr)
  removed=True
 after=dict(l.split('=',1) for l in (runtime.ROOT/'images.env').read_text().splitlines() if l.startswith(('PC_IMAGE=','ADMIN_IMAGE=','API_IMAGE=')))
 assert images==after,'Runtime image record changed'
 print(json.dumps({'target':target,'removedLocalCache':removed,'remoteManifestVerified':True,'allContainerImageIdsChecked':len(containers),'imageId':info['Id'],'beforeFreeBytes':before,'afterFreeBytes':shutil.disk_usage(runtime.ROOT).free,'runtimeImagesRetained':after,'volumesTouched':False,'dataRollback':False}))
`;
const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{input:remote,encoding:'utf8',windowsHide:true,timeout:120000});fs.writeFileSync(root+'/batches/62/cache-cleanup-old60.log',r.stdout+r.stderr);if(r.status)throw Error(r.stderr);const record=JSON.parse(r.stdout);save(root+'/batches/62/cache-cleanup-old60.json',record);save('reports/regional-editorial-2026-12-09/batch62-cache-cleanup-old60.json',record);console.log(JSON.stringify(record));
