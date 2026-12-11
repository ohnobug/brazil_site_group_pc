"""Restore one frontend to its recorded pre-grid release; do not touch managed data."""
import fcntl,json,os,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone
os.umask(0o077);root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-grid-polish-20261211';before=json.loads((batch/'before.json').read_text())
assert len(sys.argv)==2 and sys.argv[1] in before['sites'],'Specify one domain from the grid release'
domain=sys.argv[1];site=before['sites'][domain];key=domain[:-4];variable='INDO2_'+key.upper()+'_IMAGE'
source='46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:dfd7a1bb6fee22290b66540facc2824551184266';target=site['image']
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
def run(args):return subprocess.run(args,check=True,capture_output=True,text=True).stdout
container=json.loads(run(['docker','inspect',site['container']]))[0]
assert container['Config']['Image']==source and container['Config']['Labels']['site-group.domain']==domain,'A later site release exists; preserve it'
assert json.loads(run(['docker','image','inspect',target]))[0]['RepoDigests']
dest=root/'images.indonesia-batch2.env';current=dest.read_text();values=dict(line.split('=',1) for line in current.splitlines() if line);assert values[variable]==source
updated='\n'.join(variable+'='+target if line.startswith(variable+'=') else line for line in current.splitlines())+'\n'
after=dict(line.split('=',1) for line in updated.splitlines() if line);assert all(after[k]==v for k,v in values.items() if k!=variable)
(batch/('before-rollback-'+key+'-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.env')).write_text(current)
compose=['docker','compose','--project-name','brazil-indo2','--env-file',str(dest),'-f',str(root/'compose.indonesia-batch2.yaml')]
dest.write_text(updated)
try:run(compose+['up','--no-deps','-d','--wait','--wait-timeout','150','indo2-'+key])
except Exception:
 dest.write_text(current);run(compose+['up','--no-deps','-d','indo2-'+key]);raise
print(json.dumps({'domain':domain,'recoveredImage':target,'otherSitesPreserved':True,'articlesImagesAndDatabaseRetained':True}))
