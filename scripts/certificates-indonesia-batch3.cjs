const fs=require('node:fs'),{spawn}=require('node:child_process');
const root='C:/Users/22815/.codex/worktrees/indonesia-batch3-20261212/pc',folder=root+'/reports/indonesia-batch3-2026-12-12/';
const domains=require(root+'/scripts/indonesia-batch3-domains-20261212.json');
const code=String.raw`
import concurrent.futures,json,subprocess,urllib.request,uuid,ssl
from pathlib import Path
from datetime import datetime,timezone
domains=${JSON.stringify(domains)}
probe='indo3-www-'+uuid.uuid4().hex
token='target-46-'+uuid.uuid4().hex
file=Path('/var/lib/docker/volumes/brazil-site-group_acme-webroot/_data/.well-known/acme-challenge')/probe
file.write_text(token)
def check(domain):
 try:
  req=urllib.request.Request('http://www.'+domain+'/.well-known/acme-challenge/'+probe,headers={'DNT':'1','User-Agent':'SiteGroup-Origin-Check/1.0'})
  with urllib.request.urlopen(req,timeout=25) as r:
   exact=r.read().decode()==token
   return {'domain':domain,'status':r.status,'targetConfirmed':exact}
 except Exception as e:return {'domain':domain,'targetConfirmed':False,'error':str(e)}
try:
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:confirmed=list(pool.map(check,domains))
finally:file.unlink(missing_ok=True)
print('WWW_JSON='+json.dumps({'checkedAt':datetime.now(timezone.utc).isoformat(),'host':'46.250.237.49','results':confirmed}),flush=True)
results=[]
for d in domains:
 wanted={d}|({'www.'+d} if any(row['domain']==d and row['targetConfirmed'] for row in confirmed) else set())
 cert=Path('/opt/brazil-cicd/certs/live')/d/'fullchain.pem'
 ready=False
 if cert.exists():
  c=ssl._ssl._test_decode_cert(str(cert));ready=wanted<={v for k,v in c.get('subjectAltName',[]) if k=='DNS'}
 if not ready:
  cmd=['docker','run','--rm','-v','/opt/brazil-cicd/certs:/etc/letsencrypt','-v','brazil-site-group_acme-webroot:/var/www/certbot','certbot/certbot:v5.10.0','certonly','--webroot','-w','/var/www/certbot','--non-interactive','--keep-until-expiring','--cert-name',d]
  for name in sorted(wanted):cmd+=['-d',name]
  p=subprocess.run(cmd,capture_output=True,text=True)
  if p.returncode:print(p.stdout,p.stderr);raise RuntimeError('Certificate issuance failed: '+d)
 c=ssl._ssl._test_decode_cert(str(cert));sans={v for k,v in c.get('subjectAltName',[]) if k=='DNS'}
 assert wanted<=sans
 result={'domain':d,'sans':sorted(sans),'notAfter':c['notAfter'],'ready':True};results.append(result);print(json.dumps(result),flush=True)
print('RESULT_JSON='+json.dumps({'checkedAt':datetime.now(timezone.utc).isoformat(),'host':'46.250.237.49','passed':len(results),'results':results}),flush=True)
`;
const child=spawn('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@46.250.237.49','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';child.stdout.on('data',d=>{out+=d;process.stdout.write(d)});child.stderr.on('data',d=>{err+=d;process.stderr.write(d)});child.stdin.end(code);child.on('close',status=>{fs.writeFileSync(folder+'certificates.log',out+err);for(const [prefix,file] of [['WWW_JSON=','www-origin-confirmed.json'],['RESULT_JSON=','certificates.json']]){const line=out.split('\n').find(s=>s.startsWith(prefix));if(line)fs.writeFileSync(folder+file,JSON.stringify(JSON.parse(line.slice(prefix.length)),null,2)+'\n');}process.exitCode=status||0;});
