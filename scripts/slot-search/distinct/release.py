"""Runs via pinned origin helper. Pilot and rollback are per service."""
import subprocess,json,gzip,base64,hashlib,time,os,fcntl,tempfile,copy,re,sys
from pathlib import Path
globals().update(json.loads(gzip.decompress(base64.b64decode(PACKET))))
pin,stories,cases=[json.loads(data[f+'.json']) for f in ('baseline','stories','cases-before')]
root=Path(FOLDER)
release=root.parent/'pt-editions-20261221'/signature
release.mkdir(mode=0o700,parents=True,exist_ok=True)
def run(*cmd,timeout=65):
    r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=timeout)
    if r.returncode:
        raise RuntimeError((cmd[:3],r.stderr[-850:].decode(errors='replace'),r.stdout[-300:].decode(errors='replace')))
    return r.stdout
def sha(b):return hashlib.sha256(b).hexdigest()
def atomic(path,content):
    assert not path.is_symlink() and path.is_file()
    stat=path.stat()
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        os.fchmod(f.fileno(),stat.st_mode & 0o777)
        os.fchown(f.fileno(),stat.st_uid,stat.st_gid)
        f.write(content)
    os.replace(f.name,path)
def container(name):
    return json.loads(run('docker','inspect',name))[0]
def image(tag):return run('docker','image','inspect','--format','{{.Id}}',tag).decode().strip()
def fetch(domain,path):
    r=run('curl','--max-time','15','--noproxy','*','-kfsS','--resolve',domain+':443:127.0.0.1','https://'+domain+path,'-w','\n%{http_code}')
    body,status=r.rsplit(b'\n',1)
    assert status==b'200',(domain,path,status)
    return body
def verify(domain,active):
    paths=list(cases[domain])
    home=fetch(domain,'/').decode()
    assert ('class="ed-front ' in home)==active and 'data-website-id' in home and home.count('<h1>')==1
    assert home.count('data-website-id=')==1
    xml=fetch(domain,'/sitemap.xml').decode()
    site=next(z for z in pin.values() if z.get('domain')==domain)
    if active:
        assert not any(t in xml or ('href="'+t+'"') in home for t in site['archive'])
        assert all(('href="'+t+'"') in home for t in paths)
        for path in paths:
            html=fetch(domain,path).decode()
            assert 'class="plate"' in html and 'noindex, follow' not in html and 'data-website-id' in html,path
        assert 'noindex, follow' in fetch(domain,next(iter(site['archive']))).decode()
        front=home.split('class="ed-front ',1)[1].split('</section>',1)[0]
        pics=re.findall(r'<img src="(/[^"]+)"',front)
        assert len(pics)==2
        for src in pics:
            raw=fetch(domain,src)
            assert raw[:4]==b'RIFF' or b'<svg' in raw[:300]
    return [len(home),xml.count('<loc>')]
def test(k,svc,domain,tag,path):
    key=domain.split('.')[0]
    item=pin[k]
    cfg=dict(domain=domain,archive=item['archive'],story=stories[key],cases=cases[domain],source=item['sha'].split()[0],count=item['articles'],modified='2026-12-21T09:02:00Z')
    for f in ['adapt.py','edition.py','edition.css','inspect_edition.py']:
        (path/f).write_text(data[f])
    (path/'edition.json').write_text(json.dumps(cfg,ensure_ascii=False))
    (path/'Dockerfile').write_text('FROM '+item['tag']+'\nWORKDIR /app\nCOPY edition.json edition.css edition.py adapt.py inspect_edition.py ./\nUSER 0\nRUN python adapt.py\nUSER 65534:65534\n')
    assert image(item['tag'])==item['image']
    run('docker','build','--network=none','--pull=false','-t',tag,str(path),timeout=100)
    assert set(svc['environment'])=={'SITE_DOMAIN','LEGACY_BASE','API_BASE'} and svc['environment']['SITE_DOMAIN']==domain
    env=[s for key,value in svc['environment'].items()for s in ('-e',key+'='+value)]
    t=run('docker','run','--rm','--read-only','--network=brazil-production','--cap-drop=ALL','--security-opt=no-new-privileges','--memory=96m','--cpus=0.4',*env,tag,'python','inspect_edition.py',timeout=120)
    stats=json.loads(t)
    check=dict(checks=stats,image=image(tag),tag=tag)
    (release/(k+'.tested')).write_text(json.dumps(check))
    return check

