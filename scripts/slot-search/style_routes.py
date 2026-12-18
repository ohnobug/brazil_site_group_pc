"""Re-pin both existing route keepers to the verified search map. Run from the snapshot directory."""
import base64, json, sys, gzip
from pathlib import Path
from access import remote
from watch import restore, mark

here=Path(__file__).parent
def run(k,action):
    assert k in ('asia','br') and action in ('pilot','apply','verify','rollback')
    saved=json.loads(Path(k+'-initial.json').read_bytes())
    pin=json.loads((here/'style-baseline-20261218.json').read_bytes())['origins'][k]
    assert saved['info']==pin
    prior={f:base64.b64decode(b)for f,b in saved['files'].items()}
    cfg=json.loads(prior['watch/routes.json'])
    domains=set(cfg['domains'])
    assert len(domains)=={'asia':100,'br':52}[k] and 'telamundo.com.br' not in domains
    assert cfg['signature']==json.loads(prior['watch/active.json'])
    m=prior['managed.conf'].decode()
    small={'alonslots.com','alunslot.com','akashslots.com','arcopg.com.br'} if k=='asia' else set()
    pilot=restore(m,small)
    new=restore(m,domains)
    assert new.count(mark)==len(domains) and new.replace(mark,'')==m.replace(mark,'')
    assert (k=='br' and new==m)or(k=='asia' and m.count(mark)==0 and pilot.count(mark)==4)
    kw='00-slot-search-20261216.conf'
    assert prior[kw]==Path('../google-local-20261218',k+'-test-'+kw).read_bytes()
    cfg['signature'][kw]=pin['sha'][kw]
    sig=cfg['signature']
    before={f:prior[f]for f in ('managed.conf','watch/routes.json','watch/active.json')}
    after={'managed.conf':new.encode(),'watch/routes.json':json.dumps(cfg,sort_keys=True).encode(),
           'watch/active.json':json.dumps(sig).encode()}
    homes={d:r for d,u,_,r in map(json.loads,Path('../market-20261218/after.jsonl').read_text(encoding='utf8').splitlines())if u=='/' and d in domains}
    assert set(homes)==domains
    pack=lambda w:{f:base64.b64encode(b).decode()for f,b in w.items()}
    packet=[action,pin,pack(before),pack(dict(before,**{'managed.conf':pilot.encode()})),pack(after),homes,sorted(small)]
    src="DATA="+repr(base64.b64encode(gzip.compress(json.dumps(packet).encode())).decode())+"\n"+SERVER
    result=json.loads(remote(k,src))
    Path(k+'-routes-'+action+'.json').write_text(json.dumps(result,indent=2))
    print(k,action,result,flush=True)
SERVER=r'''
import base64,gzip,json,hashlib,fcntl,os,tempfile,subprocess,re,time,html,concurrent.futures
from pathlib import Path
action,pin,b,p,a,homes,small=json.loads(gzip.decompress(base64.b64decode(DATA)))
decode=lambda z:{k:base64.b64decode(v)for k,v in z.items()}
old,pilot,new=map(decode,[b,p,a])
root=Path(FOLDER)
log=root.parent/'backups'/'market-style-routes-20261218'
def path(f):return root.parent/'backups'/'slot-search-20261216'/f.split('/')[1] if f.startswith('watch/')else root/f
def snapshot():return {f:path(f).read_bytes()for f in old}
def sha(b):return hashlib.sha256(b).hexdigest()
def cmd(*args):return subprocess.check_output(args,timeout=35,stderr=subprocess.STDOUT)
def reload():
    try:
        cmd('docker','exec',EDGE,'nginx','-t')
        cmd('docker','exec',EDGE,'nginx','-s','reload')
    except subprocess.CalledProcessError as e:raise RuntimeError(e.output[-450:])
    time.sleep(1.5)
def replace(f,data,expected):
    p=path(f)
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False)as tmp:
        tmp.write(data);os.fchmod(tmp.fileno(),p.stat().st_mode&0o777)
    assert p.read_bytes()==expected,'Concurrent edit '+f
    os.replace(tmp.name,p)
def check(d):
    lang,og,can,t,term,noindex,ad=homes[d]
    for _ in range(3):
        try:
            h=cmd('curl','--noproxy','*','--max-time','12','-ksSf','--resolve',d+':443:127.0.0.1','https://'+d+'/').decode()
            if (html.unescape(re.search(r'<title>(.*?)</title>',h)[1])==t[0] and h.count('data-local-edition=')==term
                and h.count('data-country-promotion=')==1 and 'lang="'+lang+'"' in h and 'href="https://'+d+'/"' in h):return True
        except Exception:pass
        time.sleep(.55)
    return False
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    c=json.loads(cmd('docker','inspect',EDGE))[0]
    assert c['Id']==pin['container'] and c['Image']==pin['imageId']
    for f in ['watch/watch.py','00-slot-search-20261216.conf','slot-search-20261216.inc']:
        assert sha(path(f).read_bytes())==pin['sha'][f],f
    state=snapshot()
    assert state in (old,pilot,new),'Unreviewed changes'
    if action=='verify':assert state==new
    if action=='pilot':assert state==old
    log.mkdir(exist_ok=True,mode=0o700)
    for f,raw in old.items():
        assert pin['sha'][f]==sha(raw)
        save=log/Path(f).name
        if not save.exists():save.write_bytes(raw)
        assert save.read_bytes()==raw
    target={'pilot':pilot,'apply':new,'verify':new,'rollback':old}[action]
    changed=[]
    try:
        for f in old:
            if state[f]!=target[f]:replace(f,target[f],state[f]);changed.append(f)
        if 'managed.conf'in changed:reload()
        group=small if action=='pilot' else (list(homes)if action!='rollback' else [])
        with concurrent.futures.ThreadPoolExecutor(5)as pool:failed=[d for d,r in zip(group,pool.map(check,group)) if not r]
        assert not failed,failed[:10]
        assert snapshot()==target
    except BaseException:
        for f in reversed(changed):replace(f,state[f],target[f])
        if 'managed.conf'in changed:reload()
        raise
    print(json.dumps(dict(verified=len(group),changed=changed,backup=str(log),routes=sha(target['managed.conf']))))
'''
if __name__=='__main__':
    for k in sys.argv[2:]:run(k,sys.argv[1])
