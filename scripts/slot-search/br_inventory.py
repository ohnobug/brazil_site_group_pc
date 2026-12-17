from sample import read,SKIP
from access import remote
import json,sys,concurrent.futures,gzip,base64,re
from pathlib import Path
from urllib.parse import urlsplit,urljoin
from lxml import html
def run(k):
    tasks=set()
    for d,u,t in read(k+'-home.json'):
        if d in SKIP:continue
        links=re.findall('<loc>([^<]+)',t) if u!="/" else html.fromstring(t).xpath('//main//a/@href')
        for a in links:
            q=urlsplit(urljoin('https://'+d+'/',a))
            if q.netloc!=d or q.query or q.fragment or not re.fullmatch('/[a-zA-Z0-9._/%-]+',q.path) or '//' in q.path:continue
            if re.match('/(?:privacy|privacidade|termos|sobre|contato|cassinos/|login|cadastro|download|politica|category/|categoria/)',q.path):continue
            tasks.add((d,q.path))
    print(k,len(tasks),flush=True)
    src=r'''
import json,subprocess,concurrent.futures,gzip,base64,re,html
from pathlib import Path
def req(t):
 d,u=t
 p=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','12','-w','\n%{http_code}','https://'+d+u],capture_output=True)
 h,_,code=p.stdout.decode('utf8','replace').rpartition('\n')
 def text(v):return ' '.join(html.unescape(re.sub('<[^>]+>',' ',v)).split())
 title=re.search(r'<title>(.*?)</title>',h,re.S)
 body=re.search(r'<main\b[^>]*>(.*?)</main>',h,re.S)
 return d,u,code,text(title[1]) if title else '',text(body[1])[:1200] if body else '',bool('noindex' in h[:2200]),bool('data-slot-reading' in h)
with concurrent.futures.ThreadPoolExecutor(6)as pool:
 rows=list(pool.map(req,tasks))
folder=Path(FOLDER)
inc={p.name:p.read_text() for p in [(folder/'promotions-20261216'/x) for x in ['BR.inc','BR-server.inc']]+[folder/'slot-search-20261216.inc']}
print(base64.b64encode(gzip.compress(json.dumps([rows,inc],ensure_ascii=False).encode(),3)).decode())
'''
    obj=json.loads(gzip.decompress(base64.b64decode(remote(k,'tasks='+repr(sorted(tasks))+'\n'+src))))
    for label,v in zip(['inventory','inc'],obj):Path(k+'-'+label+'.json').write_text(json.dumps(v,ensure_ascii=False),'utf8')
    print(k,len(obj[0]),sum(t[2]=='200'for t in obj[0]),flush=True)
with concurrent.futures.ThreadPoolExecutor(2)as pool:list(pool.map(run,sys.argv[1:] or ['asia','new']))
