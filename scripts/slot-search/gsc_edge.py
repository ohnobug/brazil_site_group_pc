"""Pinned server-side deployment and byte-checked rollback for Google verification."""
from pathlib import Path
import subprocess,json,base64,gzip,hashlib,tempfile,os,re,fcntl,time,concurrent.futures
globals().update(json.loads(gzip.decompress(base64.b64decode(PACK))))
root=Path(FOLDER)
backup=root.parent/'backups'/'search-console-20261219'
sha=lambda b:hashlib.sha256(b).hexdigest()
assert re.fullmatch(r'google[a-f0-9]{12,48}\.html',name)
assert data.rstrip('\r\n')=='google-site-verification: '+name and data.count('\n')<2
assert 'telamundo.com.br'not in selected and set(target+prior)<=set(selected)
assert all(re.fullmatch('[a-z0-9.-]+',d)for d in selected)
def run(*cmd):
    r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=45)
    if r.returncode:raise RuntimeError(cmd[0]+' failed with status '+str(r.returncode))
    return r.stdout
def write(f,b):
    assert not f.is_symlink()
    with tempfile.NamedTemporaryFile(dir=root,delete=False)as t:
        os.fchmod(t.fileno(),f.stat().st_mode&0o777)
        t.write(b)
    os.replace(t.name,f)
def reload():
    run('docker','exec',EDGE,'nginx','-t')
    run('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(2)
def config(original,domains):
    found=set()
    result={}
    for n,b in original.items():
        parts=re.split(r'(?m)(?=^server\s*\{)',b.decode())
        for j,s in enumerate(parts):
            m=re.search(r'\bserver_name\s+([^;]+);',s)
            if not m or not re.search(r'listen 443\b',s) or '# country-promotion-server'not in s:continue
            d=m[1].split()[0]
            if d not in domains:continue
            assert d not in found and name not in s
            found.add(d)
            v=data.replace('\r','\\r').replace('\n','\\n')
            loc=('    location = /'+name+' {\n'
                 '        if ($host != '+d+') { return 404; }\n'
                 '        default_type text/html;\n'
                 '        add_header Cache-Control "no-store";\n'
                 '        return 200 "'+v+'";\n    }\n')
            pos=s.index('\n',s.index('# country-promotion-server'))+1
            parts[j]=s[:pos]+loc+s[pos:]
        result[n]=''.join(parts).encode()
    assert found==set(domains),len(found)
    return result
def get(d,u):
    return run('curl','--max-time','16','--noproxy','*','-ksS','--resolve',d+':443:127.0.0.1','-w','\n%{http_code}','https://'+d+u)
def validate(check):
    def one(d):
        r=get(d,'/'+name)
        if d in check:return None if r==data.encode()+b'\n200'else d
        return None if r.endswith((b'\n404',b'\n410')) else d
    with concurrent.futures.ThreadPoolExecutor(5)as pool:
        bad=list(filter(None,pool.map(one,set(target+prior))))
    assert not bad,(len(bad),bad[:5])
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    c=json.loads(run('docker','inspect',EDGE))[0]
    assert c['Id']==pin['id'] and c['Image']==pin['imageId']
    paths=set(pin['sha'])&{'managed.conf','regional140.conf','sites.conf','slots200.conf'}
    live={n:(root/n).read_bytes() for n in paths}
    backup.mkdir(mode=0o700,parents=True,exist_ok=True)
    original={}
    for n,b in live.items():
        f=backup/n
        if not f.exists():
            assert sha(b)==pin['sha'][n],n
            if action=='apply':
                with f.open('xb')as o:
                    os.fchmod(o.fileno(),0o600)
                    o.write(b)
        original[n]=f.read_bytes()if f.exists()else b
        assert sha(original[n])==pin['sha'][n],n
    expected=config(original,prior)
    after=config(original,target)
    assert live==expected or live==after,'New edits on gateway, refusing to overwrite'
    if action=='verify':assert live==after
    if action=='check':assert live==expected
    verify=prior if action=='check' else target
    sample=sorted(set((target or prior)[:4]+(target or prior)[-2:]))
    home={(d,u):sha(get(d,u))for d in sample for u in ['/','/sitemap.xml']}
    written=[]
    try:
        if live!=after and action in ('apply','rollback'):
            if action=='apply':validate(prior)
            for n in sorted(paths):
                if after[n]==live[n]:continue
                assert (root/n).read_bytes()==live[n]
                write(root/n,after[n])
                written.append(n)
            reload()
        validate(verify)
        assert all(sha(get(d,u))==h for (d,u),h in home.items())
    except BaseException:
        for n in reversed(written):
            assert (root/n).read_bytes()==after[n]
            write(root/n,live[n])
        if written:reload()
        raise
    print(json.dumps(dict(count=len(verify),before={n:sha(b)for n,b in live.items()},after={n:sha((root/n).read_bytes())for n in paths},backup=str(backup),sample=sample)))
