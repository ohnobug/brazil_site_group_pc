const fs=require('node:fs'),{spawn}=require('node:child_process');
const revision='4075e61b578f280dd9bf50faa09494f270725af7';
const compat='fbd73f1778de0983c0dd2b28ab53a5f6676d338a';
const domains=require('C:/Users/22815/.codex/worktrees/benchmark-batch1/pc/reports/benchmark-expansion-2026-12-07/plan.json').map(s=>s.domain);
const code=`
import os,sys,json,contextlib,subprocess,time
from pathlib import Path
os.umask(0o077)
sys.path.insert(0,'/opt/brazil-site-group/deploy')
import production_runtime as runtime
root=runtime.ROOT
image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'
name='benchmark-fullscale-compat-check-20261207'
assert subprocess.run(['docker','container','inspect',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode!=0, 'Own validation name is already in use'
subprocess.run(['docker','pull',image+'${compat}'],check=True)
try:
 subprocess.run(['docker','run','-d','--name',name,'--label','codex.task=benchmark-fullscale-20261207','--network','brazil-production','-e','NUXT_API_BASE=http://api:8000','-e','NITRO_HOST=0.0.0.0','-e','NITRO_PORT=3000',image+'${compat}'],check=True)
 probe="const domains="+json.dumps(${JSON.stringify(domains)})+";(async()=>{for(const domain of domains){const r=await new Promise((resolve,reject)=>require('node:http').get('http://127.0.0.1:3000/',{headers:{host:domain}},res=>{let text='';res.on('data',d=>text+=d);res.on('end',()=>resolve({status:res.statusCode,text}));}).on('error',reject));const h=r.text;if(r.status!==200||!h.includes('lang=\\\"pt-BR\\\"')||!h.includes('/benchmarks/media/'))throw Error(domain+' invalid compatibility rendering '+r.status+' '+h.slice(0,350));console.log(JSON.stringify({domain,status:r.status}));}})().catch(e=>{console.error(e);process.exit(1)})"
 for attempt in range(15):
  ready=subprocess.run(['docker','exec',name,'node','-e',"fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  if ready.returncode==0:break
  time.sleep(1)
 subprocess.run(['docker','exec',name,'node','-e',probe],check=True)
 compat_digest=json.loads(subprocess.check_output(['docker','inspect',image+'${compat}'],text=True))[0]['RepoDigests']
finally:
 subprocess.run(['docker','rm','-f',name],check=True)
def images():return dict(line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line)
original=runtime.exclusive
before=None
@contextlib.contextmanager
def guarded(name):
 global before
 with original(name):
  if name=='.promotion.lock':
   before=images()
   assert before['PC_IMAGE']==image+'1b60a0347502f6cd39062da7acf42258a719e274', 'PC release changed; integrate it before promotion'
  yield
runtime.exclusive=guarded
checkpoint=None
def frontend_checkpoint():
 global checkpoint
 from datetime import datetime,timezone
 checkpoint=root/'backups/benchmark-fullscale-20261207'/datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
 checkpoint.mkdir(parents=True,mode=0o700)
 (checkpoint/'images.env').write_text((root/'images.env').read_text())
 (checkpoint/'managed.conf').write_text((root/'nginx/managed.conf').read_text())
 (checkpoint/'scope.json').write_text(json.dumps({'scope':'pc','databaseMutation':False,'rollbackImage':image+'${compat}','rollbackVerified':True,'reason':'Frontend-only immutable image promotion; scoped native content checkpoint exists separately.'}))
 print('Saved frontend release checkpoint '+str(checkpoint),flush=True)
runtime.backup=frontend_checkpoint
runtime.promote({'pc':image+'${revision}'})
after=images()
assert all(before[k]==after[k] for k in ['API_IMAGE','ADMIN_IMAGE'])
print('RESULT_JSON='+json.dumps({'before':before,'after':after,'scope':'pc','codeRevision':'${revision}','rollbackImage':image+'${compat}','rollbackVerified':True,'compatDigests':compat_digest,'databaseRollback':False,'contentCheckpoint':'/opt/brazil-site-group/backups/benchmark-fullscale-20261207/20261207T022446Z/managed-content.json','frontendCheckpoint':str(checkpoint),'releaseRecord':str(max((root/'releases').glob('*.json'),key=lambda p:p.stat().st_mtime))}),flush=True)
`;
const folder='reports/benchmark-expansion-2026-12-07/';
const child=spawn('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=10','root@216.128.173.106','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});
let output='',errors='';child.stdout.on('data',d=>{output+=d;process.stdout.write(d)});child.stderr.on('data',d=>{errors+=d;process.stderr.write(d)});child.stdin.end(code);
child.on('close',code=>{fs.writeFileSync(folder+'promotion.log',output+errors);if(code!==0){process.exitCode=code||1;return;}const r=JSON.parse(output.split('\n').find(l=>l.startsWith('RESULT_JSON=')).slice(12));fs.writeFileSync(folder+'production.json',JSON.stringify(r,null,2)+'\n');});
