// One scoped Harbor project-quota change; no image/tag deletion or paid allocation.
const fs=require('fs'),{spawnSync}=require('child_process'),{root,save}=require('./local-editorial-client.cjs');
const restore=process.argv.includes('--restore-20g');if(!restore&&!process.argv.includes('--apply'))throw Error('Expected --apply or guarded --restore-20g');process.env.EDITORIAL_SSH_PROXY='1';
const remote=String.raw`import base64,ipaddress,json,pathlib,shutil,subprocess,urllib.request
from datetime import datetime,timezone
root=pathlib.Path('/opt/brazil-cicd');secret=json.loads((root/'secrets/bootstrap.json').read_text());auth='Basic '+base64.b64encode(('admin:'+secret['harbor_password']).encode()).decode()
core=json.loads(subprocess.check_output(['docker','inspect','harbor-core'],text=True))[0];nets=list(core['NetworkSettings']['Networks'].values());assert len(nets)==1;ip=nets[0]['IPAddress'];assert ipaddress.ip_address(ip).is_private
client=urllib.request.build_opener(urllib.request.ProxyHandler({}));base='http://'+ip+':8080/api/v2.0'
def request(path,data=None):
 req=urllib.request.Request(base+path,data=json.dumps(data).encode() if data is not None else None,method='PUT' if data is not None else 'GET',headers={'Authorization':auth,'Content-Type':'application/json'})
 with client.open(req,timeout=30) as r:
  body=r.read();return json.loads(body) if body else None
project=request('/projects/brazil-site-group');assert project['project_id']==2 and project['name']=='brazil-site-group'
before=request('/quotas/2');assert before['ref']['id']==2 and before['ref']['name']=='brazil-site-group'
old=30*1024**3 if ${restore?'True':'False'} else 20*1024**3
new=20*1024**3 if ${restore?'True':'False'} else 30*1024**3
assert before['hard']['storage']==old,'Quota changed elsewhere; inspect before altering'
assert before['used']['storage']<=new,'Cannot restore a limit below current usage'
mounts=json.loads(subprocess.check_output(['docker','inspect','registry'],text=True))[0]['Mounts'];storage=next(m['Source'] for m in mounts if m['Destination']=='/storage');free=shutil.disk_usage(storage).free
assert new<=old or free>new-old+10*1024**3,'Insufficient physical reserve for requested allowance'
checkpoint=root/'checkpoints/editorial-batch61-quota-20261213.json'
if not ${restore?'True':'False'}:
 checkpoint.parent.mkdir(parents=True,exist_ok=True)
 with checkpoint.open('x') as out:out.write(json.dumps({'before':before,'diskFreeBytes':free,'project':'brazil-site-group','scope':'Project storage allowance only; no images/tags deleted, no new disk allocated'}))
hard=dict(before['hard']);hard['storage']=new;request('/quotas/2',{'hard':hard});after=request('/quotas/2');assert after['hard']==hard
print(json.dumps({'at':datetime.now(timezone.utc).isoformat(),'projectId':2,'projectName':'brazil-site-group','before':before,'after':after,'diskFreeBytes':free,'checkpoint':str(checkpoint),'otherProjectsChanged':False,'imagesDeleted':False,'paidStorageAllocated':False,'restoreCommand':'node scripts/repair-editorial-registry-quota.cjs --restore-20g','restoreGuard':'Only succeeds after current quota usage is at or below20GiB; never deletes images to force restoration.'}))
`;
const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@46.250.237.49','python3','-'],{input:remote,encoding:'utf8',windowsHide:true,timeout:60000});fs.writeFileSync(root+'/batches/61/registry-quota-change.log',r.stdout+r.stderr);if(r.status)throw Error(r.stderr);const record=JSON.parse(r.stdout);save(root+'/batches/61/registry-quota-change.json',record);save('reports/regional-editorial-2026-12-09/batch61-registry-quota-change.json',record);console.log(JSON.stringify(record));
