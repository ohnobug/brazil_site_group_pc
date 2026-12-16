"""Runs over a pinned SSH channel. Only managed Nginx insertions are reversible."""
import os,sys,base64,gzip,json,hashlib,re,subprocess,fcntl,tempfile,time,concurrent.futures
from pathlib import Path
checks,before=json.loads(gzip.decompress(base64.b64decode(PAYLOAD)))
active=[t for t in checks if t[2]]
targets={a[0] for a in active}
root=Path(FOLDER)
prefix='slot-search-20261216'
state=root.parent/'backups'/prefix
assert targets and not any('telamundo' in d for d in targets)
mp=root/('00-'+prefix+'.conf')
inc=root/(prefix+'.inc')
mark=' include /etc/nginx/conf.d/'+inc.name+';'
def sha(v):return hashlib.sha256(v).hexdigest()
def atomic(p,b):
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
        f.write(b)
        os.fchmod(f.fileno(),(p.stat().st_mode&0o777) if p.exists() else 0o644)
    os.replace(f.name,p)
def cmd(*args):
    s=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=35)
    if s.returncode:raise RuntimeError(s.stderr.decode()[-480:])
    return s.stdout
def lit(s):
    assert not re.search('[\r\n\\\\$]',s) and len(s.encode())<3000
    return "'"+s.replace("'","\\'")+"'"
