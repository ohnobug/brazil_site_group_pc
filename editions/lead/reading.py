# Operate separately from the regular campaign include so a later edit to either
# file cannot be silently overwritten in a rollback.
from pathlib import Path
import hashlib,subprocess,fcntl,os,re,json,time,concurrent.futures
root=Path(folder)
path=root/'02-br-leituras-20261217.conf'
backup=root.parent/'backups'/version
saved=backup/path.name
def sha(b):return hashlib.sha256(b).hexdigest()
def install(buf):
    tmp=path.with_suffix('.pending')
    tmp.write_bytes(buf);tmp.chmod(0o644);os.replace(tmp,path)
    for args in [['-t'],['-s','reload']]:
        subprocess.run(['docker','exec',edge,'nginx',*args],check=True,capture_output=True)
    time.sleep(1)
def verify(v):
    h,uri=v
    b=subprocess.check_output(['curl','--noproxy','*','--max-time','20','-fsS','--resolve',h+':443:127.0.0.1','https://'+h+uri])
    return b.count((version+'/site.js').encode())==1 and not re.search(rb'href="https://www\.(pgsoft|pragmaticplay)\.com/',b)
with (root/'promotions-20261216/keeper.lock').open('a')as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    assert subprocess.check_output(['docker','inspect','-f','{{.Id}}',edge]).decode().strip()==container
    live=path.read_bytes()
    if not saved.exists():
        assert sha(live)==before and not rollback
        saved.write_bytes(live);saved.chmod(0o600)
    orig=saved.read_bytes()
    assert sha(orig)==before
    new,n=re.subn(rb'<a style="color:inherit;text-decoration:underline" href="https://www\.(?:pgsoft|pragmaticplay)\.com/[^"]+">([^<]+)</a>',rb'<span>\1</span>',orig)
    assert n>0 and not re.search(rb'href="https://www\.(pgsoft|pragmaticplay)\.com/',new)
    assert live in (orig,new)
    dest=orig if rollback else new
    checks=re.findall(r"^\s*'([^/']+)(/[^']+)' '</article>';",orig.decode(),re.M)
    assert checks
    try:
        if dest!=live:install(dest)
        if not rollback:
            with concurrent.futures.ThreadPoolExecutor(4)as pool:
                failed=[v for v,ok in zip(checks,pool.map(verify,checks))if not ok]
            assert not failed,failed[:2]
    except BaseException:
        if dest!=live:install(live)
        raise
    result=dict(host=host,revision=revision,version=version,prior=before,installed=sha(dest),credits=n,pages=len(checks),rollback=rollback)
    (backup/('reading-rollback.json'if rollback else 'reading.json')).write_text(json.dumps(result))
    print(json.dumps(result))
