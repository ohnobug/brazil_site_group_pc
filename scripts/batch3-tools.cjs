const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..'),folder=root+'/reports/indonesia-batch3-2026-12-12';
fs.mkdirSync(folder,{recursive:true});
const ssh=(ip,code,timeout=180000)=>{const r=spawnSync('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','ConnectTimeout=20','-o','StrictHostKeyChecking=yes','root@'+ip,'python3','-u','-'],{input:code.replaceAll("'brazil-site-group-api-1'","next(c['Name'].lstrip('/') for c in cs if (c['Config'].get('Labels') or {}).get('com.docker.compose.service')=='api')"),encoding:'utf8',windowsHide:true,timeout,maxBuffer:12000000});if(r.status!==0)throw Error(r.stderr||r.stdout||String(r.error));return r.stdout};
const save=(name,data)=>fs.writeFileSync(folder+'/'+name+'.json',JSON.stringify(data,null,2)+'\n');
if(process.argv[2]==='inventory'){
 for(const ip of ['46.250.237.49','216.128.173.106']){
  const code=`import json,subprocess,hashlib
from pathlib import Path
root=Path('/opt/brazil-site-group')
names=subprocess.check_output(['docker','ps','-q']).decode().split()
cs=json.loads(subprocess.check_output(['docker','inspect',*names]))
inner="import json,os;from sqlalchemy import create_engine,select,func;from app.storage import sites,articles,published,analytics_sites; e=create_engine(os.environ['DATABASE_URL']);c=e.connect();print(json.dumps({'sites':[{'id':r['id'],**{k:r['data'].get(k) for k in ['name','domain','referenceUrl','language','enabled']}} for r in c.execute(select(sites)).mappings()],'counts':{t.name:c.execute(select(func.count()).select_from(t)).scalar_one() for t in [sites,articles,published,analytics_sites]}}));c.close()"
out={'host':IP,'containers':[{'name':c['Name'].lstrip('/'),'id':c['Id'],'image':c['Config']['Image'],'imageId':c['Image'],'health':c['State'].get('Health',{}).get('Status'),'project':(c['Config'].get('Labels') or {}).get('com.docker.compose.project')} for c in cs],'native':json.loads(subprocess.check_output(['docker','exec','brazil-site-group-api-1','/app/.venv/bin/python','-c',inner])),'disk':subprocess.check_output(['df','-h',str(root)]).decode(),'memory':subprocess.check_output(['free','-m']).decode(),'gatewaySha256':hashlib.sha256((root/'nginx/managed.conf').read_bytes()).hexdigest()}
if IP=='46.250.237.49':
 d=root/'backups/indonesia-batch3-20261212';d.mkdir(parents=True,exist_ok=True)
 for f in ['images.env','compose.yaml','nginx/managed.conf']:
  dest=d/('before-'+Path(f).name)
  if not dest.exists():dest.write_bytes((root/f).read_bytes());dest.chmod(0o600)
 before=d/'checkpoint.json'
 if not before.exists():before.write_text(json.dumps(out,indent=2))
print(json.dumps(out))
`.replaceAll('IP',JSON.stringify(ip));
  const out=JSON.parse(ssh(ip,code));save(ip==='46.250.237.49'?'runtime-before':'production-before',out);console.log(JSON.stringify({host:ip,sites:out.native.sites.length,containers:out.containers.length,disk:out.disk,memory:out.memory}));
 }
}
module.exports={ssh,save,root,folder};
