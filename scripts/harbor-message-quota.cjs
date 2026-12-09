const fs=require('fs'),{spawnSync}=require('child_process'),action=process.argv[2];if(!['inspect','raise'].includes(action))throw Error('Expected inspect/raise');
const code=String.raw`import base64,json,os,ssl,urllib.request
from pathlib import Path
root=Path('/opt/brazil-cicd');v=json.loads((root/'secrets/bootstrap.json').read_text())
ctx=ssl.create_default_context();ctx.load_verify_locations(cafile='/etc/docker/certs.d/46.250.237.49:8443/ca.crt')
headers={'Authorization':'Basic '+base64.b64encode(('admin:'+v['harbor_password']).encode()).decode()}
def call(path,body=None):
 req=urllib.request.Request('https://46.250.237.49:8443/api/v2.0'+path,data=json.dumps(body).encode() if body is not None else None,headers={**headers,**({'Content-Type':'application/json'} if body is not None else {})},method='PUT' if body is not None else 'GET')
 with urllib.request.urlopen(req,context=ctx,timeout=30) as r:
  text=r.read();return json.loads(text) if text else None
p=next(p for p in call('/projects?name=brazil-site-group') if p['name']=='brazil-site-group')
q=call('/quotas?reference=project&reference_id='+str(p['project_id']));assert len(q)==1
before=q[0];disk=os.statvfs(root);free=disk.f_bavail*disk.f_frsize
if ${JSON.stringify(action)}=='raise':
 assert before['hard']['storage'] in [10*1024**3,20*1024**3],'Unexpected existing quota; preserve manual configuration'
 assert free>30*1024**3,'Insufficient free disk space'
 checkpoint=root/'backups/site-messages-quota-20261209.json';checkpoint.parent.mkdir(exist_ok=True)
 if not checkpoint.exists():checkpoint.write_text(json.dumps({'projectId':p['project_id'],'id':before['id'],'hard':before['hard']}))
 call('/quotas/'+str(before['id']),{'hard':{**before['hard'],'storage':20*1024**3}})
after=call('/quotas/'+str(before['id']))
print(json.dumps({'project':'brazil-site-group','projectId':p['project_id'],'quotaId':before['id'],'before':before['hard'],'after':after['hard'],'used':after['used'],'freeDiskBytes':free,'imagesDeleted':False}))
`;
const r=spawnSync('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@46.250.237.49','python3','-'],{input:code,encoding:'utf8',windowsHide:true,timeout:60000});if(r.status!==0)throw Error(r.stderr||r.stdout);const result=JSON.parse(r.stdout);fs.writeFileSync('reports/site-messages-2026-12-09/harbor-quota-'+action+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
