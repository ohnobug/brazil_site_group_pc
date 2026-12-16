from access import remote, HOSTS
from pathlib import Path
import concurrent.futures,json,sys
reports=Path(sys.argv[1])
def audit(name):
    items=json.loads((reports/'promotion-more-slots-20261216'/('origin-'+HOSTS[name][0]+'.json')).read_text(encoding='utf-8'))['rows']
    domains={x['domain']:x['country'] for x in items if 'telamundo' not in x['domain']}
    result=remote(name,'targets='+repr(domains)+'\n'+r'''
import json,hashlib,pathlib,subprocess,concurrent.futures,base64,gzip
p=pathlib.Path(FOLDER)
allconf={q.name:q.read_text() for q in list(p.glob('*.conf'))+list((p/'promotions-20261216').glob('*.inc'))}
def fetch(d):
    def req(path):
        r=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','20','-w','\n%{http_code}','https://'+d+path],capture_output=True)
        return r.stdout.decode('utf8','replace').rpartition('\n')[::2]
    s,code=req('/')
    if code!='200':s,code=req('/')
    m,status=req('/sitemap.xml')
    return d,[targets[d],code,s,status,m[:250000]]
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    pages=dict(pool.map(fetch,targets))
edge=json.loads(subprocess.check_output(['docker','inspect',EDGE]))[0]
versions={'gateway':edge['Image'],'container':edge['Id'],'version':edge['Config']['Image'],'upstreams':subprocess.check_output(['docker','ps','--no-trunc','--format','{{.Names}} {{.Image}} {{.ID}}']).decode().splitlines(),'sha256':{k:hashlib.sha256(v.encode()).hexdigest() for k,v in allconf.items()}}
print(base64.b64encode(gzip.compress(json.dumps([versions,allconf,pages],ensure_ascii=False).encode(),3)).decode())
''')
    import gzip,base64
    versions,configs,pages=json.loads(gzip.decompress(base64.b64decode(result)))
    for label,obj in [('before',versions),('config',configs),('homes',pages)]:
        Path(name+'-'+label+'.json').write_text(json.dumps(obj,ensure_ascii=False),encoding='utf-8')
    print(name,len(pages),sum(v[1]=='200' for v in pages.values()),flush=True)
with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(audit,HOSTS))
