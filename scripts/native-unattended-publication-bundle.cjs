// Keep a forty-article chunk's guarded native steps on one SSH connection.
const fs=require('fs'),zlib=require('zlib'),{spawnSync}=require('child_process'),{root,read,save}=require('./local-editorial-client.cjs');
const index=process.argv[2];if(!/^\d{2}$/.test(index||''))throw Error('Expected exact chunk identifier');
const folder=root+'/unattended-publication-20261213',plan=read(folder+'/chunks/'+index+'/patches.json'),code=fs.readFileSync('scripts/publish-regional-editorial.py','utf8');
if(plan.patches.length>40)throw Error('Chunk too large');
const remote=String.raw`import base64,gzip,json,os,subprocess,fcntl,sys
from pathlib import Path
os.umask(0o077)
folder=Path('/opt/brazil-site-group/backups/unattended-editorial-20261213')
assert (folder/'managed-before.json').exists(),'Native backup required'
lock=(folder/'publication.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
plan=json.loads(gzip.decompress(base64.b64decode('${zlib.gzipSync(Buffer.from(JSON.stringify(plan))).toString('base64')}')))
code=base64.b64decode('${Buffer.from(code).toString('base64')}').decode()
done={}
for action in ['check','prepare','publish','verify']:
 p=subprocess.run(['docker','exec','-i','brazil-site-group-production-api-1','.venv/bin/python','-u','-c',code],input=json.dumps({'action':action,'plan':plan},ensure_ascii=False),text=True,capture_output=True)
 records=[json.loads(line) for line in p.stdout.splitlines() if line.startswith('{')]
 (folder/('chunk-${index}-'+action+'.log')).write_text(p.stdout+p.stderr)
 if p.returncode:
  print(json.dumps({'completedActions':done,'failedAction':action,'error':p.stderr[-2500:]},ensure_ascii=False));raise SystemExit(p.returncode)
 done[action]=records
print(json.dumps({'completedActions':done,'chunk':'${index}'},ensure_ascii=False))
`;
process.env.EDITORIAL_SSH_PROXY='1';const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{input:remote,encoding:'utf8',windowsHide:true,timeout:900000,maxBuffer:12*1024*1024});fs.writeFileSync(folder+'/chunks/'+index+'/native-bundle.log',r.stdout+r.stderr);
let result;try{result=JSON.parse(r.stdout)}catch{throw Error('Invalid native chunk acknowledgement: '+r.stderr.slice(-500))}
for(const [action,records]of Object.entries(result.completedActions||{}))save(folder+'/chunks/'+index+'/native-'+action+'.json',records);
if(r.status!==0)throw Error('Native chunk '+index+' blocked at '+result.failedAction+': '+result.error);
if(!result.completedActions.verify?.some(x=>x.event==='verified'&&x.articles===plan.patches.length))throw Error('Missing exact native verification');console.log(JSON.stringify({chunk:index,articles:plan.patches.length,nativeVerified:true}));
