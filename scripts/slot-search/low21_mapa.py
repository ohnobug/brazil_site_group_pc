"""Protect only the anonymous, unparameterized Mapa homepage. No other response is cacheable."""
from pathlib import Path
import json,subprocess,sys
from access import remote
HERE=Path(__file__).parent
edge=r'''
import subprocess,fcntl,time,tempfile,hashlib,os,json,re
from pathlib import Path
root=Path(FOLDER)
f=root/'managed.conf'
cache=root/'10-mapa-anonymous-20261221.conf'
backup=root.parent/'backups'/'low-uv-repair-20261221'/'mapa-before-cache.conf'
sha=lambda b:hashlib.sha256(b).hexdigest()
def run(*cmd):return subprocess.check_output(cmd,timeout=35,stderr=subprocess.STDOUT)
def put(f,b):
    assert not f.is_symlink()
    if b is None:
        if f.exists():f.unlink()
        return
    with tempfile.NamedTemporaryFile(dir=f.parent,delete=False)as t:
        t.write(b)
        os.fchmod(t.fileno(),0o644 if f!=backup else 0o600)
    os.replace(t.name,f)
def reload():
    try:
        run('docker','exec',EDGE,'nginx','-t')
        run('docker','exec',EDGE,'nginx','-s','reload')
    except subprocess.CalledProcessError as e:raise RuntimeError(e.output[-420:])
    time.sleep(2)
def fetch(q='',*headers):
    domain='mapadosslots.com.br'
    start=time.monotonic()
    b=run('curl','--noproxy','*','-ksS','--max-time','27','--resolve',domain+':443:127.0.0.1','-D','-',*headers,'https://'+domain+'/'+q)
    meta,body=b.split(b'\r\n\r\n',1)
    state=re.search(rb'(?im)^x-mapa-cache:\s*(\w+)',meta)
    status=int(meta.split()[1])
    return dict(status=status,ms=round((time.monotonic()-start)*1000),state=state[1].decode()if state else '',match=sha(body)==pin['home'],cookie=b'set-cookie:'in meta.lower())
settings=b"""# Anonymous HTML for this single host. Upstream sends no-store for all views.
proxy_cache_path /var/cache/nginx/mapa21 keys_zone=mapa21:1m levels=1:2 max_size=12m inactive=1h use_temp_path=off;
map "$request_method|$host|$request_uri|$http_authorization|$http_cookie|$http_range" $mapa21_skip {
    default 1;
    "GET|mapadosslots.com.br|/|||" 0;
    "HEAD|mapadosslots.com.br|/|||" 0;
}
"""
directives=b"""
        # No auth, cookies, query, range or paths other than / are admitted.
        proxy_cache mapa21;
        proxy_cache_key "mapa21/public/home/v1";
        proxy_cache_bypass $mapa21_skip;
        proxy_no_cache $mapa21_skip $upstream_http_set_cookie;
        proxy_ignore_headers Cache-Control Expires;
        proxy_cache_valid 200 90s;
        proxy_cache_lock on;
        proxy_cache_lock_timeout 14s;
        proxy_cache_lock_age 14s;
        proxy_cache_background_update on;
        proxy_cache_use_stale updating error timeout http_500 http_502 http_503 http_504;
        add_header X-Mapa-Cache $upstream_cache_status always;
"""
assert mode in ('apply','verify','rollback')
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    current=json.loads(run('docker','inspect',EDGE))[0]
    assert current['Id']==pin['edge']['id'] and current['Image']==pin['edge']['imageId']
    assert pin['pc'][3]in run('docker','ps','--no-trunc','-q').decode().split()
    assert sha((root/'09-low-uv-repair-20261221.conf').read_bytes())==pin['mapconfig']
    old=f.read_bytes()
    existing=cache.read_bytes()if cache.exists()else None
    if not backup.exists():
        assert mode=='apply'and sha(old)==pin['prior'] and not existing
        put(backup,old)
    original=backup.read_bytes()
    assert sha(original)==pin['prior']
    pos=[m.start()for m in re.finditer(rb'server_name mapadosslots\.com\.br;',original)]
    assert len(pos)==2
    start=original.index(b'location / {',pos[1])
    end=original.index(b'}',start)+1
    loc=original[start:end]
    assert b'proxy_pass http://$upstream;'in loc and b'pc:3000;'in loc and b'server_name'not in loc and b'BR.inc' in loc
    new=original[:start]+b'location = / {'+directives+loc[len(b'location / {'):]+b'\n    '+original[start:]
    if mode=='apply':assert old==original and existing is None
    else:assert old==new and existing==settings
    probes=[]
    try:
        if mode=='apply':
            put(cache,settings);put(f,new);reload()
        if mode=='rollback':
            put(f,original);put(cache,None);reload()
            assert sha(f.read_bytes())==pin['prior']
        else:
            for i in range(4):
                r=fetch();probes.append(r)
                if r['status']==200 and r['state']=='HIT':break
                time.sleep(1)
            assert r['state']=='HIT'and r['match']and not r['cookie'],probes
            for a in [('?layoutcheck=21',),('','-H','Cookie: layoutcheck=21')]:
                q=fetch(*a);probes.append(q)
                assert q['state']=='BYPASS',q
            assert (f.read_bytes(),cache.read_bytes())==(new,settings)
    except BaseException:
        if mode!='verify':
            put(f,old);put(cache,existing);reload()
        raise
print(json.dumps(dict(probes=probes,managed=sha(f.read_bytes()),cache=sha(settings)if cache.exists()else None,backup=str(backup),revision=revision)))
'''
if __name__=='__main__':
    mode=sys.argv[1];rev=subprocess.check_output(['git','rev-parse','HEAD'],cwd=HERE).decode().strip()
    pin=json.loads((HERE/'low21-mapa-before.json').read_bytes())
    raw=remote('asia','pin='+repr(pin)+'\nrevision='+repr(rev)+'\nmode='+repr(mode)+'\n'+edge)
    Path('mapa-'+mode+'.json').write_bytes(raw)
    print(json.loads(raw)['probes'])
