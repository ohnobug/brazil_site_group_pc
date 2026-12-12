"""Switch one verified new site to its basic reading view without rolling back managed data."""
import fcntl,json,os,subprocess,sys,tempfile
from pathlib import Path
root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-batch3-20261212'
if len(sys.argv) not in [2,3]:raise SystemExit('Usage: rollback-indonesia-batch3-20261212.py DOMAIN [basic|rich]')
domain=sys.argv[1];view=sys.argv[2] if len(sys.argv)==3 else 'basic';assert view in ['basic','rich']
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
plan=json.loads((batch/'deployment-plan.json').read_text());verified=json.loads((batch/'recovery.json').read_text())
assert verified['image']==plan['image'] and verified['sites']==30
p=next((p for p in plan['profiles'] if p['domain']==domain),None);assert p,'Domain is outside this batch'
service='indo3-'+p['key'];container='brazil-indo3-'+service+'-1'
current=json.loads(subprocess.check_output(['docker','inspect',container]))[0]
assert current['Config']['Image']==plan['image'],'A later release is live; preserve it and stop'
assert 'SITE_DOMAIN='+domain in current['Config']['Env']
env=root/'images.indonesia-batch3.env';before=env.read_text();rows=before.splitlines()
key='INDO3_'+p['key'].upper()+'_VIEW';image_key='INDO3_'+p['key'].upper()+'_IMAGE'
values=dict(line.split('=',1) for line in rows if line and not line.startswith('#'))
assert values.get(image_key)==plan['image'] and values.get(key) in ['rich','basic']
updated='\n'.join(key+'='+view if line.startswith(key+'=') else line for line in rows)+'\n'
def write(content):
 with tempfile.NamedTemporaryFile(dir=env.parent,delete=False) as file:
  file.write(content.encode());temp=Path(file.name)
 temp.chmod(0o600);temp.replace(env)
cmd=['docker','compose','--project-name','brazil-indo3','--env-file',str(env),'-f',str(root/'compose.indonesia-batch3.yaml'),'up','--no-deps','-d','--wait','--wait-timeout','150',service]
write(updated)
try:subprocess.run(cmd,check=True)
except Exception:
 if env.read_text()==updated:write(before);subprocess.run(cmd,check=True)
 raise
print(json.dumps({'domain':domain,'view':view,'image':plan['image'],'otherServicesChanged':False,'databaseAndMediaRetained':True}))
