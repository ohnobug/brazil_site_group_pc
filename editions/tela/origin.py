"""Executed over SSH by release.py with mode, before, files and version defined."""
from pathlib import Path
import base64, fcntl, hashlib, json, os, re, subprocess, tempfile, time

root=Path('/opt/brazil-site-group')
conf=root/'nginx/managed.conf'
promo=root/'nginx/promotions-20261216'
regions=promo/'config.json'
keeper=promo/'ensure_promotions.py'
domain=before['domain']
edge=before['edge']
editor=before['container']
backup=root/'backups'/version
release=root/'releases'/version
sha=lambda b:hashlib.sha256(b).hexdigest()

def cmd(*args):
    return subprocess.check_output(args,stderr=subprocess.PIPE)

def inspect(name):
    return json.loads(cmd('docker','inspect',name))[0]

def write(path,b,perm=0o644):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as temp:
        temp.write(b)
        os.fchmod(temp.fileno(),perm)
    os.replace(temp.name,path)

def section(data):
    tag=b'# Managed custom config: telamundo.com.br\n'
    assert data.count(tag)==1
    start=data.index(tag)
    end=data.index(b'\n# Managed custom config:',start+len(tag))
    block=data[start:end]
    assert block.count(b'server_name ')==2 and block.count(b'server_name telamundo.com.br;')==2
    return block

def reload():
    assert cmd('docker','exec',edge,'sha256sum','/etc/nginx/conf.d/managed.conf').decode().split()[0]==sha(conf.read_bytes())
    cmd('docker','exec',edge,'nginx','-t')
    cmd('docker','exec',edge,'nginx','-s','reload')
    time.sleep(1)

def origin(path):
    return cmd('curl','--noproxy','*','--max-time','10','-fsS','--resolve',domain+':443:127.0.0.1','https://'+domain+path)

def test(journal=True):
    for path in ['/','/contact','/index.html','/patchy.html'] if journal else ['/']:
        page=origin(path)
        assert b'_country-promotion' not in page and b'?ch=' not in page and b'y6s7.' not in page, path
        if journal and path=='/contact':
            assert '独立图片编辑器'.encode() not in page and b'/contact/send' in page
        if journal and path!='/contact':
            assert b'/revista.css' in page and before['analytics'].encode() in page
            assert sha(page)==sha((release/'site/index.html').read_bytes())
    if journal:
        for f in (release/'site').iterdir():
            assert sha(origin('/'+f.name))==sha(f.read_bytes()),f.name
        assert domain not in json.loads(regions.read_bytes())['regions']

def stage():
    assert inspect(editor)['Image']==before['imageId']
    assert inspect(edge)['Image']=='sha256:a8b39bd9cf0f83869a2162827a0caf6137ddf759d50a171451b335cecc87d236'
    assert 'brazil-production' in inspect(edge)['NetworkSettings']['Networks']
    (release/'site').mkdir(parents=True,exist_ok=True)
    release.chmod(0o755)
    (release/'site').chmod(0o755)
    for name,data in files.items():
        assert Path(name).name==name
        if name=='ensure_promotions.py': continue
        dest=release/name if name=='nginx.conf' else release/'site'/name
        content=base64.b64decode(data)
        if dest.exists():assert dest.read_bytes()==content
        else:write(dest,content)
    if version not in cmd('docker','ps','-a','--format','{{.Names}}').decode().splitlines():
        cmd('docker','run','-d','--name',version,'--network','brazil-production',
            '--restart','unless-stopped','--read-only','--tmpfs','/tmp:rw,noexec,nosuid,size=16m,mode=1777',
            '--cap-drop','ALL','--security-opt','no-new-privileges','--user','101:101',
            '--mount','type=bind,src='+str(release/'site')+',dst=/site,readonly',
            '--mount','type=bind,src='+str(release/'nginx.conf')+',dst=/revista.conf,readonly',
            '--entrypoint','nginx',inspect(edge)['Image'],'-c','/revista.conf','-g','daemon off;')
    elif not inspect(version)['State']['Running']:cmd('docker','start',version)
    time.sleep(1)
    assert inspect(version)['Image']==inspect(edge)['Image']
    assert cmd('docker','exec',edge,'wget','-qO-','http://'+version+':8080/')==(release/'site/index.html').read_bytes()

def contact_brand(block):
    for route in (b'/contact',b'/contact/send'):
        location=b'location = '+route+b' { '
        assert block.count(location)==1 and block.count(location+b'proxy_set_header Accept-Encoding')==0
        sub='proxy_set_header Accept-Encoding ""; sub_filter_once off; sub_filter "TelaMundo · 独立图片编辑器" "TelaMundo"; '.encode()
        block=block.replace(location,location+sub)
    return block

