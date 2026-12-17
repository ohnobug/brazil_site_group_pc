from pathlib import Path
import hashlib,sys,json,subprocess,base64,concurrent.futures,getpass,gzip
out=Path(sys.argv[1]);mode=sys.argv[2]
config=json.loads(Path('lead/scope.json').read_bytes())
inv=json.loads(Path('inventory.json').read_bytes())
hosts=sys.argv[3:] or list(config['hosts'])
third='217.216.112.216'
if third in hosts:
    import paramiko
    passwd=getpass.getpass('SSH credential (hidden): ')
def connect(host,data):
    cmd='python3 -c "import gzip,sys;exec(gzip.decompress(sys.stdin.buffer.read()))"'
    content=gzip.compress(data.encode(),compresslevel=1)
    if host==third:
        with paramiko.SSHClient()as c:
            c.load_host_keys(str(out.parent/'regional-100-2026-12-15/known_hosts'))
            c.connect(host,username='root',password=passwd,allow_agent=False,look_for_keys=False,timeout=22)
            _,stdout,stderr=c.exec_command(cmd,timeout=1500)
            stdout.channel.sendall(content);stdout.channel.shutdown_write()
            yield from stdout
            if stdout.channel.recv_exit_status()!=0:raise RuntimeError(stderr.read().decode()[-720:])
    else:
        with subprocess.Popen(['ssh.exe','-i',str(Path.home()/'.ssh/gitee'),'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@'+host,cmd],stdin=subprocess.PIPE,stdout=subprocess.PIPE)as c:
            c.stdin.write(content);c.stdin.close()
            for line in c.stdout:yield line.decode()
            if c.wait():raise RuntimeError(host)
def one(host):
    items=[d for d,a in inv.items()if a['host']==host]
    folder=out/mode;folder.mkdir(parents=True,exist_ok=True)
    def reading(rollback=False):
        c=config['hosts'][host]
        payload=dict(host=host,edge=c['edge'],container=c['container'],before=config['reading_maps'][host],version=(out/'version.txt').read_text().strip(),rollback=rollback,
                     revision=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),folder='/opt/br-id100/conf' if host==third else '/opt/brazil-site-group/nginx')
        program='globals().update('+repr(payload)+')'+chr(10)+Path('lead/reading.py').read_text(encoding='utf8')
        record=json.loads(''.join(connect(host,program)))
        (out/(('restore-' if rollback else '')+'reading-'+host+'.json')).write_text(json.dumps(record))
        print(host,'reading',record['credits'],record['pages'],flush=True)
    if mode=='reading':
        reading();return
    if mode=='rollback' and host in config.get('reading_maps',{}):reading(True)
    if mode in ('stage','activate','verify','rollback','publish','release'):
        version=(out/'version.txt').read_text().strip()
        names=['site.css','site.js']+[p.name for p in Path('lead/assets').glob('*.webp')]
        media={name:(out/'media'/name).read_bytes()for name in names}
        probes=[]
        if host=='216.128.173.106':probes=[('alunslot.com','/','bet44k.com.br'),('alonslots.com','/games/dragon-hatch-2','148betbet.com.br')]
        if host=='46.250.237.49':probes=[('betkencana.com','/permainan/midas-fortune','vodkapg.com.br')]
        revision=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
        for op in (['stage','activate','verify'] if mode in ('publish','release') else [mode]):
            packet=dict(folder='/opt/br-id100/conf' if host==third else '/opt/brazil-site-group/nginx',host=host,version=version,previous=config['hosts'][host],mode=op,revision=revision,
                old=dict(home='editions-20261217-62a8ba71eb',excluded=config['excluded']),probes=probes,
                patterns=json.loads((out/'patterns.json').read_bytes())[host],domains=[d for d in items if d not in config['excluded']],
                files={n:base64.b64encode(b).decode()for n,b in media.items()} if op=='stage'else {},hashes={n:hashlib.sha256(b).hexdigest() for n,b in media.items()})
            program='globals().update('+repr(packet)+')\n'+Path('lead/edge.py').read_text(encoding='utf8')
            record=json.loads(''.join(connect(host,program)))
            (out/(op+'-'+host+'.json')).write_text(json.dumps(record,indent=2))
            print(host,op,version,record.get('passed',''),record.get('failed',[])[:5],flush=True)
            assert not record.get('failed')
        if mode!='release':return
        if host in config.get('reading_maps',{}):reading()
        folder=out/'crawl-after';folder.mkdir(exist_ok=True)
    if mode.startswith('crawl') or mode=='release':
        if folder.name=='crawl-after':items=[d for d in items if d not in ('brasilgiro.com','mapadosslots.com.br')]
        if mode=='crawl-verify-br':items=[d for d in items if inv[d]['country']=='巴西' and d not in ('brasilgiro.com','mapadosslots.com.br') and any(x[1] in ['pgsoft.com','pragmaticplay.com'] for x in json.loads((out/'crawl-after'/(d+'.json')).read_bytes())['links'])]
        if mode.startswith('crawl-large'):items=[d for d in items if d in ('mapadosslots.com.br','brasilgiro.com')]
        items=[d for d in items if not (folder/(d+'.json')).exists()]
        if not items:return
        items=sorted(items,key=lambda d:0 if d in ['brasilgiro.com','jogonova.com.br','cinetelaviva.com.br','betkencana.com','agilaslots.com','jogosradar.com']else 1)
        packet=dict(domains=items,allowed=['s6w5.zh1-j9.com','e1x3g6k1.com','f3u7c7k8.com','y6s7.z9z4l8s8.com'])
        program='globals().update('+repr(packet)+')\n'+Path('lead/crawl.py').read_text(encoding='utf8')
        for i,line in enumerate(connect(host,program)):
            row=json.loads(line);d=row['domain'];assert d in items
            (folder/(d+'.json')).write_text(line,encoding='utf8')
            if i%50==0:print(host,i+1,d,row['pages'],row['failCount'],flush=True)
    else:
        raise ValueError(mode)
with concurrent.futures.ThreadPoolExecutor(3)as pool:list(pool.map(one,hosts))
