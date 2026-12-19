"""Apply or revert this release on one edge under its existing publishing lock."""
import os,base64,gzip,json,re,html,subprocess,concurrent.futures,tempfile,fcntl,hashlib,time
from pathlib import Path
globals().update(json.loads(gzip.decompress(base64.b64decode(PACKET))))
root=Path(FOLDER)
backup=root.parent/'backups'/version
sha=lambda b:hashlib.sha256(b).hexdigest() if b is not None else None
def load(f):return f.read_bytes() if f.exists() else None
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
    try:return subprocess.check_output(args,stderr=subprocess.STDOUT,timeout=45)
    except subprocess.CalledProcessError as e:raise RuntimeError(e.output[-380:])
def reload():
    run('docker','exec',EDGE,'nginx','-t')
    run('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(2)
def verify(u):
    d=u.split('/')[0]
    for attempt in range(2):
        try:
            b=run('curl','--noproxy','*','-ksSf','--max-time','16','--resolve',d+':443:127.0.0.1','https://'+u)
            s=b.decode()
            p=pages[u]
            if not p['changed']:
                assert sha(b)==p['raw'],'content drift'
            else:
                assert html.unescape(re.search(r'<title>(.*?)</title>',s)[1])==p['title'],'title'
                assert 'lang="'+p['lang']+'"'in s and 'href="https://'+u+'"'in s,'locale/canonical'
                assert 'data-country-promotion="'+p['region']+'"'in s,'market'
                assert s.count('data-country-note="19"')+s.count('data-reading-note="19"')==1,'note'
                assert p['head'] in s.encode() and p['body'] in s.encode(),'fragment'
            return None
        except Exception as e:
            if attempt:return u+' '+str(e)[:110]
            time.sleep(1)
def verify_all():
    for p in pages.values():
        if not p['changed']:continue
        for k in ('head','body'):p[k]=p[k].encode()
    with concurrent.futures.ThreadPoolExecutor(5)as pool:errors=[e for e in pool.map(verify,pages) if e]
    assert not errors,(len(errors),errors[:4])
assert version=='country-discovery-20261219'
assert all(re.fullmatch(r'[a-z0-9.-]+/[a-z0-9/-]*',u) and not u.startswith('telamundo.com.br/') for u in pages)
assert set(before)==set(after)
assert all(re.fullmatch(r'06-country-discovery-20261219\.conf|promotions-20261216/(?:ID|BD|PH|BR)\.inc',n)for n in before)
target={k:base64.b64decode(b)if b else None for k,b in after.items()}
desired={k:sha(b)for k,b in target.items()}
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    c=json.loads(run('docker','inspect',EDGE))[0]
    assert c['Image']==pin['edge']['imageId']and c['Id']==pin['edge']['id']
    for n,digest in pin['sha'].items():
        if n not in before and n.endswith(('.conf','.inc')):
            assert sha(load(root/n))==digest,n
    live={k:load(root/k)for k in before}
    actual={k:sha(v)for k,v in live.items()}
    assert actual==before or actual==desired,'Gateway changed, no files overwritten'
    if mode=='check':
        assert actual==before
        verify_all()
    elif mode=='verify':
        assert actual==desired
        verify_all()
    else:
        assert mode in ('apply','rollback')
        backup.mkdir(mode=0o700,exist_ok=True)
        for n in before:
            if n not in pin['sha']:continue
            if not (backup/n).exists():
                assert mode=='apply' and stage==1 and actual==before
                write(backup/n,live[n])
            assert sha(load(backup/n))==pin['sha'][n]
        written=[]
        try:
            for n,b in target.items():
                assert load(root/n)==live[n]
                if b!=live[n]:
                    write(root/n,b)
                    written.append(n)
            if written:reload()
            verify_all()
            assert all(load(root/n)==b for n,b in target.items())
        except BaseException:
            for n in reversed(written):
                assert load(root/n)==target[n]
                write(root/n,live[n])
            if written:reload()
            raise
print(json.dumps(dict(verified=len(pages),prior=actual,live=actual if mode=='check' else desired,edge=c['Id'],revision=revision,backup=str(backup))))
