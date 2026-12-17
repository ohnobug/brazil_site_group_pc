"""Remote side. Called over verified SSH by publish.py. All file names relative to the existing nginx mount."""
import base64,concurrent.futures,fcntl,hashlib,json,os,re,subprocess,sys
from pathlib import Path
def run(*args):return subprocess.check_output(args,stderr=subprocess.PIPE,timeout=45)
def write(f,data,mode=0o644):
    f.parent.mkdir(parents=True,exist_ok=True)
    temp=f.with_name(f.name+'.editions.tmp')
    temp.write_bytes(data);temp.chmod(mode);os.replace(temp,f)
def sha(data):return hashlib.sha256(data).hexdigest()
def cfg_hashes():return {f.name:sha(f.read_bytes()) for f in root.glob('*.conf') if f!=mapping}
def reload():
    run('docker','exec',edge,'nginx','-t')
    run('docker','exec',edge,'nginx','-s','reload')
def fetch(d):
    try:
        html=run('curl','-fsS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','20','https://'+d+'/').decode('utf8')
        return html.count(asset+d+'.js"')==1 and html.count(asset+'edition.css"')==1 and 'data-country-promotion=' in html and '<body' in html
    except Exception:return False
def state():
    inspect=json.loads(run('docker','inspect',edge))[0]
    images=run('docker','ps','--format','{{.Names}} {{.Image}} {{.ID}}').decode().splitlines()
    return dict(edge=edge,imageId=inspect['Image'],image=inspect['Config']['Image'],container=inspect['Id'],containers=images,configs=cfg_hashes(),prior=prior)
root=Path(folder)
promo=root/'promotions-20261216'
backup=root.parent/'backups'/version
mapping=root/('01-'+version+'.conf')
asset='/_country-promotion/'+version+'/'
files={s:promo/s for s in inc}
files['map']=mapping
with (promo/'keeper.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    if action=='stage':
        assert not mapping.exists()
        assert all(sha((promo/s).read_bytes())==v for s,v in inc.items()),'A newer release changed the nginx includes'
        assert sha((promo/'assets/slots-20261217/site.js').read_bytes())==oldjs
        snapshot=state()
        backup.mkdir(parents=True,mode=0o700,exist_ok=True)
        record=backup/'before.json'
        if record.exists():
            before=json.loads(record.read_text())
            assert before['configs']==snapshot['configs'] and before['container']==snapshot['container']
        else:
            write(record,json.dumps(snapshot,indent=2).encode(),0o600)
            for s in inc:write(backup/s,files[s].read_bytes(),0o600)
        for name,content in packet.items():
            dest=promo/'assets'/version/name
            assert dest.resolve().is_relative_to((promo/'assets'/version).resolve())
            data=base64.b64decode(content)
            if dest.exists():assert sha(dest.read_bytes())==sha(data)
            else:write(dest,data)
        run('docker','exec',edge,'nginx','-t')
        print(json.dumps(snapshot));sys.exit()
    before=json.loads((backup/'before.json').read_text())
    assert state()['container']==before['container']
    old={s:f.read_bytes() if f.exists() else None for s,f in files.items()}
    prev=backup/'current.json'
    last=json.loads(prev.read_text()) if prev.exists() else dict(hashes={**inc,'map':None},domains=[])
    assert all((sha(raw) if raw is not None else None)==last['hashes'][s] for s,raw in old.items()),'Refusing to overwrite a later change'
    if action=='verify':
        with concurrent.futures.ThreadPoolExecutor(5) as pool:checks=dict(zip(domains,pool.map(fetch,domains)))
        print(json.dumps({'sites':len(checks),'passed':sum(checks.values()),'failed':[d for d,v in checks.items() if not v]}));sys.exit()
    assert action in ['pilot','activate','rollback']
    if action!='rollback':
        assert before['configs']==cfg_hashes()
        assert all(re.fullmatch('[a-z0-9.-]+',d) and (promo/'assets'/version/(d+'.js')).exists() for d in domains)
        assert set(last['domains']).issubset(domains)
        block="map $host $edition_domain {\n  default '';\n"+''.join('  '+d+' '+d+';\n' for d in domains)+"}\n"
        block+='map "$edition_domain:$uri" $edition_header {\n  default \'\';\n'
        for d in domains:
            markup='<link rel="stylesheet" href="'+asset+'edition.css"><script defer src="'+asset+d+'.js"></script>'
            block+="  '"+d+":/' '"+markup+"';\n  '"+d+":/index.html' '"+markup+"';\n"
        block+='}\n'
        config={s:(backup/s).read_bytes()+b"\nsub_filter '<body' '$edition_header<body';\n" for s in inc}
        config['map']=block.encode()
    else:
        assert all(sha((backup/s).read_bytes())==inc[s] for s in inc)
        config={s:(backup/s).read_bytes() for s in inc}
        config['map']=None
    def update(values):
        for s,data in values.items():
            if data is not None:write(files[s],data)
            elif files[s].exists():files[s].unlink()
    prior_gateway=cfg_hashes()
    try:
        update(config)
        assert prior_gateway==cfg_hashes()
        reload()
    except BaseException as e:
        update(old);reload()
        if hasattr(e,'stderr'):print(e.stderr.decode()[-560:],file=sys.stderr)
        raise
    result=dict(action=action,release=version,domains=domains if action!='rollback' else [],hashes={s:sha(raw) if raw else None for s,raw in config.items()})
    write(prev,json.dumps(result,indent=2).encode(),0o600)
    print(json.dumps(result))
