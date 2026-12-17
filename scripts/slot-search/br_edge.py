"""Remote scoped Nginx release. Payload contains only selected domains and local HTML."""
import base64,gzip,os,fcntl,hashlib,json,re,subprocess,time,tempfile,concurrent.futures,html
from pathlib import Path
rows,before=json.loads(gzip.decompress(base64.b64decode(DATA)))
root=Path(FOLDER)
tag='br-leituras-20261217'
state=root.parent/'backups'/tag
include=root/'promotions-20261216/BR.inc'
routes=root/'regional140.conf'
mp=root/('02-'+tag+'.conf')
inc=root/(tag+'.inc')
mark='include /etc/nginx/conf.d/'+tag+'.inc; # '+tag
def digest(b):return hashlib.sha256(b).hexdigest()
def cmd(*a):return subprocess.check_output(a,timeout=35).decode().strip()
def atomic(p,b):
    if b is None:p.unlink();return
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False)as f:
        f.write(b);os.fchmod(f.fileno(),0o644)
    os.replace(f.name,p)
def cur(p):return p.read_bytes() if p.exists() else None
def nginx(*args):cmd('docker','exec',EDGE,'nginx',*args)
def reload():
    nginx('-t');nginx('-s','reload');time.sleep(1.6)
def quoted(s):
    assert len(s.encode())<3200 and not re.search(r'[\n\r\\$]',s)
    return "'"+s.replace("'","\\'")+"'"
def create(entries):
    fields={}
    groups={}
    for a in entries:
        d,u=a['d'],a['u']
        assert re.fullmatch('[a-z0-9.-]+',d)and re.fullmatch('/[a-z0-9/.-]+',u) and 'telamundo' not in d
        groups.setdefault(d,[]).append(a)
        if not a['new']:fields[d+u]=[a['where'],a['content']+a['where']]
        else:
            fields[d+'/sitemap.xml']=['</urlset>',f'<url><loc>https://{d}{u}</loc></url></urlset>']
    for d,b in groups.items():
        links=''.join('<li style="display:list-item;margin:.55em 0"><a style="display:inline;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:.2em" href="'+x['u']+'">'+html.escape(x['anchor'])+'</a></li>' for x in b)
        box='<nav aria-label="Leituras em destaque" data-guia-br="indice" style="display:block;grid-column:1/-1;box-sizing:border-box;text-align:left;max-width:68ch;width:92%;line-height:1.6;margin:2em auto;padding:1.25em 0;border-top:1px solid currentColor;overflow-wrap:anywhere"><strong style="font:inherit;font-weight:700">Leituras em destaque</strong><ul style="display:block;padding:0 0 0 1.3em;margin:.5em 0">'+links+'</ul></nav>'
        fields[d+'/']=['<footer',box+'<footer']
    out=''
    for i in (0,1):
        out+='map "$host$uri" $leituras17_'+str(i)+' {\n default "__br_leituras_inactive_17__";\n'
        out+=''.join(' '+quoted(k)+' '+quoted(v[i])+';\n'for k,v in fields.items())+'}\n'
    return out.encode()
def patch_routes(src,posts):
    start='# '+tag+' begin';end='# '+tag+' end'
    stripped=re.sub(r'(?ms)^    '+re.escape(start)+r'\n.*?^    '+re.escape(end)+r'\n','',src)
    assert tag not in stripped
    chunks=re.split('(?m)(?=^server\\s*\\{)',stripped)
    seen=set()
    for i,block in enumerate(chunks):
        m=re.search(r'\bserver_name\s+([^; ]+);',block)
        if not m or m[1]not in posts or 'listen 443' not in block:continue
        d=m[1];a=posts[d];u=a['u']
        assert u not in block and 'BR-server.inc;'in block and block.count('    location / {')==1
        content=f'''    {start}
    location = {u} {{
        root /etc/nginx/conf.d/{tag}/{d};
        default_type text/html;
        charset utf-8;
        add_header X-Content-Type-Options nosniff;
    }}
    {end}
'''
        chunks[i]=block.replace('    location / {',content+'    location / {')
        seen.add(d)
    assert seen==set(posts)
    return ''.join(chunks)
