"""Remote entrypoint. Inputs arrive over the existing pinned SSH channel."""
import os,base64,gzip,json,re,html,subprocess,concurrent.futures,tempfile,fcntl,hashlib,time
from pathlib import Path
globals().update(json.loads(gzip.decompress(base64.b64decode(PACKET))))
root=Path(FOLDER)
promos=root/'promotions-20261216'
backup=root.parent/'backups'/version
release=promos/'assets'/version
sha=lambda b:hashlib.sha256(b).hexdigest()if b is not None else None
def unpack(obj):
    return {k:base64.b64decode(v)if v is not None else None for k,v in obj.items()}
def load(f):return f.read_bytes()if f.exists()else None
def write(f,data):
    f.parent.mkdir(parents=True,exist_ok=True)
    assert not f.is_symlink()
    if data is None:
        if f.exists():f.unlink()
        return
    with tempfile.NamedTemporaryFile(dir=f.parent,delete=False)as t:
        t.write(data)
        os.fchmod(t.fileno(),0o644)
    os.replace(t.name,f)
def run(*cmd):
    try:return subprocess.check_output(cmd,timeout=40,stderr=subprocess.STDOUT)
    except subprocess.CalledProcessError as e:raise RuntimeError(e.output[-380:])
def reload():
    run('docker','exec',EDGE,'nginx','-t')
    run('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(1.6)
def fetch(d,u='/'):
    return run('curl','--noproxy','*','--max-time','16','--resolve',d+':443:127.0.0.1','-ksSf','https://'+d+u)
def verify(d):
    lang,title,term,c,sel=homes[d]
    for i in range(2):
        try:
            h=fetch(d).decode()
            assert html.unescape(re.search(r'<title>(.*?)</title>',h)[1])==title,'title'
            assert h.count('data-local-edition=')==term and 'lang="'+lang+'"'in h,'locale'
            assert h.count('data-country-promotion=')==1 and 'data-country-promotion="'+c+'"'in h,'region'
            assert h.count('data-market-layout="'+c+'"')==int(mode!='rollback'),'layout'
            assert h.count(version+'/display.')==2*int(mode!='rollback'),'assets'
            if stage==4:
                assert h.count('data-selection-theme="1"')==int(sel and mode!='restore-theme'),'theme'
            if mode!='rollback'and sel:
                assert h.count('data-mk-selection=')==1,'selection'
                assert not re.search(r'\bPIX\b|R\$|\.com\.br|ব্রাজিল',re.search(r'<main\b.*?</main>',h,re.S)[0],re.I),'foreign content'
            return None
        except Exception as e:
            if i:return (d,str(e)[:105])
            time.sleep(.6)
assert re.fullmatch('market-20261218-[a-f0-9]{10}',version)
assert 'telamundo.com.br'not in homes
before,after,initial=map(unpack,[before,after,initial])
assert set(before)==set(after)==set(initial)
assert all(re.fullmatch(r'01-editions-20261217-62a8ba71eb\.conf|05-home-selection-20261218\.conf|promotions-20261216/(?:ID|BD|PH)\.inc',k)for k in before)
with (promos/'keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    c=json.loads(run('docker','inspect',EDGE))[0]
    assert c['Image']==pin['imageId']and c['Id']==pin['container']
    for n in ('00-slot-search-20261216.conf','03-local-edition-20261218.conf','04-local-search-20261218.conf'):
        assert sha(load(root/n))==pin['sha'][n],n
    live={n:load(root/n)for n in before}
    assert live==before or live==after,'Later gateway edits found. Nothing overwritten.'
    if mode=='verify':assert live==after
    assert all(sha(v)==pin['sha'].get(n)for n,v in initial.items())
    backup.mkdir(mode=0o700,exist_ok=True)
    for n,v in initial.items():
        if v is None:continue
        path=backup/n
        if not path.exists():
            assert stage==1 and mode=='apply' and live==before
            write(path,v)
        assert load(path)==v
    for name,b in unpack(media).items():
        assert Path(name).name==name and sha(b)==hashes[name]
        f=release/name
        if f.exists():assert load(f)==b
        else:write(f,b)
    if mode!='rollback':
        assert all(sha(load(release/n))==v for n,v in hashes.items())
        for n in ['display.css','display.js']:
            assert sha(fetch(next(iter(homes)),'/_country-promotion/'+version+'/'+n))==hashes[n]
    run('docker','exec',EDGE,'nginx','-t')
    changed=[]
    try:
        for n,v in after.items():
            if live[n]==v:continue
            assert load(root/n)==live[n],n
            write(root/n,v);changed.append(n)
        if changed:reload()
        with concurrent.futures.ThreadPoolExecutor(5)as pool:errors=[x for x in pool.map(verify,homes) if x]
        if errors:raise RuntimeError((len(errors),errors[:9]))
        assert all(load(root/n)==v for n,v in after.items())
    except BaseException:
        for n in reversed(changed):
            assert load(root/n)==after[n]
            write(root/n,live[n])
        if changed:reload()
        raise
    report=dict(count=len(homes),version=version,stage=stage,mode=mode,revision=revision,errors=errors,backup=str(backup),pin=pin,after={k:sha(v)for k,v in after.items()},assets=hashes)
    write(backup/(mode+'-'+str(stage)+'.json'),json.dumps(report).encode())
    print(json.dumps(report))
