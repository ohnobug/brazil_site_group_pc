"""Build on each pinned live image. Only replace the affected compose services."""
import fcntl, hashlib, json, os, subprocess, sys, time, shutil, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

root = Path(__file__).resolve().parent
old = {'lowtraffic':'lowtraffic-editorial:media-20261217-v1','lowtraffic50':'lowtraffic50-editorial:media-20261217-v1'}
previous_code = {'lowtraffic':'80c2b27186eb2dda5a1548ec977e310d28585fa5c6a4f7cfd54129d6b34be426',
                 'lowtraffic50':'632258e6eef0e1bb4ae7ee1544929e9f8a4b42404062f557a01d087ab3f66e7e'}

def run(*args, data=None, timeout=300):
    p=subprocess.run(args,input=data,capture_output=True,text=True,timeout=timeout)
    if p.returncode:
        raise RuntimeError(str(args[:3])+p.stderr[-700:])
    return p.stdout

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as tmp:
        tmp.write(data)
        os.fchmod(tmp.fileno(),path.stat().st_mode & 0o777)
    os.replace(tmp.name,path)

def image_id(tag):
    return run('docker','image','inspect','-f','{{.Id}}',tag).strip()

def inspect(names):
    return {c['Name'][1:]:dict(tag=c['Config']['Image'],image=c['Image'],project=c['Config']['Labels']['com.docker.compose.project'],
                    health=c['State'].get('Health',{}).get('Status')) for c in json.loads(run('docker','inspect',*names))}

def verify(env):
    h=env['SITE_DOMAIN']
    for t in range(8):
        try:
            def get(path):
                return run('curl','-fsS','--resolve',h+':443:127.0.0.1','--max-time','16','-A','SiteOwner-LinkCheck/1.0','https://'+h+path)
            doc = get('/')
            assert 'editorial-image lead' in doc and 'class="type-art"' not in doc and 'country-promotion' in doc
            assert 'editorial-image' in get('/_editorial20261216/site.css?v=20261217b')
            assert '/_reading-art/20261217b/' in doc
            uri=doc.split('class="editorial-image lead"><img src="',1)[1].split('"',1)[0]
            assert uri.startswith('/_reading-art/20261217b/') and get(uri).startswith('<svg')
            return h
        except Exception:
            if t==7:raise RuntimeError('Origin verification failed '+h)
            time.sleep(2)

def process(name, action):
    folder = root.parent/(name+'-20261216')
    conf = folder/'compose.json'
    if not conf.exists():return
    project = folder.name+'-r2'
    c=json.loads(conf.read_bytes())
    services=c['services']
    keys=list(services)
    targets=[v['container_name'] for v in services.values()]
    envs=[v['environment'] for v in services.values()]
    tag=old[name]
    candidate=name+'-editorial:media-20261217-v2'
    snapshot=root/(name+'-before.json')
    validated=root/(name+'-verified.json')
    if action=='stage':
        states=inspect(targets)
        before=image_id(tag)
        assert all(v['image']==tag for v in services.values())
        assert all(v['tag']==tag and v['image']==before and v['project']==project for v in states.values())
        if not snapshot.exists():
            snapshot.write_text(json.dumps(dict(config=digest(conf),services=states),indent=2))
        assert json.loads(snapshot.read_text())['config']==digest(conf)
        src=folder/'frontend'
        assert digest(src/'server.py')==previous_code[name]
        current=run('docker','exec',targets[0],'sha256sum','/app/server.py','/app/site.css').splitlines()
        last=root.parent/'editorial-images-20261217'
        deployed=json.loads((last/'deployed.json').read_text())['releases'][name]
        assert before==deployed['current']['image'] and set(deployed['sites'])=={e['SITE_DOMAIN'] for e in envs}
        css=hashlib.sha256((src/'site.css').read_bytes()+bytes([10])+(last/'editorial_media.css').read_bytes()).hexdigest()
        assert current[0].startswith(digest(last/(name+'.py'))) and current[1].startswith(css)
        for file,info in json.loads((root/'sources.json').read_text()).items():
            assert digest(root/'assets'/file)==info['sha256']
        (root/'site.css').write_bytes((src/'site.css').read_bytes()+b'\n'+(root/'editorial_media.css').read_bytes())
        (root/'Dockerfile').write_text('FROM '+tag+'\nCOPY '+name+'.py /app/server.py\nCOPY site.css editorial_media.py illustrations.py check_catalog.py /app/\nCOPY assets/ /app/assets/\n')
        run('docker','build','--pull=false','-t',candidate,str(root))
        network=c['networks']['platform']['name']
        result=json.loads(run('docker','run','--rm','--read-only','--network',network,'--cap-drop=ALL','--memory=300m','-i',candidate,
                             'python','-B','check_catalog.py',data=json.dumps(envs),timeout=500))
        assert set(result)=={e['SITE_DOMAIN'] for e in envs}
        validated.write_text(json.dumps(dict(tag=candidate,image=image_id(candidate),sites=result),indent=2))
        print(name,len(result),{key:sum(r.get(key,0) for r in result.values())for key in ('added','kept','cards')},flush=True)
        return
    record=json.loads(validated.read_text())
    orig=json.loads(snapshot.read_text())
    assert image_id(candidate)==record['image'] and image_id(tag)==orig['services'][targets[0]]['image']
    if action=='verify':
        with ThreadPoolExecutor(4) as pool:
            print(name,'verified',len(list(pool.map(verify,envs))),flush=True)
        return
    assert action in ('apply','rollback')
    src_tag,dst_tag=(tag,candidate) if action=='apply' else (candidate,tag)
    if all(v['image']==dst_tag for v in services.values()) and all(s['tag']==dst_tag for s in inspect(targets).values()):return
    assert all(v['image']==src_tag for v in services.values())
    assert all(v['tag']==src_tag and v['project']==project for v in inspect(targets).values())
    pre=conf.read_bytes()
    if action=='apply':assert digest(conf)==orig['config']
    assert pre.count(src_tag.encode())==len(services)
    post=pre.replace(src_tag.encode(),dst_tag.encode())
    def compose(subset):
        run('docker','compose','-p',project,'-f',str(conf),'up','-d','--wait','--wait-timeout','85','--no-deps','--no-build','--pull','never',*subset)
    touched=[]
    try:
        assert conf.read_bytes()==pre
        write(conf,post)
        for i in range(0,len(keys),6):
            batch=keys[i:i+6]
            assert conf.read_bytes()==post
            touched.extend(batch)
            compose(batch)
            if action=='apply':
                with ThreadPoolExecutor(4) as pool:
                    list(pool.map(verify,[services[k]['environment'] for k in batch]))
            print(name,action,len(touched),'/',len(keys),flush=True)
        done=inspect(targets)
        assert all(v['tag']==dst_tag and v['health']=='healthy' for v in done.values())
        (root/(name+'-'+action+'.json')).write_text(json.dumps(done,indent=2))
    except Exception:
        if conf.read_bytes()==post:
            write(conf,pre)
            if touched: compose(touched)
        raise

if __name__=='__main__':
    with (root/'.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        for name in old:process(name,sys.argv[1])
