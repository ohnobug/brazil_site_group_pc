"""Usage: python release-slots-gallery.py REPORT_DIR stage|activate|verify|rollback|release [IP ...]."""
import json,sys,subprocess,base64,hashlib,gzip,concurrent.futures,getpass
from pathlib import Path
import paramiko
base=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
mode=sys.argv[2]
assert mode in ('stage','activate','verify','rollback','release')
version='slots-gallery-20261217'
hosts={'46.250.237.49':('/opt/brazil-site-group/nginx','brazil-site-group-nginx-1'),
       '216.128.173.106':('/opt/brazil-site-group/nginx','brazil-site-group-production-nginx-1'),
       '217.216.112.216':('/opt/br-id100/conf','br-id100-edge')}
header='--header' in sys.argv[3:]
targets=[arg for arg in sys.argv[3:] if arg!='--header'] or list(hosts)
assert all(h in hosts for h in targets)
commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=base,text=True).strip()
prior='8ebac81be9642d1b20adbe90774337c78ae1fb90'
cfg=base/'deploy/promotions-20261216'
markets=json.loads((cfg/'markets.json').read_bytes())
country=json.loads((cfg/'domains.json').read_bytes())
codes={'巴西':'BR','印度尼西亚':'ID','菲律宾':'PH','孟加拉国':'BD'}
files={p.name:p.read_bytes() for p in (base/'public'/version).glob('*.webp')}
assert len(files)==417
if header:
    version='header-links-20261217'
    prior='4537b1d067e01617d1596e927a2f8345f6e4acbf'
    files={}
for name in ('site.css','site.js'):
    files[name]=(base/'public'/(version if header else 'promotions-20261216')/name).read_bytes()
hashes={k:hashlib.sha256(v).hexdigest() for k,v in files.items()}
remote=(base/'scripts/slots-gallery-edge.py').read_text(encoding='utf8')
if mode in ('release','stage','activate'):
    if header:
        for sample in ['embunreel.com','araraemjogo.com','agilaslots.com','taraslotsbd.com']:
            checks=json.loads((out/'candidate'/(sample+'.json')).read_bytes())
            assert len(checks)==5 and all(all(test['visible']) and test['overflow']<=2 and len(test['links'])==2 for test in checks)
    else:assert len(json.loads((out/'qa.json').read_bytes()))==50
    assert not subprocess.check_output(['git','status','--porcelain'],cwd=base)
third='217.216.112.216'
if third in targets:
    secret=getpass.getpass('Deployment credential (hidden): ')
def execute(host,action):
    folder,edge=hosts[host]
    prior_file=out.parent/'behance-covers-20261217'/('activate-'+host+'.json') if header else out.parent/'festival-20261217'/('deploy-'+host+'.json')
    last=json.loads(prior_file.read_bytes())
    assert last['release']==prior
    previous={k:v for k,v in last['files'].items() if k.endswith('.inc')}
    domains={r['domain']:codes[country[r['domain']]] for r in json.loads((base/'reports/promotions-20261216'/(host+'.json')).read_bytes())['verified'] if r['ok']}
    assert len(previous)==8 and len(domains)==last['sites']
    # TelaMundo is served separately by the ad-free magazine release (004f8845).
    domains.pop('telamundo.com.br',None)
    payload=dict(host=host,folder=folder,edge=edge,commit=commit,action=action,hashes=hashes,version=version,header=header,
        prior=prior,previous=previous,domains=domains,markets=markets,packet={k:base64.b64encode(v).decode() for k,v in files.items()} if action=='stage' else {})
    program=gzip.compress(('globals().update('+repr(payload)+')\n'+remote).encode(),compresslevel=1)
    command='python3 -c "import gzip,sys;exec(gzip.decompress(sys.stdin.buffer.read()))"'
    print(action,host,'starting',flush=True)
    if host==third:
        with paramiko.SSHClient() as c:
            c.load_host_keys(str(out.parent/'regional-100-2026-12-15/known_hosts'))
            c.connect(host,username='root',password=secret,look_for_keys=False,allow_agent=False,timeout=25)
            _,stdout,stderr=c.exec_command(command,timeout=480)
            stdout.channel.sendall(program);stdout.channel.shutdown_write()
            result=stdout.read()
            if stdout.channel.recv_exit_status():raise RuntimeError(stderr.read().decode()[-700:])
    else:
        result=subprocess.run(['ssh.exe','-i',str(Path.home()/'.ssh/gitee'),'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@'+host,command],input=program,stdout=subprocess.PIPE,check=True,timeout=550).stdout
    data=json.loads(result)
    (out/(action+'-'+host+'.json')).write_bytes(result)
    print(host,action,data.get('imageId',''),data.get('passed',data.get('sites','')),data.get('failed',[])[:5],flush=True)
    assert not data.get('failed')
def parallel(action):
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(pool.map(lambda host:execute(host,action),targets))
if mode=='release':
    parallel('stage')
    for h in targets:
        execute(h,'activate')
        execute(h,'verify')
else:parallel(mode)
