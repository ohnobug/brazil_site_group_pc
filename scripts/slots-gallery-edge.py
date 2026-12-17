"""Remote portion of release-slots-gallery.py. Only the two asset references change."""
from pathlib import Path
import base64,concurrent.futures,fcntl,hashlib,json,os,subprocess,time
gateway=Path(folder)
root=gateway/'promotions-20261216'
backup=gateway.parent/'backups'/version
def sha(b):return hashlib.sha256(b).hexdigest()
def put(path,data,mode=0o644):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_name(path.name+'.tmp-slots-gallery')
    tmp.write_bytes(data);tmp.chmod(mode);os.replace(tmp,path)
def run(*args):
    return subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True,timeout=35).stdout
def reload():
    for args in [['-t'],['-s','reload']]:run('docker','exec',edge,'nginx',*args)
def local(domain,path='/'):
    return run('curl','-fsS','--noproxy','*','--resolve',domain+':443:127.0.0.1','--max-time','18','https://'+domain+path)
def check(domain):
    c=domains[domain]
    for n in range(3):
        try:
            html=local(domain).decode()
            if all(html.count('/_country-promotion/'+version+'/'+name)==1 for name in ['site.js','site.css']) and all(s in html for s in [markets[c]['url'],'data-country-promotion="'+c+'"','sponsored nofollow noopener noreferrer']):return domain,True
        except Exception:pass
        time.sleep(1)
    return domain,False
def update_include(b):
    if header:
        assert b.count(b'</script></html>')==1 and b'slots-gallery-20261217/site.js' in b
        return b.replace(b'</script></html>',b'</script><link rel="stylesheet" href="/_country-promotion/header-links-20261217/site.css"><script src="/_country-promotion/header-links-20261217/site.js" defer></script></html>')
    assert b.count(b'festival-20261217/site.')==2
    return b.replace(b'festival-20261217/site.',version.encode()+b'/site.')
def probe():
    d=next(iter(domains))
    for f in (['site.js','site.css'] if header else ['site.js','site.css','0.webp','416.webp']):
        assert sha(local(d,'/_country-promotion/'+version+'/'+f))==hashes[f],f
def report(v):
    put(backup/(action+'.json'),json.dumps(v,indent=2).encode(),0o600)
    print(json.dumps(v))
with (root/'keeper.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    info=json.loads(run('docker','inspect',edge))[0]
    inc={k:(root/k).read_bytes() for k in previous}
    current={k:sha(v) for k,v in inc.items()}
    before=dict(host=host,edge=edge,image=info['Config']['Image'],imageId=info['Image'],container=info['Id'],
                previous=prior,inc=current,config={f.name:sha(f.read_bytes()) for f in gateway.glob('*.conf')})
    if action=='stage':
        assert current==previous,'Another change reached the live promotion includes'
        backup.mkdir(mode=0o700,exist_ok=True)
        record=backup/'before.json'
        if record.exists():assert json.loads(record.read_bytes())==before
        else:put(record,json.dumps(before,indent=2).encode(),0o600)
        for k,b in inc.items():
            put(backup/k,b,0o600)
            put(backup/'candidate'/k,update_include(b))
        for k,data in packet.items():
            assert Path(k).name==k
            path=root/'assets'/version/k
            content=base64.b64decode(data)
            assert sha(content)==hashes[k]
            if path.exists():assert sha(path.read_bytes())==hashes[k]
            else:put(path,content)
        run('docker','exec',edge,'nginx','-t')
        probe()
        report(before)
    else:
        saved=json.loads((backup/'before.json').read_bytes())
        assert saved['container']==before['container'] and saved['imageId']==before['imageId']
        candidate={k:(backup/'candidate'/k).read_bytes() for k in inc}
        expected={k:sha(v) for k,v in candidate.items()}
        assert all(sha((backup/k).read_bytes())==previous[k] and candidate[k]==update_include((backup/k).read_bytes()) for k in inc)
        if action=='verify':
            assert current==expected
            probe()
            with concurrent.futures.ThreadPoolExecutor(6) as pool:results=dict(pool.map(check,domains))
            report(dict(host=host,passed=sum(results.values()),total=len(domains),failed=[d for d,v in results.items() if not v],results=results))
        else:
            assert action in ('activate','rollback')
            if action=='activate':
                assert current==previous and before['config']==saved['config']
                assert all(sha((root/'assets'/version/k).read_bytes())==v for k,v in hashes.items())
                target=candidate
            else:
                assert current==expected,'Do not replace a later promotion'
                target={k:(backup/k).read_bytes() for k in inc}
            try:
                for k,v in target.items():put(root/k,v)
                reload()
                if action=='activate':
                    time.sleep(1)
                    assert check(next(iter(domains)))[1]
            except BaseException:
                for k,v in inc.items():put(root/k,v)
                reload()
                raise
            report(dict(host=host,release=commit if action=='activate' else prior,sites=len(domains),before=before,files={k:sha(v) for k,v in target.items()}))
