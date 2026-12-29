import time,concurrent.futures,json,collections,requests,os,sys,threading,re,gzip
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit,unquote
from pathlib import Path
requests.packages.urllib3.disable_warnings()
rd=Path('/opt/brazil-traffic-report')
regions=json.loads((rd/'regions.json').read_text())
assert len(regions)==615
root=rd/'audits/expand60-1229'
root.mkdir(exist_ok=True)
def one(d):
 urls=[]; errors=[]; raw=0; tested=set()
 direct=d.endswith('.id') and d not in ('putaremas.id','putarhoki.id','spinseruni.id')
 def read(url):
  nonlocal raw
  if url in tested or len(tested)>24:return
  tested.add(url)
  for k in range(2):
   try:
    h={}
    u=url
    if direct: 
     h['Host']=d
     u='https://127.0.0.1'+urlsplit(url).path
    r=requests.get(u,headers=h,timeout=(6,36),verify=not direct,allow_redirects=False)
    r.raise_for_status()
    assert r.status_code==200,(r.status_code,r.headers.get("location"))
    v=r.content
    if v.startswith(b'\x1f\x8b'):v=gzip.decompress(v)
    z=ET.fromstring(v)
    assert z.tag.split('}')[-1] in ['urlset','sitemapindex'],z.tag
    break
   except Exception as e:
    if k==1:
     errors.append(str(e)[:175]);return
    time.sleep(1)
  for a in z:
   b=a.find('{*}loc')
   if b is None or not b.text:continue
   x=b.text.strip();p=urlsplit(x)
   if p.hostname not in [d,'www.'+d] or p.scheme not in ['https','http']:continue
   if a.tag.endswith('sitemap'):read(x);continue
   raw+=1
   if p.query or p.fragment or re.search(r'/(?:page|pagina|halaman)/\d+/?$|\.(?:webp|jpg|png|gif|xml|pdf)$',p.path,re.I):continue
   urls.append(p.path)
 read('https://'+d+'/sitemap.xml')
 u={unquote(x).rstrip('/').removesuffix('/index.html'):x for x in urls}
 return dict(domain=d,region=regions[d],raw=raw,urls=list(u.values()),issues=errors,local=direct)
scope=list(json.load(open(root/'batch.json')))
if len(sys.argv)>2:scope=sys.argv[2:]
with (root/(sys.argv[1]+'.jsonl')).open('w') as f,concurrent.futures.ThreadPoolExecutor(9) as pool:
 for i,o in enumerate(concurrent.futures.as_completed([pool.submit(one,d) for d in scope])):
  x=o.result();print(json.dumps(x,ensure_ascii=False),file=f,flush=True)
  if i%100==0:print(i,x['domain'],len(x['urls']),x['issues'],flush=True)
print('done',len(scope))

