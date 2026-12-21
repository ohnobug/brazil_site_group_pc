"""In the isolated evidence directory run 'check 1', 'apply 1', 'apply 2', 'verify 2'.
Rollback 2 returns to initial state from full, rollback 1 from pilot. Optional host keys."""
from low21_build import *
from access import remote
import gzip,subprocess,concurrent.futures
version='low-uv-repair-20261221'
directory='promotions-20261216/'
icon=directory+'assets/'+version+'/'
conf='09-'+version+'.conf'
pilot=set('pulsopg.com.br rangpurslots.com gintoslots.com jogopixelbr.com.br kasinokilau.com pgshimul.com pinangspin.com pgpagasa.com alokslots.com fichadeprata.com diwataslots.com pantaislots.com'.split())
pilot.add('mapadosslots.com.br')
def literal(v):
    assert not any(c in v for c in '\r\x00')
    s=v.replace('\\','\\\\').replace("'","\\'").replace('\n','\\n').replace('$','$'+'{uv21_dollar}')
    assert len(s.encode())<3970
    return "'"+s+"'"
def nginx(rows,sites,n):
    out=['geo $uv21_dollar { default "$"; }']
    def table(tag,vals,default=''):
        out.append('map "$host:$uri" $uv21_'+tag+' {\n default "'+default+'";')
        out.extend(" '"+u.replace('/',':/',1)+"' "+literal(z)+";"for u,z in sorted(vals.items()))
        out.append('}')
    table('alias',{u:v for u,v in extra['alias'].items()if u.split('/')[0]in sites})
    table('icon',{d+'/favicon.ico':'/_country-promotion/'+version+'/'+d+'.ico'for d in sites})
    for j in range(n):
        for i,key in enumerate(('s','t')):
            table(key+str(j),{u:r['edits'][j][i]for u,r in rows.items()if len(r['edits'])>j},'__uv21_ignore_'+key+str(j)+'__')
    return ('\n'.join(out)+'\n').encode()
def pack(k,stage,rows):
    base=read(k+'-baseline.json')['files']
    allsites={u.split('/')[0]for u in rows}
    sites=allsites if stage==2 else (allsites & pilot if stage else set())
    chosen={u:p for u,p in rows.items()if u.split('/')[0]in sites}
    n=max((len(p['edits'])for p in chosen.values()),default=0)
    files={conf:nginx(chosen,sites,n)if stage else None}
    for region in sorted({p['market']for p in rows.values()}):
        name=directory+region+'.inc'
        b=base[name].encode()
        assert sha(b)==scope['pin'][k]['sha'][name]
        if stage:
            b+=('\n# '+version+'\nif ($uv21_alias) { return 301 $uv21_alias; }\nif ($uv21_icon) { rewrite ^/favicon\\.ico$ $uv21_icon last; }\n'+''.join('sub_filter $uv21_s%d $uv21_t%d;\n'%(j,j)for j in range(n))).encode()
        files[name]=b
    for d in sorted(allsites):
        files[icon+d+'.ico']=Path('icons',d+'.ico').read_bytes()if d in sites else None
    if k=='asia':
        refs=lambda data:set(t for v in data.values()for _,new in v['edits']for t in re.findall('/low-uv-repair-20261221/([a-z0-9.-]+)',new))
        active=refs(chosen)
        for name in sorted(refs(rows)):
            files[icon+name]=('local:'+name).encode()if name in active else None
    return files,sites
def ship(k,stage,mode,rows,revision):
    rows={u:r for u,r in rows.items()if r['k']==k}
    prev=stage-1 if mode in ('apply','check') else stage
    dest=0 if mode=='rollback' else stage
    old,oldsites=pack(k,prev,rows)
    new,sites=pack(k,dest,rows)
    digest=lambda z:{f:(media.catalog[x.decode()[6:]] if x and x.startswith(b'local:')else sha(x))for f,x in z.items()}
    oldsha=digest(old)
    newsha=digest(new)
    if prev and mode!='check':
        record=read(k+'-apply-'+str(prev)+'.json')
        assert record['live']==oldsha,'Current artifact differs from applied stage'
    out={u:[row['before'],row['after']]for u,row in rows.items()}
    delta={n:base64.b64encode(x).decode() if x else None for n,x in new.items()if x!=old[n]}
    data=dict(pin=scope['pin'][k],mode=mode,version=version,revision=revision,before=oldsha,after=newsha,
              pages=out,oldsites=sorted(oldsites),sites=sorted(sites),delta=delta,stage=stage,
              alias={u:v for u,v in extra['alias'].items() if u.split('/')[0]+'/' in rows})
    packet=base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False).encode(),4)).decode()
    print(k,mode,stage,len(out),'pages',len(packet),'bytes',flush=True)
    raw=remote(k,'PACKET='+repr(packet)+'\n'+(HERE/'low21_edge.py').read_text(encoding='utf-8-sig'))
    result=json.loads(raw)
    assert result['verified']==len(out)
    Path(k+'-'+mode+'-'+str(stage)+'.json').write_bytes(raw)
    print(k,mode,'ok',result['verified'],flush=True)
if __name__=='__main__':
    mode=sys.argv[1];stage=int(sys.argv[2])
    assert stage in (1,2)and mode in ('apply','verify','check','rollback')
    rev=subprocess.check_output(['git','rev-parse','HEAD'],cwd=HERE).decode().strip()
    if mode=='apply':
        assert not subprocess.check_output(['git','status','--porcelain','--','low21*'],cwd=HERE)
    rows=build()
    keys=sys.argv[3:] or ['br','new','asia']
    with concurrent.futures.ThreadPoolExecutor(3)as pool:
        list(pool.map(lambda k:ship(k,stage,mode,rows,rev),keys))
