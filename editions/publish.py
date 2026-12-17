"""Run from editions/. Dependencies on the operator machine: Python 3.10+, paramiko for the password host."""
import json,subprocess,os,sys,base64,gzip,hashlib,getpass
from pathlib import Path
action,host,report=sys.argv[1:4]
out=Path(report); inventory=json.loads(Path('inventory.json').read_text(encoding='utf8'))
plans=json.loads(Path('layouts.json').read_text(encoding='utf8'))
assert action in ('stage','verify','pilot','activate','rollback','verify-pilot')
assert host in {s['host'] for s in inventory.values()}
targets=sorted(d for d,v in inventory.items() if v['host']==host)
examples='pgpawana.com merantireel.com pgkesumba.com pglamuru.com embunreel.com'.split()
pilot=examples if host=='46.250.237.49' else targets[:3]
domains=pilot if 'pilot' in action else targets
old=json.loads((out.parent/'promotion-enter-20261217'/('deploy-'+host+'.json')).read_text(encoding='utf8'))
assert old['sites']==len(targets)
ed=Path('gateway.py').read_text(encoding='utf8')
js=Path('edition.js').read_text(encoding='utf8')
css=Path('dist/edition.css').read_bytes()
files={'edition.css':css}
for path in sorted(Path('art').glob('*')):
    if path.name.endswith('1686.png'):continue
    files[path.as_posix()]=path.read_bytes()
version='editions-20261217-'+hashlib.sha256(js.encode()+css+Path('layouts.json').read_bytes()+b''.join(files.values())).hexdigest()[:10]
for d in targets:
    files[d+'.js']=js.replace('EDITION_SPEC',json.dumps([d,plans[d],'/_country-promotion/'+version+'/'])).encode()
if action=='stage':
    for d in targets:
        checks=json.loads((out/'qa'/(d+'.json')).read_text(encoding='utf8'))
        assert len(checks)==3 and all(not v['errors'] and v.get('lost')==[] for v in checks),d
out.mkdir(parents=True,exist_ok=True)
inc={k:v for k,v in old['files'].items() if k.endswith('.inc')}
assert len(inc)==8
third=host=='217.216.112.216'
data=dict(action='verify' if action=='verify-pilot' else action,edge={'46.250.237.49':'brazil-site-group-nginx-1','216.128.173.106':'brazil-site-group-production-nginx-1','217.216.112.216':'br-id100-edge'}[host],
          folder='/opt/br-id100/conf' if third else '/opt/brazil-site-group/nginx',version=version,prior=old['release'],domains=domains,inc=inc,oldjs=old['files']['assets/slots-20261217/site.js'])
payload=('globals().update('+repr(data)+')\npacket='+repr({k:base64.b64encode(v).decode() for k,v in files.items()} if action=='stage' else {})+'\n'+ed).encode()
packed=gzip.compress(payload)
program="import gzip,sys;exec(gzip.decompress(sys.stdin.buffer.read()))"
if third:
    import paramiko
    c=paramiko.SSHClient();c.load_host_keys(str(out.parent/'regional-100-2026-12-15/known_hosts'));c.set_missing_host_key_policy(paramiko.RejectPolicy())
    password=os.environ.pop('EDITION_REMOTE_PASSWORD',None) or getpass.getpass('SSH password: ')
    c.connect(host,username='root',password=password,look_for_keys=False,allow_agent=False,timeout=20)
    del password
    try:
        _,stdout,stderr=c.exec_command('python3 -c "' +program+'"',timeout=250)
        stdout.channel.sendall(packed);stdout.channel.shutdown_write()
        result=stdout.read()
        if stdout.channel.recv_exit_status():raise RuntimeError(stderr.read().decode()[-750:])
    finally:c.close()
else:
    result=subprocess.run(['ssh.exe','-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@'+host,'python3 -c "'+program+'"'],input=packed,timeout=280,stdout=subprocess.PIPE,check=True).stdout
value=json.loads(result)
directory=out/version
directory.mkdir(exist_ok=True)
(directory/(action+'-'+host+'.json')).write_bytes(result)
print(host,action,version,len(targets),value.get('imageId','')[:22],value.get('passed',''),value.get('failed',[])[:8])
if value.get('failed'):sys.exit(1)
