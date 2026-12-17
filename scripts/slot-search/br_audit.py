"""Collect current BR snapshots, URL inventories and gateway version checks."""
from access import remote
from pathlib import Path
import json,sys,concurrent.futures,gzip,base64
from sample import read
def run(k):
    ds=[d for d,x in read(Path('../slot-search-20261216')/(k+'-homes.json')).items() if x[0]=='BR' and 'telamundo' not in d]
    src=r'''
from pathlib import Path
import re,hashlib,json,concurrent.futures,subprocess,base64,gzip
root=Path(FOLDER)
conf={p.name:p.read_text() for p in root.glob('*.conf') if p.stat().st_size<2500000}
edge=json.loads(subprocess.check_output(['docker','inspect',EDGE]))[0]
before=dict(gateway=edge['Image'],container=edge['Id'],version=edge['Config']['Image'],mounts=[(m['Source'],m['Destination'])for m in edge['Mounts']],upstreams=subprocess.check_output(['docker','ps','--no-trunc','--format','{{.Names}} {{.Image}} {{.ID}}']).decode().splitlines(),sha256={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in root.glob('*.conf')})
def request(t):
 d,u=t
 p=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','16','-w','\n%{http_code}','https://'+d+u],capture_output=True)
 h,_,code=p.stdout.decode('utf8','replace').rpartition('\n')
 return (d,u,h) if code=='200' else (d,u,'')
with concurrent.futures.ThreadPoolExecutor(5)as pool:
 pages=list(pool.map(request,[(d,u)for d in ds for u in ['/','/sitemap.xml']]))
print(base64.b64encode(gzip.compress(json.dumps([before,conf,pages],ensure_ascii=False).encode(),3)).decode())
'''
    obj=json.loads(gzip.decompress(base64.b64decode(remote(k,'ds='+repr(ds)+'\n'+src))))
    for name,v in zip(['before','conf','home'],obj):
        dest=Path(f'{k}-{name}.json')
        assert not dest.exists()
        dest.write_text(json.dumps(v,ensure_ascii=False),'utf8')
    print(k,len(ds),sum(bool(h) for d,u,h in obj[2]),obj[0]['mounts'][:6],list(obj[0]['sha256']),flush=True)
with concurrent.futures.ThreadPoolExecutor(2)as pool:list(pool.map(run,sys.argv[1:] or ['asia','new']))