def reload_edge():
    run('docker','exec',EDGE,'nginx','-t')
    run('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(2)
def wait_ready(name,domain):
    probe="import http.client as h;c=h.HTTPConnection('localhost',8080,timeout=12);c.request('GET','/',headers={'Host':"+repr(domain)+"});r=c.getresponse();assert r.status==200 and len(r.read())>1000"
    for i in range(12):
        try:run('docker','exec',name,'python','-c',probe);return
        except RuntimeError:
            if i==11:raise
            time.sleep(.5)

def switch(k,domain,service,cfg,cf,project,tag,expect,active):
    # A temporary candidate serves the domain during Compose's container replacement.
    # All other upstream declarations are kept byte-for-byte.
    managed=root/'managed.conf'
    prev=managed.read_bytes()
    assert sha(prev)==pin['edge']['managed.conf']
    old_line=('set $upstream '+k+':8080;').encode()
    assert prev.count(old_line)==1
    side='edition-'+signature+'-'+domain.split('.')[0]
    alternate=prev.replace(old_line,('set $upstream '+side+':8080;').encode())
    original=cf.read_bytes()
    assert json.loads(original)==cfg
    # Do not reserialize the whole project, even during rollback.
    text=original.decode()
    pos=text.index('"'+k+'"')
    ix=text.index('"'+service['image']+'"',pos)
    updated=(text[:ix]+json.dumps(tag)+text[ix+len(service['image'])+2:]).encode()
    target=copy.deepcopy(cfg)
    target['services'][k]['image']=tag
    assert json.loads(updated)==target
    backup=release/(k+'-before-'+mode+'.json')
    if not backup.exists():
        with backup.open('xb') as f:
            os.fchmod(f.fileno(),0o600)
            f.write(original)
    env=[s for a,b in service['environment'].items() for s in ('-e',a+'='+b)]
    def recreate():
        run('docker','compose','-p',project,'-f',str(cf),'up','-d','--no-deps','--no-build','--pull','never',k,timeout=120)
        wait_ready(k,domain)
    run('docker','run','--name',side,'-d','--init','--read-only','--network=brazil-production','--cap-drop=ALL','--security-opt=no-new-privileges','--memory=96m','--cpus=0.4',*env,tag)
    try:
        wait_ready(side,domain)
        assert managed.read_bytes()==prev
        atomic(managed,alternate)
        reload_edge()
        verify(domain,active)
        assert cf.read_bytes()==original and managed.read_bytes()==alternate
        atomic(cf,updated)
        recreate()
        assert container(k)['Image']==expect
        assert managed.read_bytes()==alternate
        atomic(managed,prev)
        reload_edge()
        summary=verify(domain,active)
        assert managed.read_bytes()==prev and cf.read_bytes()==updated
    except BaseException:
        if cf.read_bytes()==updated:
            atomic(cf,original)
            recreate()
        if managed.read_bytes()==alternate:
            atomic(managed,prev)
        assert managed.read_bytes()==prev
        reload_edge()
        verify(domain,not active)
        run('docker','stop','--time','4',side)
        run('docker','rm',side)
        raise
    time.sleep(1)
    run('docker','stop','--time','4',side)
    run('docker','rm',side)
    return summary

result={}
with (root/'promotions-20261216/keeper.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    assert container(EDGE)['Id']==pin[EDGE]['id']
    for name,h in pin['edge'].items():
        f=(root/'promotions-20261216'/name if name.endswith('.inc') else root/name)
        assert sha(f.read_bytes())==h,name
    for k,item in pin.items():
        if 'domain' not in item:continue
        domain=item['domain']
        key=domain.split('.')[0]
        if targets and key not in targets:continue
        init=item['compose']
        cf=Path(init['file'])
        cfg=json.loads(cf.read_bytes())
        service=cfg['services'][k]
        tag='pt-edition-'+key+':'+signature
        base=dict(service,image=item['tag'])
        assert sha(json.dumps(base,sort_keys=True).encode())==init['h'],k
        c=container(k)
        assert c['Config']['Image']==service['image'] and c['Name']=='/'+k
        assert image(item['tag'])==item['image']
        path=release/('src-'+key)
        path.mkdir(exist_ok=True)
        if mode=='test':
            assert c['Image']==item['image']
            result[k]=test(k,service,domain,tag,path)
            continue
        record=json.loads((release/(k+'.tested')).read_bytes())
        assert record['image']==image(tag) and tag==record['tag']
        active=mode!='rollback'
        assert mode in ('verify','apply','rollback')
        if mode=='verify' or c['Image']==(record['image'] if active else item['image']):
            assert c['Image']==(record['image'] if active else item['image'])
            stats=verify(domain,active)
        else:
            assert c['Image']==(item['image'] if active else record['image'])
            if active:
                assert sha(fetch(domain,'/'))==item['home'],domain
                for retry in range(3):
                    if sha(fetch(domain,'/sitemap.xml'))==item['sitemap']:
                        break
                    time.sleep(1)
                else:
                    raise RuntimeError('Sitemap drift on '+domain)
            stats=switch(k,domain,service,cfg,cf,init['project'],tag if active else item['tag'],record['image'] if active else item['image'],active)
        result[k]=dict(rev=rev,domain=domain,image=container(k)['Image'],summary=stats)
        (release/(k+'.'+mode)).write_text(json.dumps(result[k]))
    assert len(result)==(len(targets) if targets else len(stories))
    print(json.dumps(result))