if mode=='deploy':stage()
with (promo/'keeper.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    source=conf.read_bytes()
    old=section(source)
    cfg=regions.read_bytes()
    script=keeper.read_bytes()
    if mode=='deploy':
        assert source.count(b'brazil-telamundo-editor:80')==1 and old.count(b'brazil-telamundo-editor:80')==1
        assert sha(script.replace(b'\r\n',b'\n'))=='e28c432ec49d8f9aabb4ae8920a4a9e0adc087af9a8a5d5ca52746fc3bd4ce82'
        data=json.loads(cfg)
        assert data['regions'].pop(domain)=='巴西'
        assert set(data['regions'])==set(json.loads(cfg)['regions'])-{domain}
        updated=json.dumps(data).encode()
        cleaned=re.sub(rb'(?m)^ +include /etc/nginx/conf.d/promotions-20261216/BR-server.inc; # country-promotion-server\n',b'',old)
        cleaned=cleaned.replace(b'include /etc/nginx/conf.d/promotions-20261216/BR.inc; ',b'')
        cleaned=re.sub(rb'(?m)^ +location \^~ /_country-promotion/ .*\n',b'',cleaned)
        assert b'promotion' not in cleaned and b'location = /contact ' in cleaned
        changed=cleaned.replace(b'brazil-telamundo-editor:80',(version+':8080').encode())
        changed=contact_brand(changed)
        backup.mkdir(mode=0o700,parents=True,exist_ok=True)
        assert not (backup/'installed.json').exists()
        for name,b in [('before.conf',old),('ad-free-editor.conf',cleaned),('after.conf',changed),('config.json',cfg),('ensure_promotions.py',script),('before.json',json.dumps(before).encode())]:
            write(backup/name,b,0o600)
        newkeeper=base64.b64decode(files['ensure_promotions.py'])
        assert b"regions.pop('telamundo.com.br', None)" in newkeeper
        compile(newkeeper,'ensure_promotions.py','exec')
    else:
        assert old==(backup/'after.conf').read_bytes()
        assert domain not in json.loads(cfg)['regions']
        assert inspect(editor)['Image']==before['imageId']
        if mode=='contact':
            changed=contact_brand(old)
            updated,newkeeper=cfg,script
            write(backup/'pre-contact.conf',old,0o600)
        if mode=='rollback':
            # Do not reactivate the former ad placements on a code rollback.
            cmd('docker','start',editor)
            time.sleep(1)
            changed=(backup/'ad-free-editor.conf').read_bytes()
            updated,newkeeper=cfg,script
    if mode!='verify':
        new=source.replace(old,changed,1)
        assert section(new)==changed and new.replace(changed,old,1)==source
        assert conf.read_bytes()==source and regions.read_bytes()==cfg and keeper.read_bytes()==script
        perm=keeper.stat().st_mode & 0o777
        cfgperm=regions.stat().st_mode & 0o777
        try:
            if mode=='deploy':
                write(regions,updated,cfgperm)
                write(keeper,newkeeper,perm)
            write(conf,new)
            reload()
            test(mode!='rollback')
        except BaseException:
            if conf.read_bytes()==new:write(conf,source)
            if regions.read_bytes()==updated:write(regions,cfg,cfgperm)
            if keeper.read_bytes()==newkeeper:write(keeper,script,perm)
            reload()
            raise
    else:test()
    info=dict(mode=mode,domain=domain,version=version,image=inspect(version)['Image'],backup=str(backup),
        blockHash=sha(section(conf.read_bytes())),adFree=domain not in json.loads(regions.read_bytes())['regions'],
        timestamp=int(time.time()),assets=len(list((release/'site').iterdir())))
    if mode=='contact':
        write(backup/'after.conf',changed,0o600)
        write(backup/'contact.json',json.dumps(info).encode(),0o600)
    if mode=='deploy':write(backup/'installed.json',json.dumps(info).encode(),0o600)
    if mode=='verify' and inspect(editor)['State']['Running']:
        assert all(b'brazil-telamundo-editor:80' not in p.read_bytes() for p in conf.parent.glob('*.conf'))
        cmd('docker','stop','--time','10',editor)
    if mode=='rollback':cmd('docker','stop','--time','10',version)
    info['editorRunning']=inspect(editor)['State']['Running']
    print(json.dumps(info))
