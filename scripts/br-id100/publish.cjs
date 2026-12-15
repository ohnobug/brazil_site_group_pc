const fs=require('fs'),zlib=require('zlib'),crypto=require('crypto'),{spawn}=require('child_process'),o='E:/brazil_site_group/reports/regional-100-2026-12-15',action=process.argv[2],read=f=>JSON.parse(fs.readFileSync(o+'/'+f+'.json')),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
if(!['backup','check','prepare','publish','analytics','verify','verify-content'].includes(action))throw Error('action');
const packet={action,profiles:read('profiles'),seed:read('seed'),translationComplete:!read('missing').length&&!read('flagged').length,regionalAdaptationAuthorized:true,expectedPages:1834};
const digest=sha(JSON.stringify([packet.profiles,packet.seed]));
if(!['check','backup'].includes(action)){
 if(fs.readFileSync(o+'/frozen.sha','utf8')!==digest||read('native-backup')[0].existingSiteIdentity.some(s=>packet.seed.sites.some(x=>x.domain===s.domain||x.id===s.id)))throw Error('scope or version');
 if(action.startsWith('verify'))packet.nativeBaseline=read('native-backup')[0]
}
const enc=s=>Buffer.from(s).toString('base64'),program=`import sys,os,subprocess,fcntl,gzip,base64,json
from pathlib import Path
os.umask(0o077)
root=Path('/opt/brazil-site-group')
folder=root/'backups/br-id100-20261215'
folder.mkdir(exist_ok=True)
lock=(root/'.release.lock').open('a')
fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
packet=gzip.decompress(base64.b64decode('${enc(zlib.gzipSync(Buffer.from(JSON.stringify(packet))))}'))
code=base64.b64decode('${enc(fs.readFileSync(__dirname+'/native.py'))}').decode()
action=json.loads(packet)['action']
snap=folder/'before.json'
if action=='backup' and snap.exists(): print(snap.read_text());sys.exit(0)
if action not in ('backup','check'):assert snap.exists()
if action=='backup': (folder/'images-before.txt').write_bytes(subprocess.check_output(['docker','ps','--format','{{.Names}} {{.Image}}']))
proc=subprocess.Popen(['docker','exec','-i','brazil-site-group-api-1','/app/.venv/bin/python','-u','-c',code],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
proc.stdin.write(packet);proc.stdin.close()
for row in proc.stdout:
 if action=='backup':snap.write_bytes(row)
 sys.stdout.buffer.write(row);sys.stdout.flush()
sys.exit(proc.wait())
`;
const child=spawn('ssh.exe',['-o','ConnectTimeout=25','-o','ServerAliveInterval=20','-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@46.250.237.49','python3','-u','-'],{windowsHide:true});let raw='';child.stdout.on('data',d=>raw+=d.toString('latin1'));child.stderr.pipe(process.stderr);child.stdin.end(program);child.on('close',c=>{if(c!==0){process.exitCode=1;return}let results=Buffer.from(raw,'latin1').toString().trim().split('\n').filter(l=>l.startsWith('{')).map(JSON.parse);if(!results.length)throw Error('No record');fs.writeFileSync(o+'/native-'+action+'.json',JSON.stringify(results));if(action==='backup')fs.writeFileSync(o+'/frozen.sha',digest);let last=results.at(-1);console.log(action,last.totals,last.event,last.publishedArticles,last.uniqueAnalyticsBindings,last.existingTargets)})
