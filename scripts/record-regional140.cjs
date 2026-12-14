const {folder,ssh,save}=require('./regional140-inventory.cjs');
const data=Object.values(require(folder+'/profiles.json'));
for(const host of process.argv.slice(2)){
 if(!['46.250.237.49','216.128.173.106'].includes(host))throw Error('wrong server');
 const script=`import json,hashlib,ssl,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone
root=Path('/opt/brazil-site-group')
d=root/'backups/regional140-20261214'
plan=json.loads((d/'deployment-plan.json').read_text())
gateway=json.loads((d/'gateway.json').read_text())
proof=json.loads((d/'dns-proof.json').read_text())
domains={p['domain'] for p in plan['profiles']}
assert set(gateway['readyDomains'])==domains==set(plan['enabledDomains'])
assert {item[0] for item in proof if item[1]}==domains|{'www.'+v for v in domains}
assert plan['revision']=='6413d6aa21ef46008115c18c53b25997019ce1fa'
assert hashlib.sha256((root/'nginx/regional140.conf').read_bytes()).hexdigest()==gateway['sha256']
assert (root/'nginx/managed.conf').read_bytes()==(d/'gateway-before.conf').read_bytes()
cs=json.loads(subprocess.check_output(['docker','inspect',*subprocess.check_output(['docker','ps','-q']).decode().split()]))
ng=next(c for c in cs if c['Name'][1:] in plan['existingContainers'] and c['Name'].endswith('-nginx-1'))
test=subprocess.run(['docker','exec',ng['Name'][1:],'nginx','-t'],capture_output=True,text=True)
assert test.returncode==0 and not any('conflicting server name' in line and any(n in line for n in domains) for line in test.stderr.splitlines())
certs=Path(next(m['Source'] for m in ng['Mounts'] if m['Destination']=='/etc/letsencrypt'))/'live'
containers={c['Name'][1:]:c for c in cs}
for key,before in plan['existingContainers'].items():
 assert containers[key]['Id']==before['id'] and containers[key]['Image']==before['imageId'],key
sites=[]
for p in plan['profiles']:
 domain=p['domain'];c=containers['brazil-r140-r140-'+p['key']+'-1']
 assert c['State']['Health']['Status']=='healthy' and c['Image']==plan['imageId'] and 'PUBLIC_INDEXING=1' in c['Config']['Env']
 assert c['HostConfig']['ReadonlyRootfs'] and c['Config']['User']=='1000:1000' and c['HostConfig']['CapDrop']==['ALL']
 assert c['HostConfig']['Memory']==67108864 and not c['HostConfig']['PortBindings']
 result=ssl._ssl._test_decode_cert(str(certs/domain/'fullchain.pem'))
 dns=[v for k,v in result['subjectAltName'] if k=='DNS']
 assert set(dns)=={domain,'www.'+domain}
 sites.append({'domain':domain,'id':c['Id'],'name':c['Name'][1:],'revision':plan['revision'],'expires':result['notAfter'],'dns':dns})
print(json.dumps({'host':plan['host'],'checked':datetime.now(timezone.utc).isoformat(),'existingContainers':len(plan['existingContainers']),'newContainers':len(sites),'oldGatewayUnchanged':True,'gateway':gateway['sha256'],'nginxTest':True,'domainsVerified':len(proof),'imageId':plan['imageId'],'image':plan['image'],'sites':sites,'memory':subprocess.check_output(['free','-m']).decode()}))
`;
 const inventory=JSON.parse(ssh(host,script,240000));
 if(inventory.newContainers!==data.filter(p=>p.host===host).length)throw Error('incomplete runtime');
 save('final-'+host,inventory);
 console.log(host,inventory.newContainers,inventory.domainsVerified,inventory.oldGatewayUnchanged,inventory.imageId);
}
