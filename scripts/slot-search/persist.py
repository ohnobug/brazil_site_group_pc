"""Attach a reversible timer to the two CMS-generated managed.conf files."""
import json,re,sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from access import remote,HOSTS
from sample import read
from watch import restore,mark
maps={'asia':'698ebf66a89d6b472dfc64cfa272debb87eae5429f68163418cabaf1a927e86e',
      'br':'15ba548c5e136c35500bc7ca6b863b712526671d64013364f39b8bd17697b0a5'}
install=r'''
import json,subprocess,hashlib,os
from pathlib import Path
def call(*args):return subprocess.check_output(args,timeout=50).decode().strip()
prefix='slot-search-20261216'
root=Path(FOLDER)
state=root.parent/'backups'/prefix
base=Path('/etc/systemd/system')
service=base/(prefix+'.service')
timer=base/(prefix+'.timer')
script=state/'watch.py'
config=state/'routes.json'
files={script:source,config:json.dumps(cfg,sort_keys=True),
service:f"""[Unit]
Description=Restore reviewed slot article includes after CMS routing updates
After=docker.service
ConditionPathExists={state}/active.json
[Service]
Type=oneshot
ExecStart=/usr/bin/python3 -I {script}
TimeoutStartSec=120
""",
timer:f"""[Unit]
Description=Check managed slot article routes
[Timer]
OnBootSec=90s
OnUnitInactiveSec=50s
AccuracySec=5s
[Install]
WantedBy=timers.target
"""}
prior={p.name:p.exists() for p in files}
for p,b in files.items():
    assert not p.is_symlink() and (not p.exists() or p.read_bytes()==b.encode()),p.name
if action=='disable':
    if timer.exists():call('systemctl','disable','--now',timer.name)
    if service.exists():call('systemctl','stop',service.name)
    for p in files:
        if p.exists():p.unlink()
    call('systemctl','daemon-reload')
else:
    assert cfg['signature']==json.loads((state/'active.json').read_text())
    assert call('docker','inspect','-f','{{.Id}}',EDGE)==cfg['container']
    for name,h in cfg['signature'].items():
        if name!='stage':assert hashlib.sha256((root/name).read_bytes()).hexdigest()==h
    if action=='enable':
        for p,b in files.items():
            if not p.exists():
                with p.open('xb') as f:f.write(b.encode())
        call('systemctl','daemon-reload')
        call('systemctl','enable','--now',timer.name)
        call('systemctl','start',service.name)
    print(call('systemctl','is-active',timer.name),call('systemctl','show',service.name,'-p','Result','-p','ExecMainStartTimestamp'))
    print('includes:',(root/'managed.conf').read_text().count('slot-search-20261216.inc;'))
print('Prior files:',prior)
'''
def run(k):
    action=sys.argv[1]
    assert action in ('enable','disable','status','test')
    s=read(k+'-config.json')['managed.conf']
    domains=set(re.findall(r'\bserver_name\s+(\S+?)[ ;]',s)) & {t['domain'] for t in read(k+'-plan.json')}
    assert len(domains)=={'br':52,'asia':100}[k] and not any('telamundo' in d for d in domains)
    for src in [s]+([read('asia-current.json')['managed.conf'].replace(mark,'')] if k=='asia' else []):
        out=restore(src,domains)
        assert out.replace(mark,'')==src and out.count(mark)==len(domains) and restore(out,domains)==out
        assert restore(out.replace(mark,'',3),domains)==out
    if action=='test':return print(k,'offline restore OK',len(domains))
    cfg=dict(edge=HOSTS[k][1],container=read(k+'-before.json')['container'],domains=sorted(domains),signature={
        '00-slot-search-20261216.conf':maps[k],'slot-search-20261216.inc':'d85b80bc6d10a7fa82ff65785d8c1b4bd9c76631654514c30a7cde87618ce35e','stage':3})
    source=Path(__file__).with_name('watch.py').read_text('utf8')
    res=remote(k,f'cfg={cfg!r}\naction={action!r}\nsource={source!r}\n'+install).decode()
    with Path(k+'-timer.log').open('a',encoding='utf8')as f:f.write(action+'\n'+res)
    print(k,res,flush=True)
if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:list(pool.map(run,sys.argv[2:] or maps))
