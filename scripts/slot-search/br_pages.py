from access import remote
from sample import read
from pathlib import Path
import concurrent.futures,json,base64,gzip
def run(k):
    tasks=[(r['d'],r['u'])for r in read('plan.json') if r['host']==k]
    src=r'''
import subprocess,concurrent.futures,base64,gzip,json
def fetch(t):
 d,u=t
 p=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','14','-w','\n%{http_code}','https://'+d+u],capture_output=True)
 h,_,code=p.stdout.decode('utf8','replace').rpartition('\n')
 return [d,u,code,h]
with concurrent.futures.ThreadPoolExecutor(5)as pool:
 data=list(pool.map(fetch,tasks))
print(base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False).encode(),3)).decode())
'''
    obj=gzip.decompress(base64.b64decode(remote(k,'tasks='+repr(tasks)+'\n'+src)))
    Path(k+'-originals.json').write_bytes(obj)
    print(k,len(json.loads(obj)),flush=True)
with concurrent.futures.ThreadPoolExecutor(2)as pool:list(pool.map(run,['asia','new']))
