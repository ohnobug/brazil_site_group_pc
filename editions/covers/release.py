"""Use from editions. Only switches checked asset URLs under the existing promotions lock."""
import sys,subprocess,concurrent.futures,base64,gzip,json,hashlib,os,getpass
from pathlib import Path
out=Path(sys.argv[1]);action=sys.argv[2]
old=json.loads(Path('covers/previous.json').read_bytes())
hosts=sys.argv[3:] or list(old['gateways'])
assert action in ('stage','activate','verify','release','rollback')
assert all(h in old['gateways']for h in hosts)
third='217.216.112.216'
inv=json.loads(Path('inventory.json').read_bytes())
version=(out/'version.txt').read_text().strip()
assert version.startswith('covers-20261217-')
meta=json.loads((out/'media.json').read_bytes())
payload={p.name:p.read_bytes() for p in (out/'media').iterdir()if not p.name.startswith('32-')and p.suffix in ['.webp','.js','.css']}
hashes={k:hashlib.sha256(v).hexdigest()for k,v in payload.items()}
assert all(hashes[k+'.webp']==v['sha']for k,v in meta.items()if not k.startswith('32-'))
assert len(hashes)==901
revision=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
if action not in ('rollback','verify'):
    assert not subprocess.check_output(['git','status','--porcelain'])
    for d in inv:
        if d in old['excluded']:continue
        if action=='stage' and d not in ('merantireel.com','alokslots.com','embunreel.com','alonslots.com'):continue
        item=json.loads((out/'candidate'/(d+'.json')).read_bytes())
        assert item['version']==version and len(item['views'])==3 and not item['errors'],d
if third in hosts:
    import paramiko
    password=getpass.getpass('SSH credential (hidden): ')
def execute(host,mode):
    previous=old['gateways'][host]
    domains=[k for k,v in inv.items()if v['host']==host and k not in old['excluded']]
    folder='/opt/br-id100/conf' if host==third else '/opt/brazil-site-group/nginx'
    packet=dict(host=host,mode=mode,old=old,previous=previous,folder=folder,revision=revision,version=version,
        hashes=hashes,domains=domains,files={k:base64.b64encode(v).decode()for k,v in payload.items()} if mode=='stage' else {})
    source='globals().update('+repr(packet)+')\n'+Path('covers/edge.py').read_text(encoding='utf8')
    buf=gzip.compress(source.encode(),compresslevel=1)
    command='python3 -c "import gzip,sys;exec(gzip.decompress(sys.stdin.buffer.read()))"'
    if host==third:
        with paramiko.SSHClient()as client:
            client.load_host_keys(str(out.parent/'regional-100-2026-12-15/known_hosts'))
            client.connect(host,username='root',password=password,look_for_keys=False,allow_agent=False,timeout=25)
            _,stdout,stderr=client.exec_command(command,timeout=410)
            stdout.channel.sendall(buf);stdout.channel.shutdown_write()
            result=stdout.read()
            if stdout.channel.recv_exit_status():raise RuntimeError(stderr.read().decode()[-620:])
    else:
        result=subprocess.run(['ssh.exe','-i',str(Path.home()/'.ssh/gitee'),'-o','StrictHostKeyChecking=yes','-o','BatchMode=yes','root@'+host,command],input=buf,stdout=subprocess.PIPE,check=True,timeout=450).stdout
    data=json.loads(result)
    (out/(mode+'-'+host+'.json')).write_bytes(result)
    print(host,mode,version,data.get('passed',''),data.get('failed',[])[:5],flush=True)
    assert not data.get('failed')
def release(h):
    for mode in (['stage','activate','verify']if action=='release' else [action]):execute(h,mode)
with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(release,hosts))
