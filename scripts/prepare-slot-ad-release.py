"""Prepare the narrowly scoped gateway update. Send the generated programs over
the existing authenticated SSH connection in stage, deploy, verify order."""
import base64, hashlib, json, subprocess, sys, zlib
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
hosts = {'46.250.237.49':('brazil-site-group','nginx','brazil-site-group-nginx-1'),
         '216.128.173.106':('brazil-site-group','nginx','brazil-site-group-production-nginx-1'),
         '217.216.112.216':('br-id100','conf','br-id100-edge')}
version='festival-20261217'
commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=BASE,text=True).strip()
promotions=BASE/'deploy/promotions-20261216'
art=BASE/'public'/version
markets=json.loads((promotions/'markets.json').read_text(encoding='utf8'))
countries=json.loads((promotions/'domains.json').read_text(encoding='utf8'))
codes={'巴西':'BR','印度尼西亚':'ID','菲律宾':'PH','孟加拉国':'BD'}
for host,(folder,conf,edge) in hosts.items():
    sites=json.loads((BASE/'reports/promotions-20261216'/(host+'.json')).read_text(encoding='utf8'))['verified']
    domains={r['domain']:codes[countries[r['domain']]] for r in sites if r['ok']}
    mapping={c+tail:promotions/(c+tail) for c in markets for tail in ('.inc','-server.inc')}
    prefix='assets/'+version+'/'
    for n in ('site.js','site.css'):mapping[prefix+n]=BASE/'public/promotions-20261216'/n
    for f in art.iterdir():
        if f.name.endswith(('.gif','-a.webp')):mapping[prefix+f.name]=f
    for f in (art/'sites'/host).rglob('*'):
        if f.is_file() and f.name!='creative.json':
            mapping[prefix+'sites/'+f.relative_to(art/'sites'/host).as_posix()]=f
    assert sum(k.endswith('.inc') for k in mapping)==8
    # Preserve the independent edition header filter already deployed on the gateways.
    extra=b"\nsub_filter '<body' '$edition_header<body';\n"
    def payload(k,p):return p.read_bytes()+(extra if k.endswith('.inc') else b'')
    hashes={n:hashlib.sha256(payload(n,p)).hexdigest() for n,p in mapping.items()}
    # Reuse the staged, public common images from the first gateway over TLS.
    mirror=host=='217.216.112.216'
    def direct(k):return not mirror or '/sites/' in k or not k.endswith(('.gif','.webp'))
    bundle=base64.b64encode(zlib.compress(json.dumps({k:base64.b64encode(payload(k,v)).decode() for k,v in mapping.items() if direct(k)}).encode())).decode()
    for action in ['stage','deploy','rollback','verify']:
        program=''.join(name+'='+repr(val)+'\n' for name,val in dict(host=host,extra=extra,folder=folder,conf=conf,edge=edge,version=version,commit=commit,action=action,hashes=hashes,domains=domains,markets=markets,packet=bundle if action=='stage' else '').items())
        program+=r'''
import base64,concurrent.futures,fcntl,hashlib,json,os,subprocess,zlib
from pathlib import Path
base=Path('/opt')/folder
gateway=base/conf
root=gateway/'promotions-20261216'
backup=base/'backups'/version
last=json.loads((base/'backups/slots-20261217/deploy.json').read_bytes())
assert last['release']=='fbdcc93222bd23ef7e6b69a0b7ff1729170f9709'
inc=[k for k in hashes if k.endswith('.inc')]
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def write(p,content,mode=0o644):
    p.parent.mkdir(parents=True,exist_ok=True)
    t=p.with_name(p.name+'.slots17.tmp')
    t.write_bytes(content)
    t.chmod(mode)
    os.replace(t,p)
def execute(*args):
    return subprocess.run(args,check=True,timeout=40,capture_output=True).stdout
def gateway_hash():return {p.name:sha(p) for p in gateway.glob('*.conf')}
def reload():
    execute('docker','exec',edge,'nginx','-t')
    execute('docker','exec',edge,'nginx','-s','reload')
def check(d):
    try:
        c=domains[d]
        html=execute('curl','-fsS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','21','https://'+d+'/').decode()
        ok=all(v in html for v in ['/_country-promotion/'+version+'/site.js','data-country-promotion="'+c+'"',markets[c]['url'],markets[c]['alt'],'sponsored nofollow noopener noreferrer'])
        return d,ok
    except Exception:return d,False
with (root/'keeper.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    info=json.loads(execute('docker','inspect',edge))[0]
    before=gateway_hash()
    snapshot=dict(host=host,previous=last['release'],image=info['Config']['Image'],imageId=info['Image'],container=info['Id'],gateway=before)
    record=backup/'before.json'
    previous=dict(last['files'])
    for k in inc:
        original=(base/'backups/slots-20261217/candidate'/k).read_bytes()
        assert hashlib.sha256(original).hexdigest()==previous[k]
        previous[k]=hashlib.sha256(original+extra).hexdigest()
    snapshot['inc']={k:previous[k] for k in inc}
    if action=='stage':
        assert all(sha(root/k)==v for k,v in previous.items())
        backup.mkdir(exist_ok=True,mode=0o700)
        assert not (backup/'deploy.json').exists()
        if record.exists():assert json.loads(record.read_bytes())==snapshot
        else:write(record,json.dumps(snapshot,indent=2).encode(),0o600)
        data=json.loads(zlib.decompress(base64.b64decode(packet)))
        for k in inc:
            write(backup/k,(root/k).read_bytes(),0o600)
        missing=set(hashes)-set(data)
        if missing:
            import http.client,socket,ssl,threading
            tls=ssl.create_default_context()
            local=threading.local()
            def fetch(k):
                assert k.startswith('assets/'+version+'/') and k.endswith(('.gif','.webp')) and '..' not in k
                target=root/k
                if target.is_file() and sha(target)==hashes[k]:return
                for attempt in range(3):
                    try:
                        if not getattr(local,'conn',None):
                            conn=http.client.HTTPSConnection('perlasslots.com',context=tls,timeout=21)
                            conn._create_connection=lambda addr,*a,**kw:socket.create_connection(('216.128.173.106',443),timeout=21)
                            local.conn=conn
                        local.conn.request('GET','/_country-promotion/'+k[len('assets/'):])
                        res=local.conn.getresponse()
                        content=res.read()
                        assert res.status==200 and hashlib.sha256(content).hexdigest()==hashes[k],k
                        write(target,content)
                        return
                    except Exception:
                        local.conn=None
                        if attempt==2:raise
            with concurrent.futures.ThreadPoolExecutor(10) as pool:list(pool.map(fetch,sorted(missing)))
        for k,v in data.items():
            target=backup/'candidate'/k if k in inc else root/k
            assert target.resolve().is_relative_to((backup if k in inc else root).resolve())
            write(target,base64.b64decode(v))
            assert sha(target)==hashes[k]
        assert all(sha(root/k)==v for k,v in hashes.items() if k not in inc)
        execute('docker','exec',edge,'nginx','-t')
    else:
        prior=json.loads(record.read_bytes())
        assert info['Image']==prior['imageId']
        assert all(sha(root/k)==h for k,h in hashes.items() if k not in inc)
        if action=='verify':
            assert all(sha(root/k)==hashes[k] for k in inc)
            with concurrent.futures.ThreadPoolExecutor(6) as pool:
                results=dict(pool.map(check,domains))
            print(json.dumps(dict(host=host,passed=sum(results.values()),total=len(results),failed=[d for d,v in results.items() if not v],results=results)))
            raise SystemExit
        assert action in ('deploy','rollback')
        old={k:prior['inc'][k] for k in inc}
        wanted,expected=(hashes,old) if action=='deploy' else (old,hashes)
        source=backup/'candidate' if action=='deploy' else backup
        assert all(sha(root/k)==expected[k] and sha(source/k)==wanted[k] for k in inc)
        saved={k:(root/k).read_bytes() for k in inc}
        try:
            for k in inc:write(root/k,(source/k).read_bytes())
            assert before==gateway_hash()
            reload()
        except Exception:
            for k,v in saved.items():write(root/k,v)
            reload()
            raise
    result=dict(action=action,host=host,release=commit,sites=len(domains),previous=snapshot,files=hashes,unchangedGateway=before==gateway_hash())
    write(backup/(action+'.json'),json.dumps(result,indent=2).encode(),0o600)
    print(json.dumps(result))
'''
        (OUT/(action+'-'+host+'.py')).write_text(program,encoding='utf8')
    print(host,len(mapping),len(domains))
