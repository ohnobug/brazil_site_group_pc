"""Check a candidate against the origin, then merge only the marked includes."""
import concurrent.futures
import fcntl
import hashlib
import os
import re
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
from build import ROOT, PREFIX, GUIDES, ARUNA, TRACKER, Path, json, build

EDGE = 'brazil-site-group-production-nginx-1'
BASE = Path('/opt/brazil-site-group/nginx')
CONFIG = BASE / 'managed.conf'
FOLDER = BASE / Path(PREFIX).name
CHECKS = json.loads((ROOT / 'checks.json').read_text())
assert set(CHECKS) == set(GUIDES)
MARK = ' # uv-discovery-20261216\n'


def run(*args):
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT, timeout=60)


def edit(text, remove=False):
    # Strip only our own include lines before regenerating them.
    clean = ''.join(l for l in text.splitlines(keepends=True) if not
                    (l.endswith(MARK) and l.strip().startswith('include '+PREFIX+'/')))
    if remove:
        return clean
    seen = set()

    def part(match):
        block = match[0]
        name = re.search(r'\bserver_name\s+([^;]+);', block)
        if not name or name[1] not in GUIDES or 'listen 443 ssl;' not in block:
            return block
        host = name[1]
        assert host not in seen and block.count('location / {') == 1
        seen.add(host)
        point = 'location / {\n'
        assert point in block and 'proxy_pass http://$upstream;' in block
        add = '        include '+PREFIX+'/links.inc;'+MARK
        if host == ARUNA:
            add += '        include '+PREFIX+'/xml.inc;'+MARK
            block = block.replace(point, 'include '+PREFIX+'/aruna.inc;'+MARK+'    '+point)
        return block.replace(point, point + add)

    updated = re.sub(r'(?ms)^server\s*\{.*?^\}', part, clean)
    assert seen == set(GUIDES), set(GUIDES)-seen
    return 'include '+PREFIX+'/maps.inc;'+MARK + updated


def fetch(addr, host, path):
    return run('curl','-fsS','--max-time','14','--resolve',host+':443:'+addr,
               '-A','SiteOwner-LinkCheck/1.0','https://'+host+path)


def verify(addr):
    def check(h):
        page = fetch(addr, h, CHECKS[h])
        assert page.count('data-archive-reading') == 1 and 'country-promotion' in page, (h, 'reading', len(page))
        for path in GUIDES[h]:
            assert 'href="'+path+'"' in page
            doc = fetch(addr,h,path)
            assert '<title>' in doc and 'https://'+h+path in doc and 'noindex' not in doc.lower(), (h,path,'index')
            if h == ARUNA:
                assert TRACKER in doc and 'country-promotion' in doc
        urls = [n.text for n in ET.fromstring(fetch(addr,h,'/sitemap.xml')).findall('{*}url/{*}loc')]
        assert all('https://'+h+p in urls for p in GUIDES[h]), (h,'sitemap')
        return h,len(urls)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        print('verified',dict(pool.map(check, CHECKS)),flush=True)


def atomic(data):
    with tempfile.NamedTemporaryFile(dir=BASE, delete=False) as f:
        f.write(data)
        os.fchmod(f.fileno(), CONFIG.stat().st_mode & 0o777)
    os.replace(f.name, CONFIG)


def test_preview(candidate):
    # A separate unexposed gateway uses the same image, certificates and upstream network.
    preview = ROOT / 'preview.conf'
    preview.write_bytes(candidate)
    image = run('docker','inspect','-f','{{.Image}}',EDGE).strip()
    cid = run('docker','run','-d','--network','brazil-production',
              '--entrypoint','nginx','-v',str(BASE)+':/etc/nginx/conf.d:ro',
              '-v',str(preview)+':/etc/nginx/conf.d/managed.conf:ro',
              '-v','/opt/brazil-site-group/certs:/etc/letsencrypt:ro',
              image,'-g','daemon off;').strip()
    assert re.fullmatch('[0-9a-f]{64}',cid)
    try:
        time.sleep(2)
        if run('docker','inspect','-f','{{.State.Running}}',cid).strip()!='true':
            raise RuntimeError(run('docker','logs','--tail','6',cid))
        addr=run('docker','inspect','-f','{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}',cid).strip()
        assert addr and addr!='127.0.0.1'
        verify(addr)
    finally:
        run('docker','rm','-f',cid)


def main(action):
    if action=='verify':
        return verify('127.0.0.1')
    assert action in ('preview','apply','rollback')
    if action=='preview':
        assert MARK not in CONFIG.read_text()
        build(FOLDER)
        FOLDER.chmod(0o755)
        for f in FOLDER.iterdir():
            f.chmod(0o644)
        candidate = edit(CONFIG.read_text())
        assert edit(candidate)==candidate and edit(candidate,True)==CONFIG.read_text()
        test_preview(candidate.encode())
        (ROOT/'verified.sha').write_text(signature(candidate.encode()))
        return
    with (BASE/'promotions-20261216/keeper.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        before=CONFIG.read_bytes()
        after=edit(before.decode(),action=='rollback').encode()
        if before==after:
            return
        if action=='apply':
            assert (ROOT/'verified.sha').read_text()==signature(after)
            assert edit(after.decode(),True).encode()==before
            versions=run('docker','ps','--format','{{.Names}} {{.Image}}').splitlines()
            names=[v.split()[0] for v in versions if v.split()[0] in (EDGE,'brazil-site-group-production-pc-1') or v.startswith(('lt16-','lt50-')) and any('-'+h.split('.')[0]+'-' in v for h in GUIDES)]
            images=run('docker','inspect','-f','{{.Name}} {{.Config.Image}} {{.Image}}',*names)
            (ROOT/'before.json').write_text(json.dumps(dict(images=images,managed=hashlib.sha256(before).hexdigest()),indent=2))
        assert CONFIG.read_bytes()==before
        atomic(after)
        try:
            run('docker','exec',EDGE,'nginx','-t')
            run('docker','exec',EDGE,'nginx','-s','reload')
            time.sleep(2)
            if action=='apply':
                verify('127.0.0.1')
        except Exception:
            if CONFIG.read_bytes()==after:
                atomic(before)
                run('docker','exec',EDGE,'nginx','-s','reload')
            raise


def signature(conf):
    digest=hashlib.sha256(conf)
    for path in sorted(FOLDER.iterdir()):
        digest.update(path.read_bytes())
    return digest.hexdigest()


if __name__=='__main__':
    main(sys.argv[1])
