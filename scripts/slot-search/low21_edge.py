"""Transactional, digest-pinned one-host deploy. Executed by low21_ship.py inside existing SSH helper."""
import os,base64,gzip,json,re,subprocess,concurrent.futures,tempfile,fcntl,hashlib,time
from urllib.parse import urlsplit
from pathlib import Path
globals().update(json.loads(gzip.decompress(base64.b64decode(PACKET))))
root=Path(FOLDER)
backup=root.parent/'backups'/version
sha=lambda b:hashlib.sha256(b).hexdigest()if b is not None else None
def load(f):return f.read_bytes()if f.exists()else None
def write(f,v):
    assert not f.is_symlink()
    if v is None:
        if f.exists():f.unlink()
        return
    f.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=f.parent,delete=False)as t:
        t.write(v)
        os.fchmod(t.fileno(),0o644)
    os.replace(t.name,f)
def run(*args):
    try:return subprocess.check_output(args,stderr=subprocess.STDOUT,timeout=50)
    except subprocess.CalledProcessError as e:raise RuntimeError(e.output[-400:])
def reload():
    run('docker','exec',EDGE,'nginx','-t')
    run('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(2)
def fetch(u):
    d=u.split('/')[0]
    b=run('curl','--noproxy','*','-ksS','--max-time','16','--resolve',d+':443:127.0.0.1','-w','\n%{http_code} %{redirect_url}','https://'+u)
    b,status=b.rsplit(b'\n',1)
    return b,int(status[:3]),status[4:].decode()
def verify_all(selected,files):
    def one(u):
        d=u.split('/')[0]
        for attempt in (0,1):
            try:
                b,status,target=fetch(u)
                if u in pages:
                    expected=pages[u][1] if d in selected else [pages[u][0]]
                    if d not in selected and '/articles/'in u:
                        b=re.sub(rb'(<img src=")/(?:editorial|indonesia)/[^"]+"',rb'\1/images/editorial-fallback.svg"',b)
                    assert status==200 and sha(b)in expected,(status,sha(b)[:8],expected[0][:8])
                elif u in alias:
                    if d in selected:
                        assert status==301 and target=='https://'+d+alias[u],(status,target[:90])
                    else:assert status==404,status
                else:
                    if d in selected:
                        assert status==200 and sha(b)==files['promotions-20261216/assets/'+version+'/'+d+'.ico'],(status,len(b))
                    else:assert status==404,status
                return
            except Exception as exc:
                if attempt:return u+' '+str(exc)[:130]
                time.sleep(.25)
    with concurrent.futures.ThreadPoolExecutor(5)as pool:
        errors=[e for e in pool.map(one,[*pages,*alias,*[d+'/favicon.ico' for d in pin['pages']]])if e]
    assert not errors,(len(errors),errors[:7])
assert version=='low-uv-repair-20261221'
assert all(re.fullmatch(r'[a-z0-9.-]+/[a-zA-Z0-9/-]*',u) and u.split('/')[0]in pin['pages'] and not u.split('/')[0].endswith('.id')and not u.startswith('telamundo.com.br/')for u in [*pages,*alias])
assert set(before)==set(after) and set(delta)<=set(before)
assert all(re.fullmatch(r'09-low-uv-repair-20261221\.conf|promotions-20261216/(?:(?:ID|BD|BR|PH)\.inc|assets/low-uv-repair-20261221/[a-z0-9.-]+\.(?:ico|webp|png|jpg|jpeg))',n)for n in before)
target={n:base64.b64decode(v)if v else None for n,v in delta.items()}
for n,v in list(target.items()):
    if v and v.startswith(b'local:'):
        key=v.decode()[6:]
        assert re.fullmatch('[a-z0-9-]+[.](png|webp|jpg|jpeg)',key)and Path(n).name==key
        target[n]=(Path('/opt/brazil-site-group/editorial-match-20261217/assets')/key).read_bytes()
assert all(sha(v)==after[n] for n,v in target.items())
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    c=json.loads(run('docker','inspect',EDGE))[0]
    assert c['Image']==pin['edge']['imageId']and c['Id']==pin['edge']['id']
    running=set(run('docker','ps','-q','--no-trunc').decode().split())
    assert all(row[3]in running for row in pin['backends'].values()),'backend release changed'
    for n,digest in pin['sha'].items():
        if n not in before:assert sha(load(root/n))==digest,n
    live={k:load(root/k)for k in before}
    actual={k:sha(v)for k,v in live.items()}
    assert actual==before,'configuration drift: '+str([n for n in before if actual[n]!=before[n]][:4])
    if mode in ('check','verify'):
        verify_all(oldsites,before)
    else:
        assert mode in ('apply','rollback')
        backup.mkdir(mode=0o700,parents=True,exist_ok=True)
        for n in before:
            if n not in pin['sha']:continue
            if not (backup/n).exists():
                assert mode=='apply' and stage==1 and actual[n]==pin['sha'][n]
                write(backup/n,live[n])
            assert sha(load(backup/n))==pin['sha'][n]
            if mode=='rollback':assert after[n]==pin['sha'][n]
        written=[]
        try:
            for n,b in target.items():
                assert load(root/n)==live[n]
                write(root/n,b)
                written.append(n)
            if written:reload()
            verify_all(sites,after)
            assert all(sha(load(root/n))==digest for n,digest in after.items())
        except BaseException:
            for n in reversed(written):
                assert load(root/n)==target[n]
                write(root/n,live[n])
            if written:reload()
            assert all(sha(load(root/n))==digest for n,digest in before.items())
            raise
print(json.dumps(dict(verified=len(pages),prior=actual,live=actual if mode=='check' else after,edge=c['Id'],revision=revision,backup=str(backup),time=time.time())))
