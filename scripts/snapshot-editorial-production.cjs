const fs=require('fs'),{spawnSync}=require('child_process');
const script=String.raw`import json,pathlib,subprocess
p=pathlib.Path('/opt/brazil-site-group/images.env')
images=dict(line.split('=',1) for line in p.read_text().splitlines() if line.startswith(('PC_IMAGE=','ADMIN_IMAGE=','API_IMAGE=')))
containers={}
for name in ['pc','admin','api']:
 c=json.loads(subprocess.check_output(['docker','inspect','brazil-site-group-production-'+name+'-1'],text=True))[0]
 containers[name]={'image':c['Config']['Image'],'id':c['Image'],'status':c['State']['Status']}
print(json.dumps({'images':images,'containers':containers}))
`;
const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-'],{input:script,encoding:'utf8',windowsHide:true,timeout:45000});if(r.status!==0)throw Error(r.stderr||r.stdout);
const data={checkedAt:new Date().toISOString(),...JSON.parse(r.stdout)};
const out='reports/regional-editorial-2026-12-09';fs.writeFileSync(out+'/runtime-before.json',JSON.stringify(data,null,2)+'\n');fs.writeFileSync(out+'/promotion-expected.json',JSON.stringify(data.images,null,2)+'\n');console.log(JSON.stringify(data));
