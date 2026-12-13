const fs=require('fs'),zlib=require('zlib'),{spawnSync}=require('child_process');
const action=process.argv[2];if(!['backup','check','prepare','publish','verify'].includes(action))throw Error('Unsupported action');
const folder='E:/brazil_site_group/reports/local-model-editorial-2026-12-09/batches/63',plan=JSON.parse(fs.readFileSync(folder+'/patches.json','utf8')),packet={action,plan};
const originalCode=fs.readFileSync('scripts/publish-regional-editorial.py','utf8'),oldTaskIdentity="plan['batchId']+p['id']+p['afterBodySha256']";if(!originalCode.includes(oldTaskIdentity))throw Error('Native task identity implementation changed');
// Preserve this batch’s existing task IDs after proven native whitespace normalization.
const code=originalCode.replace(oldTaskIdentity,"plan['batchId']+p['id']+p.get('preparedTaskBodySha256',p['afterBodySha256'])");
const remote=String.raw`import base64,gzip,json,os,sys,subprocess,fcntl
from pathlib import Path
os.umask(0o077)
root=Path('/opt/brazil-site-group');folder=root/'backups/local-model-editorial-20261209/batch-63';folder.mkdir(parents=True,exist_ok=True)
lock=(folder/'editorial.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
packet=json.loads(gzip.decompress(base64.b64decode('${zlib.gzipSync(Buffer.from(JSON.stringify(packet))).toString('base64')}')))
code=base64.b64decode('${Buffer.from(code).toString('base64')}').decode()
cmd=['docker','exec','-i','brazil-site-group-production-api-1','.venv/bin/python','-u','-c',code]
checkpoint=folder/'managed-before.json'
if packet['action']=='backup' and checkpoint.exists():
 print(json.dumps({'event':'backup-preserved','path':str(checkpoint)}));raise SystemExit(0)
if packet['action'] not in ['backup','check']:assert checkpoint.exists(),'Native backup required'
p=subprocess.run(cmd,input=json.dumps(packet,ensure_ascii=False),text=True,capture_output=True)
if p.returncode:print(p.stdout);print(p.stderr,file=sys.stderr);raise SystemExit(p.returncode)
if packet['action']=='backup':
 data=json.loads(p.stdout);checkpoint.write_text(json.dumps(data,ensure_ascii=False));(folder/'images-before.env').write_text((root/'images.env').read_text());print(json.dumps({'event':'backed-up','path':str(checkpoint),'articles':len(data['tables']['articles']),'published':len(data['tables']['published'])}))
else:print(p.stdout)
`;
const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{input:remote,encoding:'utf8',windowsHide:true,timeout:300000,maxBuffer:4*1024*1024});fs.writeFileSync(folder+'/native-'+action+'.log',r.stdout+r.stderr);if(r.status!==0)throw Error(r.stderr||r.stdout);console.log(r.stdout.trim());fs.writeFileSync(folder+'/native-'+action+'.json',JSON.stringify(r.stdout.trim().split('\n').filter(l=>l.startsWith('{')).map(JSON.parse),null,2));
