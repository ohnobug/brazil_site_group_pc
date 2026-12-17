"""Remote release under the existing gateway lock. No database or CMS access."""
import base64,fcntl,hashlib,json,os,time,subprocess,re,concurrent.futures
from pathlib import Path
root=Path(folder);promo=root/'promotions-20261216'
backup=root.parent/'backups'/version
mapping=root/('01-'+old['home']+'.conf')
assets=promo/'assets'/version
edge=previous['edge']
def sha(data):return hashlib.sha256(data).hexdigest()
def write(target,b,perm=0o644):
    target.parent.mkdir(parents=True,exist_ok=True)
    tmp=target.with_name(target.name+'.cover-tmp')
    tmp.write_bytes(b);tmp.chmod(perm);os.replace(tmp,target)
def run(*args):
    return subprocess.run(args,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=35).stdout
def reload():
    run('docker','exec',edge,'nginx','-t')
    run('docker','exec',edge,'nginx','-s','reload')
    time.sleep(1)
def fetch(d,path='/'):
    return run('curl','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','15','-fsS','https://'+d+path)
def check(d):
    for attempt in range(2):
        try:
            page=fetch(d)
            if d in old['excluded']:return b'/revista.css' in page and b'_country-promotion' not in page
            if all(page.count(('/_country-promotion/'+version+'/'+part).encode())==1 for part in ['site.js','site.css']) and page.count(b'header-links-20261217/site.')==2 and b'data-country-promotion=' in page and b'sponsored nofollow' in page and (old['home']+'/'+d+'.js').encode() in page:return True
        except subprocess.SubprocessError:pass
        time.sleep(1)
    return False
def probe():
    for key in ('site.js','site.css','224-0.webp','384-416.webp','g-fortune-ox.webp'):
        assert sha(fetch(domains[0],'/_country-promotion/'+version+'/'+key))==hashes[key],key
def changed(raw):
    prior=(old['ads']+'/site.').encode()
    assert raw.count(prior)==2 and raw.count(b'header-links-20261217/site.')==2
    updated=raw.replace(prior,(version+'/site.').encode())
    # Preserve the fallback if JavaScript is unavailable. Avoid a large GIF download.
    updated,n=re.subn(rb'(/festival-20261217/[a-z]+-[a-z]+-wide)\.gif',rb'\1-a.webp',updated)
    assert n==1
    return updated
with (promo/'keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    state=json.loads(run('docker','inspect',edge))[0]
    live={k:(promo/k).read_bytes() for k in previous['includes']}
    current={k:sha(b) for k,b in live.items()}
    snapshot=dict(host=host,version=version,edge=edge,container=state['Id'],image=state['Config']['Image'],imageId=state['Image'],map=sha(mapping.read_bytes()),includes=current)
    assert snapshot['imageId']==previous['imageId'] and snapshot['container']==previous['container']
    assert snapshot['map']==previous['map'],'Homepage map changed'
    if mode=='stage':
        assert current==previous['includes'],'Newer promotion is active. Not changing it.'
        backup.mkdir(mode=0o700,exist_ok=True)
        record=backup/'previous.json'
        if record.exists():assert json.loads(record.read_bytes())==snapshot
        else:write(record,json.dumps(snapshot).encode(),0o600)
        for k,data in live.items():
            changed(data)
            write(backup/k,data,0o600)
        for k,data in files.items():
            assert Path(k).name==k
            content=base64.b64decode(data)
            assert sha(content)==hashes[k]
            if (assets/k).exists():assert sha((assets/k).read_bytes())==hashes[k]
            else:write(assets/k,content)
        assert len(files)==len(hashes)
        probe()
        print(json.dumps(snapshot))
    else:
        saved=json.loads((backup/'previous.json').read_bytes())
        assert all(saved[k]==snapshot[k]for k in snapshot if k!='includes')
        oldfiles={k:(backup/k).read_bytes()for k in live}
        assert {k:sha(b)for k,b in oldfiles.items()}==previous['includes']
        updates={k:changed(b)for k,b in oldfiles.items()}
        if mode=='verify':
            assert live==updates
            probe()
            with concurrent.futures.ThreadPoolExecutor(6) as pool:results=dict(zip(domains,pool.map(check,domains)))
            if host=='216.128.173.106':assert check('telamundo.com.br')
            snapshot.update(passed=sum(results.values()),failed=[d for d,v in results.items()if not v])
        else:
            assert mode in ('activate','rollback')
            assert live==(oldfiles if mode=='activate' else updates),'Refusing to overwrite a later release'
            if mode=='activate':
                assert all(sha((assets/f).read_bytes())==v for f,v in hashes.items())
            target=updates if mode=='activate' else oldfiles
            try:
                for k,raw in target.items():write(promo/k,raw)
                reload()
                if mode=='activate':
                    assert all(check(d)for d in domains[:2])
                    if host=='216.128.173.106':assert check('telamundo.com.br')
            except BaseException:
                for k,b in live.items():write(promo/k,b)
                reload();raise
            snapshot.update(revision=revision,after={k:sha(b)for k,b in target.items()})
        write(backup/(mode+'.json'),json.dumps(snapshot).encode(),0o600)
        print(json.dumps(snapshot))
