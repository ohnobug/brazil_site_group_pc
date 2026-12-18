"""Run from reports/market-style-20261218. Publish pinned homepage overrides as one transaction per gateway."""
from style_build import *
from access import remote
import concurrent.futures,gzip,subprocess,time
server=(base/'style_edge.py').read_text(encoding='utf8')
def pack(items):
    return {f:base64.b64encode(b).decode() if b is not None else None for f,b in items.items()}
def deploy(k,action,n):
    assert action in ['apply','rollback','verify'] and n in [1,2,3] and k in ('asia','br','new')
    pin=read(base/'style-baseline-20261218.json')['origins'][k]
    ds,new,media=batch(k,n)
    snap=read(k+'-initial.json')
    assert pin==snap['info']
    old={f:base64.b64decode(snap['files'][f]) if f in snap['files']else None for f in new}
    if action=='rollback':before,after=new,old
    elif action=='verify':before=after=new
    else:before,after=(old if n==1 else batch(k,n-1)[1]),new
    if action=='apply':
        for d in ds:
            proof=read(out/'preview'/(d+'.json'))
            assert not proof['issues'] and len(proof['tests'])>=2,d
    homes={d:[v[0],v[3][0],v[4],theme[d]['r'],d in pages]for d,u,c,v in map(json.loads,Path('../market-20261218/after.jsonl').read_text(encoding='utf8').splitlines()) if u=='/' and d in ds}
    assert len(homes)==len(ds)
    rev=subprocess.check_output(['git','-C',str(base),'rev-parse','HEAD'],text=True).strip()
    data=dict(pin=pin,mode=action,stage=n,before=pack(before),after=pack(after),initial=pack(old),media=pack(media)if n==1 and action=='apply' else {},hashes={k:sha(v) for k,v in media.items()},version=version,homes=homes,revision=rev)
    command='PACKET='+repr(base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False).encode(),2)).decode())+'\n'+server
    result=json.loads(remote(k,command))
    (out/(k+'-'+action+'-'+str(n)+'-'+str(int(time.time()))+'.json')).write_text(json.dumps(result,indent=2))
    print(k,action,n,result['count'],result['version'],result['errors'][:4],flush=True)
    assert not result['errors']
if __name__=='__main__':
    keys=sys.argv[3:]or['asia','br','new']
    with concurrent.futures.ThreadPoolExecutor(3)as pool:list(pool.map(lambda k:deploy(k,sys.argv[1],int(sys.argv[2])),keys))
