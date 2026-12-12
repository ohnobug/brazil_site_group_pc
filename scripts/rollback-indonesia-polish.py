"""Restore one site's previous verified frontend; retain all data and other releases."""
import fcntl,json,os,subprocess,sys,tempfile
from pathlib import Path
root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-batch3-polish-20261212';os.umask(0o077)
if len(sys.argv)!=2:raise SystemExit('Usage: rollback-indonesia-polish-20261212.py DOMAIN')
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
plan=json.loads((batch/'deployment-plan.json').read_text());p=next((p for p in plan['profiles'] if p['domain']==sys.argv[1]),None);assert p,'Domain outside this batch'
service='indo3-'+p['key'];container='brazil-indo3-'+service+'-1'
current=json.loads(subprocess.check_output(['docker','inspect',container]))[0];assert current['Config']['Image']==plan['image'],'A later or different release is live; stop'
previous=plan['inventoryBefore'][container];assert previous['image']==plan['oldImage'];artifact=json.loads(subprocess.check_output(['docker','image','inspect',plan['oldImage']]))[0];assert artifact['Id']==previous['imageId']
env=root/'images.indonesia-batch3.env';before=env.read_text();key='INDO3_'+p['key'].upper()+'_IMAGE';values=dict(line.split('=',1) for line in before.splitlines() if line and not line.startswith('#'));assert values[key]==plan['image']
updated='\n'.join(key+'='+plan['oldImage'] if line.startswith(key+'=') else line for line in before.splitlines())+'\n'
def write(text):
 with tempfile.NamedTemporaryFile(dir=env.parent,delete=False) as f:f.write(text.encode());temp=Path(f.name)
 temp.chmod(0o600);temp.replace(env)
cmd=['docker','compose','--project-name','brazil-indo3','--env-file',str(env),'-f',str(root/'compose.indonesia-batch3.yaml'),'up','--no-deps','-d','--wait','--wait-timeout','150',service]
write(updated)
try:subprocess.run(cmd,check=True)
except Exception:
 if env.read_text()==updated:write(before);subprocess.run(cmd,check=True)
 raise
print(json.dumps({'domain':p['domain'],'image':plan['oldImage'],'databaseAndMediaRetained':True,'otherServicesChanged':False}))