def generate():
    keys={}
    for d,u,replacements,where,addition,*_ in active:
        fields=[(x,y) for x,y in replacements.items()]+[(where,addition+where)]
        for i,(x,y) in enumerate(fields):
            for kind,part in [('s',x),('t',y)]:
                keys.setdefault(('kw1612'+kind+str(i)),[]).append((d+u,part))
    maps='map_hash_bucket_size 256;\n'
    for k,v in sorted(keys.items()):
        maps+='map "$host$uri" $'+k+' {\n default "__unused_slot_reading_1612__";\n'
        maps+=''.join(' '+lit(t)+' '+lit(w)+';\n' for t,w in v)+'}\n'
    conf=''.join(f'sub_filter $kw1612s{i} $kw1612t{i};\n' for i in range(len(keys)//2))
    return {mp:maps.encode(),inc:conf.encode()}
def rewrite(src,desired):
    chunks=re.split(r'(?m)(?=^server\s*\{)',src.replace(mark,''))
    out=[];matched=set()
    for block in chunks:
        m=re.search(r'\bserver_name\s+([^;]+);',block)
        if m and m[1].split()[0] in desired and '# country-promotion-server' in block:
            d=m[1].split()[0]
            block,n=re.subn(r'(location /\s*\{(?:\s*include /etc/nginx/conf.d/uv-discovery-20261216/(?:links|xml)\.inc; # uv-discovery-20261216)*\s*include /etc/nginx/conf.d/promotions-20261216/[A-Z]{2}\.inc;)',lambda m:m[0]+mark,block)
            assert n==1,(d,n)
            matched.add(d)
        out.append(block)
    return ''.join(out),matched
def fetch(t):
    d,u,reps,where,addition,stats,ad,canonical,robots=t
    try:
        p=subprocess.run(['curl','--silent','--insecure','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','17','-w','\n%{http_code}','https://'+d+u],capture_output=True)
        h,_,status=p.stdout.decode('utf-8','replace').rpartition('\n')
        failures=[]
        if status!='200':failures.append(status)
        if h.count('data-slot-reading="1"')!=int(bool(reps)):failures.append('panel')
        if reps and not all(v in h for v in reps.values()):failures.append('head')
        if reps and addition not in h:failures.append('body')
        if h.count('data-website-id=')!=stats or h.count('data-country-promotion=')!=ad:failures.append('integrations')
        if re.findall('<link [^>]*canonical[^>]*>',h)!=canonical or re.findall('<meta [^>]*name="robots"[^>]*>',h)!=robots:failures.append('canonical/robots')
        if failures:return [d,u,failures]
    except Exception:return [d,u,['request']]
def verify(tasks):
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        bad=[v for v in pool.map(fetch,tasks) if v]
        if bad:
            time.sleep(1)
            retry={tuple(x[:2]) for x in bad}
            bad=[v for v in pool.map(fetch,[t for t in tasks if tuple(t[:2])in retry]) if v]
        return bad
def test():
    cmd('docker','exec',EDGE,'nginx','-t')
def reload():
    test()
    cmd('docker','exec',EDGE,'nginx','-s','reload')
    time.sleep(1.5)
def publish():
    assert cmd('docker','inspect','-f','{{.Id}}',EDGE).decode().strip()==before['container']
    if ACTION=='verify':
        problems=verify(checks)
        return dict(ok=not problems,domains=len(targets),changed=len(active),controls=len(checks)-len(active),errors=problems)
    with (root/'promotions-20261216/keeper.lock').open('a') as lk:
        fcntl.flock(lk,fcntl.LOCK_EX)
        test()
        patch=generate()
        if mp.exists() or inc.exists():
            assert mp.is_file() and inc.is_file() and state.is_dir()
            signatures=json.loads((state/'active.json').read_text())
            assert all(sha(p.read_bytes())==signatures[p.name] for p in (mp,inc)), 'Later version detected'
            assert ACTION!='rollback' or signatures[mp.name]==sha(patch[mp]),'Not the requested stage'
            assert ACTION=='rollback' or signatures['stage'] in [STAGE-1,STAGE]
        else:
            assert STAGE==1 and ACTION!='rollback'
        if ACTION=='rollback':patch={mp:None,inc:None}
        found=set()
        for p in sorted(root.glob('*.conf')):
            if p==mp:continue
            raw=p.read_bytes()
            text=raw.decode()
            original=text.replace(mark,'')
            if ACTION!='rollback' and ('# country-promotion-server' in text):
                approved={before['sha256'][p.name]}
                if p.name=='managed.conf' and 'uv_managed' in before:
                    approved.add(before['uv_managed'])
                assert sha(original.encode()) in approved,('Unrelated edits',p.name)
            new,match=rewrite(text,targets if ACTION!='rollback' else set())
            found.update(match)
            if new!=text:patch[p]=new.encode()
        if ACTION!='rollback':assert found==targets,sorted(targets-found)[:4]
        olds={p:p.read_bytes() if p.exists() else None for p in patch}
        state.mkdir(parents=True,exist_ok=True,mode=0o700)
        log=state/(str(time.time_ns())+'-'+str(STAGE)+'-'+ACTION)
        log.mkdir(mode=0o700)
        (log/'before.json').write_text(json.dumps(before))
        for p,b in olds.items():
            if b is not None:(log/p.name).write_bytes(b)
        changed=[];keep=False;loaded=False
        try:
            for p,b in patch.items():
                if b==olds[p]:continue
                assert (p.read_bytes() if p.exists() else None)==olds[p]
                if b is None:p.unlink()
                else:atomic(p,b)
                changed.append(p)
            test()
            if ACTION=='test':return dict(ok=True,planned=len(active),sites=len(targets),tested=True)
            loaded=True;reload()
            if ACTION=='apply':
                chosen=[t for t in active if t[1]=='/'][:4]+[t for t in active if t[1]!='/'][:6]+[t for t in checks if not t[2]][:4]
                bad=verify(chosen)
                if bad:return dict(ok=False,rolledBack=True,errors=bad)
                sign={p.name:sha(p.read_bytes())for p in (mp,inc)}
                sign['stage']=STAGE
                atomic(state/'active.json',json.dumps(sign).encode())
            else:
                (state/'active.json').unlink()
            keep=True
            return dict(ok=True,action=ACTION,sites=len(targets),pages=len(active),backup=str(log),changed=[p.name for p in changed])
        finally:
            if not keep:
                for p in reversed(changed):
                    assert (p.read_bytes() if p.exists() else None)==patch[p]
                    if olds[p] is None:p.unlink()
                    else:atomic(p,olds[p])
                test()
                if loaded:reload()
print(json.dumps(publish()))