def get(t):
    d,u,typ,expect,w,count=t
    p=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','15','-w','\n%{http_code}','https://'+d+u],capture_output=True)
    h,_,status=p.stdout.decode('utf8','replace').rpartition('\n')
    errs=[]
    if status!='200':errs.append(status)
    if typ=='xml':
        if h.count(expect)!=1 or '</urlset>'not in h:errs.append('sitemap')
    elif typ=='control':
        if 'data-guia-br="' in h:errs.append('control')
    else:
        if h.count('data-guia-br="'+typ+'"')!=1:errs.append('section')
        if not all(x in h for x in expect):errs.append('content')
        if typ!='indice':
            if 'noindex' in h[:2000]or h.count('<h1')!=1 or 'href="https://'+d+u+'"' not in h[:4000]:errs.append('head')
            if h.count('data-website-id=')!=count:errs.append('analytics')
        if h.count('data-country-promotion=')!=1:errs.append('ads')
    if errs:return [d,u,errs]
def tests():
    tasks=[];home={}
    for a in rows:
        d,u=a['d'],a['u'];home.setdefault(d,[]).append('href="'+u+'"')
        if a['new']:
            tasks.extend([(d,u,'novo',[html.escape(a['anchor']),'Fontes consultadas'],None,1),(d,'/sitemap.xml','xml','https://'+d+u+'</loc>',None,None)])
        else:tasks.append((d,u,'ampliado',[a['content']],None,a['original']))
    tasks.extend((d,'/','indice',urls,None,None)for d,urls in home.items())
    tasks.extend((d,u,'control','',None,None)for d,u in before['controls'])
    with concurrent.futures.ThreadPoolExecutor(5)as pool:
        bad=[x for x in pool.map(get,tasks)if x]
    return dict(ok=not bad,checks=len(tasks),errors=bad[:16])
def deploy():
    assert cmd('docker','inspect','-f','{{.Id}}',EDGE)==before['container']
    if ACTION=='verify':return tests()
    with (root/'promotions-20261216/keeper.lock').open('a')as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        nginx('-t')
        state.mkdir(parents=True,exist_ok=True,mode=0o700)
        active=state/'active.json'
        existing=json.loads(active.read_text())if active.exists()else None
        oldinc=include.read_text()
        assert 'country-promotion' in oldinc and 'sub_filter' in oldinc
        if existing:
            assert existing['map']==digest(cur(mp)) and existing['inc']==digest(cur(inc))
            assert oldinc.count(mark)==1
            assert STAGE in [existing['stage'],existing['stage']+1] or ACTION=='rollback'
            if routes.exists():assert digest(cur(routes))==existing['routes'],'Route changed since publication'
        else:
            assert not mp.exists()and not inc.exists()and mark not in oldinc and STAGE==1 and ACTION=='apply'
            if routes.exists():assert digest(cur(routes))==before['sha256'][routes.name]
        off=ACTION=='rollback'
        if off:assert existing and existing['map']==digest(create(rows))
        body=oldinc.replace('\n'+mark+'\n','')
        changes={mp:None if off else create(rows),inc:None if off else b'sub_filter_types application/xml text/xml;\nsub_filter $leituras17_0 $leituras17_1;\n',include:(body if off else body+'\n'+mark+'\n').encode()}
        posts={a['d']:a for a in rows if a['new']}
        if routes.exists():
            changes[routes]=patch_routes(routes.read_text(),{} if off else posts).encode()
        for d,a in posts.items():
            assert re.fullmatch('/leituras/[a-z0-9-]+\\.html',a['u'])
            p=root/tag/d/a['u'][1:]
            if not off:
                p.parent.mkdir(parents=True,exist_ok=True)
                assert cur(p)in [None,a['content'].encode()]
                changes[p]=a['content'].encode()
        old={p:cur(p)for p in changes}
        log=state/(str(time.time_ns())+'-'+ACTION+'-'+str(STAGE))
        log.mkdir(mode=0o700)
        (log/'before.json').write_text(json.dumps(before))
        for p,b in old.items():
            if b is not None:(log/p.name).write_bytes(b)
        changed=[];keep=False
        try:
            for p,b in changes.items():
                if old[p]==b:continue
                assert cur(p)==old[p]
                atomic(p,b);changed.append(p)
            reload()
            result=dict(ok=True)if off else tests()
            if result['ok']:
                if off:active.unlink()
                else:atomic(active,json.dumps(dict(stage=STAGE,map=digest(cur(mp)),inc=digest(cur(inc)),routes=digest(cur(routes))if routes.exists()else None)).encode())
                keep=True
            return {**result,'rolledBack':not keep,'backup':str(log),'posts':len(posts),'items':len(rows)}
        finally:
            if not keep:
                for p in reversed(changed):
                    assert cur(p)==changes[p]
                    atomic(p,old[p])
                reload()
print(json.dumps(deploy()))
