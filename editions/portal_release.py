import base64,subprocess,sys,json,hashlib
from pathlib import Path
out=Path(sys.argv[1])
mode=sys.argv[2]
assert mode in ('deploy','rollback')
version='editions-20261217-62a8ba71eb'
report=out/version
domains=[k for k,v in json.loads(Path('layouts.json').read_text()).items() if v[1]=='native']
assert len(domains)==12
for d in domains:
    checks=json.loads((out/'candidate'/(d+'.json')).read_text(encoding='utf8'))
    assert len(checks)==3 and not any(t['errors'] for t in checks)
assets={n:base64.b64encode(Path(n).read_bytes()).decode() for n in ['portals.js','portals.css']}
h=json.loads((report/'activate-216.128.173.106.json').read_text())['hashes']['map']
program='mode,version,domains,assets,h='+repr((mode,version,domains,assets,h))+'\n'+r'''
from pathlib import Path
import fcntl,base64,os,subprocess,hashlib,json
root=Path('/opt/brazil-site-group/nginx')
p=root/('01-'+version+'.conf')
edge='brazil-site-group-production-nginx-1'
backup=root.parent/'backups'/version
dir=root/'promotions-20261216/assets'/version
sha=lambda v:hashlib.sha256(v).hexdigest()
def write(target,data,mode=0o644):
    tmp=target.with_suffix(target.suffix+'.tmp');tmp.write_bytes(data);tmp.chmod(mode);os.replace(tmp,target)
def reload():
    for args in [['-t'],['-s','reload']]:
        subprocess.run(['docker','exec',edge,'nginx']+args,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
with (root/'promotions-20261216/keeper.lock').open('a') as f:
    fcntl.flock(f,fcntl.LOCK_EX)
    current=json.loads((backup/'current.json').read_text())
    assert json.loads((backup/'before.json').read_text())['imageId']==json.loads(subprocess.check_output(['docker','inspect',edge]))[0]['Image']
    old=p.read_bytes()
    assert current['hashes']['map']==sha(old)
    if mode=='deploy':
        assert sha(old)==h
        write(backup/'before-portals.map',old,0o600)
        for name,raw in assets.items():write(dir/name,base64.b64decode(raw))
        tags='<link rel="stylesheet" href="/_country-promotion/'+version+'/portals.css"><script defer src="/_country-promotion/'+version+'/portals.js"></script>'
        new=old.decode()
        for d in domains:
            key=version+'/'+d+'.js"></script>'
            assert new.count(key)==2
            new=new.replace(key,key+tags)
        new=new.encode()
    else:
        new=(backup/'before-portals.map').read_bytes()
        assert sha(new)==h
        assert sha(old)==json.loads((backup/'portals.json').read_text())['after']
    try:
        write(p,new);reload()
    except BaseException:
        write(p,old);reload();raise
    result=dict(action=mode,before=sha(old),after=sha(new),domains=domains)
    current['hashes']['map']=sha(new)
    write(backup/'current.json',json.dumps(current).encode(),0o600)
    write(backup/('portals.json' if mode=='deploy' else 'portals-rollback.json'),json.dumps(result).encode(),0o600)
    print(json.dumps(result))
'''
raw=subprocess.run(['ssh.exe','-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3 -'],input=program.encode(),capture_output=False,stdout=subprocess.PIPE,check=True).stdout
(report/('portals-'+mode+'.json')).write_bytes(raw)
print(mode,len(domains),json.loads(raw)['after'][:16])
