"""Atomic include changes, compare pinned predecessors and keep independent releases intact."""
import subprocess,hashlib,json,re,os,base64,gzip,tempfile,time,fcntl,concurrent.futures
from pathlib import Path
globals().update(json.loads(gzip.decompress(base64.b64decode(PACK))))
root=Path(FOLDER)
backup=root.parent/'backups'/'gsc-preserve-20261219'
mapname='07-google-verify-20261219.conf'
sha=lambda b:hashlib.sha256(b).hexdigest()if b is not None else None
load=lambda f:f.read_bytes()if f.exists()else None
assert re.fullmatch('google[a-f0-9]{12,48}[.]html',name) and text=='google-site-verification: '+name
assert all(re.fullmatch(r'promotions-20261216/(?:BD|PH|ID|BR)(?:-server)?\.inc',n)for n in inc)
assert all(re.fullmatch('[a-z0-9.-]+',s)and s!='telamundo.com.br'for s in sites)
def run(*cmd):
    r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=45)
    if r.returncode:raise RuntimeError(cmd[0]+' failed with status '+str(r.returncode))
    return r.stdout
def fetch(d,path):
    return run('curl','--max-time','14','--noproxy','*','-ksS','--resolve',d+':443:127.0.0.1','-w','\n%{http_code}','https://'+d+path)
def write(n,b):
    f=root/n
    assert not f.is_symlink()
    if b is None:
        assert n==mapname and load(f)==conf.encode()
        f.unlink()
        return
    with tempfile.NamedTemporaryFile(dir=f.parent,delete=False)as t:
        os.fchmod(t.fileno(),f.stat().st_mode&0o777 if f.exists()else 0o644)
        t.write(b)
    os.replace(t.name,f)
def reload():
    run('docker','exec',EDGE,'nginx','-t')
    run('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(2)
def test(d):
    r=fetch(d,'/'+name)
    return d,r==text.encode()+b'\n200'
def verify():
    with concurrent.futures.ThreadPoolExecutor(6)as ex:return dict(ex.map(test,sites))
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    c=json.loads(run('docker','inspect',EDGE))[0]
    assert c['Id']==pin['id']and c['Image']==pin['imageId']
    live={n:load(root/n) for n in [mapname]+inc}
    original={mapname:None}
    for n in inc:
        if sha(live[n])==pin['sha'][n]:original[n]=live[n]
        else:
            original[n]=load(backup/n)
            assert sha(original[n])==pin['sha'][n],n
    changed={mapname:conf.encode(),**{n:original[n]+extra.encode() for n in inc}}
    assert live==original or live==changed,'Subsequent changes found'
    if mode=='verify':assert live==changed
    if mode=='check':assert live==original
    if mode in ('apply','check'):
        assert sha(load(root/'managed.conf'))==pin['sha']['managed.conf']
    sample=sites[::max(1,len(sites)//6)]
    old={(d,u):sha(fetch(d,u))for d in sample for u in ('/','/sitemap.xml')}
    desired=original if mode=='rollback'else changed
    written=[]
    try:
        if mode in ('apply','rollback') and live!=desired:
            for n in inc:
                f=backup/n
                if not f.exists():
                    assert mode=='apply'
                    f.parent.mkdir(parents=True,exist_ok=True)
                    with f.open('xb')as t:
                        os.fchmod(t.fileno(),0o600)
                        t.write(original[n])
                assert f.read_bytes()==original[n]
            for n in ([mapname]+inc if mode=='apply'else inc+[mapname]):
                assert load(root/n)==live[n]
                write(n,desired[n])
                written.append(n)
            reload()
        results=verify()
        if mode in ('apply','verify'):assert all(results.values()),sum(results.values())
        assert all(sha(fetch(d,u))==old[d,u]for d,u in old)
        assert all(fetch(d,'/'+name+'.extra')!=text.encode()+b'\n200' for d in sample)
    except BaseException:
        for n in reversed(written):
            assert load(root/n)==desired[n]
            write(n,live[n])
        if written:reload()
        raise
    print(json.dumps(dict(verified=sum(results.values()),results=results,backup=str(backup),files={n:sha(load(root/n))for n in live})))
