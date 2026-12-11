"""Recover one selected frontend to its verified81eecc8 design; retain all shared data."""
import fcntl,json,os,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone
os.umask(0o077);root=Path('/opt/brazil-site-group')
domains='arenjackpot bayupg betangin betkenanga betkencana damarspin danaupg intanspin jatikasino jawapg kasinorasi kasturibet koinbanyu koinmeranti koinrasi merakreel mustikareel padireel pgcempaka pinangspin rasiwin reelcendana reelsagara reelsalak rotanspin slotkenari slotpurnama spinkemuning spinmatoa tanahspin'.split()
assert len(sys.argv)==2 and sys.argv[1] in [d+'.com' for d in domains],'Specify exactly one of the thirty authorized domains'
domain=sys.argv[1];key=domain[:-4];service='indo2-'+key;variable='INDO2_'+key.upper()+'_IMAGE'
source='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+('350a2db124eca8d609c790a1d3eea2f987c8f1ef' if key in ['intanspin','rasiwin','pinangspin'] else '592239622509ff0ed0561d77022d474ed93071b7')
target='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:81eecc8bdd8cc5094523f32aad205f5359114f25'
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
def run(args):return subprocess.run(args,check=True,capture_output=True,text=True).stdout
container=json.loads(run(['docker','inspect','brazil-indo2-'+service+'-1']))[0]
assert container['Config']['Image']==source and container['Config']['Labels']['site-group.domain']==domain,'Selected container changed; preserve later work'
assert json.loads(run(['docker','image','inspect',target]))[0]['RepoDigests']
env=root/'images.indonesia-batch2.env';current=env.read_text();values=dict(line.split('=',1) for line in current.splitlines() if line)
assert len(values)==30 and values[variable]==source,'Selected version changed; preserve later work'
updated='\n'.join(variable+'='+target if line.startswith(variable+'=') else line for line in current.splitlines())+'\n'
new_values=dict(line.split('=',1) for line in updated.splitlines() if line)
assert all(new_values[k]==v for k,v in values.items() if k!=variable)
backup=root/'backups/indonesia-batch2-20261211'/('before-rollback-'+key+'-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.env');backup.write_text(current)
compose=['docker','compose','--project-name','brazil-indo2','--env-file',str(env),'-f',str(root/'compose.indonesia-batch2.yaml')]
env.write_text(updated)
try:run(compose+['up','--no-deps','-d','--wait','--wait-timeout','150',service])
except Exception:
 env.write_text(current);run(compose+['up','--no-deps','-d',service]);raise
print(json.dumps({'domain':domain,'recoveredImage':target,'otherContainersPreserved':True,'databaseRetained':True,'articlesAndImagesRetained':True}))
