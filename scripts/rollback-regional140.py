"""Disable one new staging frontend while retaining all managed content and media."""
import fcntl,json,subprocess,sys
from pathlib import Path
root=Path('/opt/brazil-site-group');batch=root/'backups/regional140-20261214'
if len(sys.argv)!=2:raise SystemExit('Usage: rollback-regional140-20261214.py DOMAIN')
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
gate=(root/'.gateway.lock').open('a');fcntl.flock(gate,fcntl.LOCK_EX|fcntl.LOCK_NB)
plan=json.loads((batch/'deployment-plan.json').read_text());p=next((p for p in plan['profiles'] if p['domain']==sys.argv[1]),None);assert p,'Domain is outside this host batch'
name='brazil-r140-r140-'+p['key']+'-1';container=json.loads(subprocess.check_output(['docker','inspect',name]))[0];assert container['Config']['Image']==plan['image'] and container['Image']==plan['imageId'],'Later release is live; stop without overwriting'
target=root/'nginx/regional140.conf';before=target.read_text();start='# BEGIN regional140-site '+p['domain']+'\n';end='# END regional140-site '+p['domain']+'\n';assert before.count(start)==1 and before.count(end)==1
a=before.index(start);b=before.index(end,a)+len(end);block=before[a:b];assert block in (batch/'gateway-owned.conf').read_text() and 'r140-'+p['key']+':3000' in block;after=before[:a]+before[b:]
cs=json.loads(subprocess.check_output(['docker','inspect',*subprocess.check_output(['docker','ps','-q']).decode().split()]));nginx=next(c['Name'].lstrip('/') for c in cs if (c['Config'].get('Labels') or {}).get('com.docker.compose.service')=='nginx')
target.write_text(after)
try:subprocess.run(['docker','exec',nginx,'nginx','-t'],check=True)
except Exception:
 if target.read_text()==after:target.write_text(before)
 raise
subprocess.run(['docker','exec',nginx,'nginx','-s','reload'],check=True);subprocess.run(['docker','stop',name],check=True)
print(json.dumps({'domain':p['domain'],'frontendDisabled':True,'articlesDatabaseMediaAndOtherSitesRetained':True}))
