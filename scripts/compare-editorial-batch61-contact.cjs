const fs=require('fs'),{spawnSync}=require('child_process'),{root,read,save}=require('./local-editorial-client.cjs');process.env.EDITORIAL_SSH_PROXY='1';
const revision=read(root+'/batches/61/build-pc.json').actions.filter(a=>a.lastBuiltRevision?.SHA1).at(-1).lastBuiltRevision.SHA1,image='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+revision;
const js=String.raw`const http=require('http'),crypto=require('crypto');(async()=>{for(const host of ['mapadosslots.com.br','sinagslots.com'])await new Promise((resolve,reject)=>{const q=http.get('http://127.0.0.1:3000/contact',{headers:{host,DNT:'1'}},r=>{let body='';r.on('data',d=>body+=d);r.on('end',()=>{console.log(JSON.stringify({host,status:r.statusCode,bodySha256:crypto.createHash('sha256').update(body).digest('hex'),messageField:body.includes('name="message"'),nonceField:body.includes('name="nonce"'),tracker:body.includes('data-website-id='),title:body.match(/<title>(.*?)<\/title>/)?.[1],errorSnippet:r.statusCode===200?null:body.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,350)}));resolve()})});q.setTimeout(30000,()=>q.destroy(Error('Contact timeout')));q.on('error',reject)})})().catch(e=>{console.error(e);process.exitCode=1});`;
const py=String.raw`import json,subprocess,sys,time
sys.path.insert(0,'/opt/brazil-site-group/deploy')
import production_runtime as runtime
current=subprocess.check_output([*runtime.COMPOSE,'ps','-q','pc'],text=True).strip()
name='local-editorial-contact-compare61'
assert subprocess.run(['docker','container','inspect',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode!=0
subprocess.run(['docker','run','-d','--name',name,'--label','codex.task=sixty-distinct-design-20261209','--network','brazil-production','-e','NUXT_API_BASE=http://api:8000','-e','HOST=0.0.0.0','-e','PORT=3000',${JSON.stringify(image)}],check=True,stdout=subprocess.DEVNULL)
try:
 for i in range(30):
  if subprocess.run(['docker','exec',name,'node','-e',"fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:break
  time.sleep(1)
 for label,c in [('current',current),('candidate',name)]:
  p=subprocess.run(['docker','exec',c,'node','-e',${JSON.stringify(js)}],capture_output=True,text=True)
  if p.returncode:print(p.stderr,file=sys.stderr);raise RuntimeError('Contact diagnostics failed')
  for line in p.stdout.splitlines():print(json.dumps({'version':label,**json.loads(line)}))
finally:subprocess.run(['docker','rm','-f',name],check=True,stdout=subprocess.DEVNULL)
`;
const syntax=spawnSync('C:/ProgramData/miniconda3/python.exe',['-c','import ast,sys;ast.parse(sys.stdin.read())'],{input:py,encoding:'utf8',windowsHide:true});if(syntax.status)throw Error(syntax.stderr);
const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{input:py,encoding:'utf8',windowsHide:true,timeout:120000});fs.writeFileSync(root+'/batches/61/contact-comparison.log',r.stdout+r.stderr);if(r.status)throw Error(r.stderr||r.error);const rows=r.stdout.trim().split('\n').map(JSON.parse);save(root+'/batches/61/contact-comparison.json',{checkedAt:new Date().toISOString(),rows,productionMutations:false});console.log(JSON.stringify(rows));
