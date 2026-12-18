import base64
import concurrent.futures
import gzip
import json
import sys

from access import remote


def work(k):
    ds = {
        d: v[0]
        for d, v in json.load(
            open("../slot-search-20261216/" + k + "-homes.json")
        ).items()
    }
    src = r"""
from pathlib import Path
import json,subprocess,gzip,base64,concurrent.futures,hashlib,re,html
root=Path(FOLDER)
edge=json.loads(subprocess.check_output(['docker','inspect',EDGE]))[0]
before=dict(gateway=edge['Image'],container=edge['Id'],version=edge['Config']['Image'],mounts=[(m['Source'],m['Destination'])for m in edge['Mounts']],upstreams=subprocess.check_output(['docker','ps','--no-trunc','--format','{{.Names}} {{.Image}} {{.ID}}']).decode().splitlines(),sha256={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [*root.glob('*.conf'),*root.glob('promotions-20261216/*.inc')]})
inc={p.name:p.read_text() for p in root.glob('promotions-20261216/*.inc')}
def request(d,u):
 p=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','14','-w','\n%{http_code}','https://'+d+u],capture_output=True)
 h,_,c=p.stdout.decode('utf8','replace').rpartition('\n')
 return c,h
def get(d):
 c,h=request(d,'/')
 cs,s=request(d,'/sitemap.xml')
 cr,r=request(d,'/robots.txt')
 urls=[u for u in re.findall(r'<loc>https?://(?:www\.)?'+re.escape(d)+r'(/[^<]+)</loc>',s) if not re.search(r'privacy|contact|terms|sobre|about|\.xml|privacidade|contato',u)]
 u=urls[len(urls)//2] if urls else ''
 ci,i=request(d,u) if u else ('','')
 return [ds[d],c,h,cs,len(urls),cr,r[:1600],u,ci,i]
with concurrent.futures.ThreadPoolExecutor(5)as pool:res=dict(zip(ds,pool.map(get,ds)))
if EDGE=='brazil-site-group-production-nginx-1': before['regions']=json.load(open('/opt/brazil-traffic-report/regions.json'))
print(base64.b64encode(gzip.compress(json.dumps([before,inc,res],ensure_ascii=False).encode(),3)).decode())
"""
    data = json.loads(
        gzip.decompress(base64.b64decode(remote(k, "ds=" + repr(ds) + "\n" + src)))
    )
    with open(k + "-kw.txt", "xb") as conf:
        conf.write(
            base64.b64decode(
                remote(
                    k,
                    "from pathlib import Path\nimport base64\nprint(base64.b64encode((Path(FOLDER)/'00-slot-search-20261216.conf').read_bytes()).decode())",
                )
            )
        )
    for n, x in zip(["before", "inc", "snap"], data):
        with open(k + "-" + n + ".json", "x", encoding="utf8") as f:
            json.dump(x, f, ensure_ascii=False)
    print(k, len(ds), list(data[1]), flush=True)


with concurrent.futures.ThreadPoolExecutor(3) as pool:
    list(pool.map(work, sys.argv[1:] or ["new", "asia", "br"]))
