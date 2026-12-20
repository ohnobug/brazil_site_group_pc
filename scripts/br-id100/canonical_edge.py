"""Apply an exact, same-domain redirect map inside the pinned gateway."""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import re
import http.client
import subprocess
import tempfile
import time


def digest(data):
    return hashlib.sha256(data).hexdigest()


def render(data, domains, routes):
    """Keep all existing handlers. Never send unknown paths to the homepage."""
    if not domains:
        return data, None
    output = ['map "$request_method:$host:$uri" $journal_canonical_20 {', '  default "";']
    chunks = re.split(rb'(?m)(?=^server\s*\{)', data)
    found = {d: 0 for d in domains}
    for d in sorted(domains):
        assert re.fullmatch(r'[a-z]+\.com', d)
        for path in sorted(routes[d]):
            assert re.fullmatch(r'/(?:[-a-z0-9]+/){1,2}', path)
            for host in (d, 'www.' + d):
                for method in ('GET', 'HEAD'):
                    output.append(f'  "{method}:{host}:{path[:-1]}" https://{d}{path};')
    output.append('}\n')
    for i, block in enumerate(chunks):
        match = re.search(rb'\bserver_name\s+([^;]+);', block)
        if not match:
            continue
        d = match[1].split()[0].decode()
        if d not in found:
            continue
        assert match[1].decode().split() == [d, 'www.' + d]
        mark = b'location / {'
        assert block.count(mark) == 1 and b'$journal_canonical_20' not in block
        chunks[i] = block.replace(mark, mark + b'\n  if ($journal_canonical_20) { return 301 $journal_canonical_20$is_args$args; }')
        found[d] += 1
    assert all(n == 2 for n in found.values())
    return b''.join(chunks), '\n'.join(output).encode()


def atomic(path, data):
    assert not path.is_symlink()
    if data is None:
        if path.exists():
            path.unlink()
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        os.fchmod(f.fileno(), path.stat().st_mode & 0o777 if path.exists() else 0o644)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)


def fetch(host, url, method='GET'):
    # Use the local HTTP listener with the same HTTPS forwarding header as the CDN.
    client = http.client.HTTPConnection('127.0.0.1', 80, timeout=18)
    try:
        client.request(method, url, headers={'Host':host, 'X-Forwarded-Proto':'https', 'User-Agent':'SiteOwner-LinkCheck/1.0'})
        res = client.getresponse()
        return res.status, res.getheader('Location'), res.read().decode('utf8','replace')
    finally:
        client.close()


def parallel(fn, args):
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        return list(pool.map(fn, args))


def run(pin, routes, mode, revision):
    import fcntl
    root = Path('/opt/br-id100')
    edge = 'br-id100-edge'
    config = root/'conf'
    sites = config/'sites.conf'
    mapping = config/'07-journal-canonical-20261220.conf'
    backup = root/'backups'/'journal-canonical-20261220'
    pilot = {'araraemjogo.com', 'spincempaka.com'}
    assert len(routes) == 100 and sorted(routes) == pin['domains']
    assert digest((root/'domains.txt').read_bytes()) == pin['shaDomains']
    assert re.fullmatch('[0-9a-f]{40}', revision)
    cont = json.loads(subprocess.check_output(['docker','inspect',edge]))[0]
    assert cont['Id']==pin['id'] and cont['Image']==pin['imageId'] and cont['State']['Running']
    lock = (root/'.journal-canonical.lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    src = sites.read_bytes()
    previous_map = mapping.read_bytes() if mapping.exists() else None
    original = (backup/'sites.conf').read_bytes() if (backup/'sites.conf').exists() else src
    assert digest(original) == pin['sha']['sites.conf']
    states = {'original':(original,None),'pilot':render(original,pilot,routes),'all':render(original,set(routes),routes)}
    current = next((k for k,v in states.items() if v==(src, previous_map)),None)
    assert current, 'Live config has changed. Never restore across another release.'
    target = {'check':current,'pilot':'pilot','all':'all','verify':current,'rollback':'original'}[mode]
    if mode=='pilot':
        assert current=='original'
    if mode=='all':
        assert current=='pilot'
    hosts = sorted(pilot if target=='pilot' else routes)
    def page(d):
        status,_,text=fetch(d,'/sitemap.xml')
        assert status==200, (d,status)
        actual = re.findall(r'<loc>([^<]+)</loc>',text)
        expected = ['https://'+d+u for u in ['/']+routes[d]]
        assert sorted(actual)==sorted(expected), (d,'sitemap changed')
        assert fetch(d,'/')[0]==200, d
        return len(actual)-1
    total = sum(parallel(page,hosts)) if mode!='rollback' else sum(map(len,routes.values()))
    def validate(item):
        d,u = item
        result,_,body = fetch(d,u)
        assert result==200 and 'href="https://'+d+u+'"' in body and 'rel="canonical"' in body, (d,u,result)
    if mode in ('check','pilot','all','verify'):
        parallel(validate,[(d,u)for d in hosts for u in routes[d]])
    def test(d):
        for n,u in enumerate(routes[d]):
            st,where,_ = fetch(d,u[:-1]+'?lang=a&b=2')
            if target=='original':
                assert st==404, (d,u,st)
            else:
                assert st==301 and where=='https://'+d+u+'?lang=a&b=2', (d,u,st,where)
            if n==0:
                assert fetch(d,u[:-1],'HEAD')[0]==st
                if target!='original':
                    assert fetch('www.'+d,u[:-1])[1]=='https://'+d+u
        assert fetch(d,'/missing-journal-path-20261220')[0]==404
        assert fetch(d,'/robots.txt')[0]==200
    def nginx(*args):
        cmd = subprocess.run(['docker','exec',edge,'nginx',*args],capture_output=True,timeout=40)
        if cmd.returncode:
            raise RuntimeError(cmd.stderr.decode()[-400:])
    def refresh():
        nginx('-t')
        nginx('-s','reload')
        time.sleep(2)
    if mode=='rollback':
        assert current in ('all','pilot')
        atomic(sites,original)
        try:
            atomic(mapping,None)
            refresh()
        except Exception:
            atomic(mapping,previous_map)
            atomic(sites,src)
            refresh()
            raise
    elif current != target:
        backup.mkdir(exist_ok=True,parents=True)
        if not (backup/'sites.conf').exists():
            atomic(backup/'sites.conf',src)
            atomic(backup/'before.json',json.dumps(pin).encode())
        assert sites.read_bytes()==src and (mapping.read_bytes() if mapping.exists() else None)==previous_map
        updated, new_map = states[target]
        try:
            if new_map is not None:
                atomic(mapping,new_map)
            atomic(sites,updated)
            if new_map is None:
                atomic(mapping,None)
            refresh()
            parallel(test,hosts)
            parallel(page,hosts)
        except Exception:
            assert sites.read_bytes() in (src,updated)
            assert (mapping.read_bytes() if mapping.exists() else None) in (new_map,previous_map)
            atomic(sites,src)
            atomic(mapping,previous_map)
            refresh()
            raise
    else:
        nginx('-t')
        parallel(test,hosts)
    result = dict(revision=revision,mode=mode,previous=current,state=target,hosts=len(hosts),routes=total,
                  sitesHash=digest(sites.read_bytes()),mapHash=digest(mapping.read_bytes())if mapping.exists()else None,
                  backup=str(backup),edge=cont['Id'])
    if current!=target:
        atomic(backup/(mode+'-'+revision+'.json'),json.dumps(result).encode())
    print(json.dumps(result))
