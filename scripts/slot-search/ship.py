"""Publish a bounded HTML view for canonical GETs without overwriting CMS data."""
from access import remote,HOSTS
from sample import read,SKIP
from pathlib import Path
import json,sys,base64,gzip,concurrent.futures,hashlib,re
PILOT=set('akashslots.com kislapslots.com nexopg.com.br reelaroeira.com reelnusa.id arenjackpot.com pgkopot.com reeljelita.com reelmaningning.com agilaslots.com araraemjogo.com bayuslots.com gulungemas.com ipeslots.com slotspata.com'.split())
def pack(name,stage):
    plan=read(name+'-plan.json')
    allsites=sorted(set(x['domain'] for x in plan)-PILOT)
    subset=(PILOT|set(allsites[:{1:0,2:40,3:len(allsites)}[stage]]))
    included=[v for v in plan if v['domain'] in subset]
    check=[]
    homes=read(name+'-homes.json')
    pages={(d,u):h for d,u,h in read(name+'-pages.json')}
    pages.update({(d,'/'):x[2] for d,x in homes.items()})
    paths={(v['domain'],v['path'])for v in included}
    assert len(paths)==len(included)
    for v in included:
        d,u=v['domain'],v['path']
        assert d not in SKIP and 'telamundo' not in d and re.fullmatch('[a-z0-9/.-]+',d+u) and len(d+u)<=109
        h=pages[d,u]
        if u=='/' and name=='asia':
            assert h.count('<footer')==1
            v['where']='<footer'
        assert 'noindex' not in h[:1800] and v['where'] in h
        assert all((d,q) in paths for q in re.findall('href="(.*?)"',v['add']))
        assert all(h.count(t)==1 for t in v['replace'])
        check.append([d,u,v['replace'],v['where'],v['add'],h.count('data-website-id='),h.count('data-country-promotion='),re.findall('<link [^>]*canonical[^>]*>',h),re.findall('<meta [^>]*name="robots"[^>]*>',h)])
    # A control for every site outside the rollout and one non-target article per selected domain.
    done=set()
    for (d,u),h in sorted(pages.items(),key=lambda x:len(x[0][1])):
        if (d,u) not in paths and d not in done:
            done.add(d);check.append([d,u,{},'','',h.count('data-website-id='),h.count('data-country-promotion='),re.findall('<link [^>]*canonical[^>]*>',h),re.findall('<meta [^>]*name="robots"[^>]*>',h)])
    return check
def run(name,stage,action):
    assert stage in [1,2,3] and action in ['test','apply','verify','rollback']
    check=pack(name,stage)
    before=read(name+'-before.json')
    if name=='asia':
        reviewed=read('asia-current.json')['managed.conf'].replace(' include /etc/nginx/conf.d/slot-search-20261216.inc;','')
        clean=re.sub(r'(?m)^[ ]*include /etc/nginx/conf.d/uv-discovery-20261216/(?:links|xml|maps|aruna)\.inc; # uv-discovery-20261216\n','',reviewed)
        assert clean==read('asia-config.json')['managed.conf']
        before['uv_managed']=hashlib.sha256(reviewed.encode()).hexdigest()
    payload=base64.b64encode(gzip.compress(json.dumps([check,before],ensure_ascii=False).encode())).decode()
    src=f'STAGE={stage}\nACTION={action!r}\nPAYLOAD={payload!r}\n'+Path(__file__).with_name('gateway.py').read_text('utf8')
    obj=json.loads(remote(name,src))
    path=Path(f'{name}-{stage}-{action}.json')
    if path.exists():
        path.rename(path.with_suffix(f'.{path.stat().st_mtime_ns}.json'))
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=1),'utf8')
    print(name,stage,action,str(obj)[:500],flush=True)
    assert obj['ok']
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(pool.map(lambda n:run(n,int(sys.argv[2]),sys.argv[1]),sys.argv[3:] or list(HOSTS)))
