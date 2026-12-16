"""Run in the private release directory. Repair missing includes only in managed.conf."""
from pathlib import Path
import hashlib,json,os,re,subprocess,tempfile
state=Path(__file__).resolve().parent
root=state.parents[1]/'nginx'
mark=' include /etc/nginx/conf.d/slot-search-20261216.inc;'
def restore(text,domains):
    chunks=re.split(r'(?m)(?=^server\s*\{)',text)
    seen=set()
    for i,block in enumerate(chunks):
        m=re.search(r'\bserver_name\s+([^;]+);',block)
        if not m or m[1].split()[0] not in domains or '# country-promotion-server' not in block:continue
        d=m[1].split()[0]
        if d in seen:raise ValueError('Duplicate upstream '+d)
        seen.add(d)
        if mark in block:continue
        loc=r'(location /\s*\{(?:\s*include /etc/nginx/conf.d/uv-discovery-20261216/(?:links|xml)\.inc; # uv-discovery-20261216)*\s*include /etc/nginx/conf.d/promotions-20261216/[A-Z]{2}\.inc;)'
        updated,n=re.subn(loc,lambda m:m[0]+mark,block)
        if n==1:chunks[i]=updated
    return ''.join(chunks)
def cmd(*args):
    return subprocess.check_output(args,timeout=18).decode().strip()
def replace(p,old,new):
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
        f.write(new)
        os.fchmod(f.fileno(),p.stat().st_mode & 0o777)
    if p.read_bytes()!=old:
        os.unlink(f.name)
        raise RuntimeError('Concurrent change')
    os.replace(f.name,p)
def repair():
    import fcntl
    cfg=json.loads((state/'routes.json').read_text())
    p=root/'managed.conf'
    with (root/'promotions-20261216/keeper.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        active=state/'active.json'
        if not active.exists() or json.loads(active.read_text())!=cfg['signature']:return
        old=p.read_bytes()
        new=restore(old.decode(),set(cfg['domains'])).encode()
        if old==new:return
        edge=cfg['edge']
        if cmd('docker','inspect','-f','{{.Id}}',edge)!=cfg['container']:raise RuntimeError('Gateway changed')
        for name,key in cfg['signature'].items():
            if name!='stage' and hashlib.sha256((root/name).read_bytes()).hexdigest()!=key:
                raise RuntimeError('Release changed')
        nginx=['docker','exec',edge,'nginx']
        cmd(*nginx,'-t')
        replace(p,old,new)
        try:
            cmd(*nginx,'-t')
            if p.read_bytes()!=new:raise RuntimeError('Concurrent change')
            cmd(*nginx,'-s','reload')
            print('Restored',new.count(mark.encode())-old.count(mark.encode()),'routes')
        except Exception:
            if p.read_bytes()==new:replace(p,new,old)
            raise
if __name__=='__main__':repair()
