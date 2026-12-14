"""Check or restore one verified pre-index image. Never restore the gateway or database."""
import argparse,fcntl,json,os,subprocess,time
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('domain');parser.add_argument('--apply',action='store_true')
args=parser.parse_args();os.umask(0o077)
root=Path('/opt/brazil-site-group')
batch=root/'backups/regional140-20261214'
lock=(root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
plan=json.loads((batch/'deployment-plan.json').read_text())
old=json.loads((batch/'preindex-plan.json').read_text())
assert plan['revision']=='6413d6aa21ef46008115c18c53b25997019ce1fa'
assert old['revision']=='25a48920ec5571e46af8007fd67d46d9b2e96c2e'
p=next(p for p in plan['profiles'] if p['domain']==args.domain)
assert p in old['profiles'] and old['host']==plan['host']
def inspect(ref):return json.loads(subprocess.check_output(['docker','inspect',ref]))[0]
assert inspect(old['image'])['Id']==old['imageId']
name='brazil-r140-r140-'+p['key']+'-1'
service='r140-'+p['key'];c=inspect(name)
assert c['Image']==plan['imageId'] and c['Config']['Image']==plan['image']
assert c['Config']['Labels']['site-group.domain']==args.domain
ev=root/'images.regional140.env';cf=root/'compose.regional140.yaml'
env=ev.read_text();config=json.loads(cf.read_text())
var='R140_'+p['key'].upper()+'_IMAGE='
assert env.splitlines().count(var+plan['image'])==1
item=config['services'][service]
assert item['environment']['SITE_DOMAIN']==args.domain and item['image']=='${'+var[:-1]+'}'
assert item['environment']['PUBLIC_INDEXING']=='1' and item['read_only']
baseline=json.loads((batch/'preindex-compose.regional140.yaml').read_text())['services'][service]
item['environment']['PUBLIC_INDEXING']='0'
assert all(item[k]==v for k,v in baseline.items() if k!='healthcheck')
print(json.dumps({'domain':args.domain,'onlyService':service,'restoreImage':old['image'],'apply':args.apply}))
if not args.apply:raise SystemExit
def put(path,data):
 tmp=path.with_name(path.name+'.rollback-next')
 with tmp.open('x') as out:out.write(data)
 tmp.replace(path)
backup=batch/('before-restore-'+args.domain+'-'+str(time.time_ns()))
backup.mkdir()
for f in [cf,ev]:(backup/f.name).write_bytes(f.read_bytes())
put(ev,env.replace(var+plan['image'],var+old['image']))
put(cf,json.dumps(config,indent=2)+'\n')
subprocess.run(['docker','compose','--project-name','brazil-r140','--env-file',str(ev),'-f',str(cf),'up','--pull','never','--no-deps','-d','--wait','--wait-timeout','160',service],check=True)
restored=inspect(name)
assert restored['Image']==old['imageId'] and restored['State']['Health']['Status']=='healthy'
print(json.dumps({'domain':args.domain,'healthy':True,'indexing':False,'restored':old['revision']}))
