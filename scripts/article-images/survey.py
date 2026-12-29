import requests,json,sys,re,hashlib,time,collections,concurrent.futures,urllib3,os,gzip
from pathlib import Path
from urllib.parse import urlsplit,urljoin,unquote
import xml.etree.ElementTree as ET
from html import unescape
urllib3.disable_warnings()
targets=json.load(open('old.json'))
mode=sys.argv[1]
out=Path('docs-'+mode);out.mkdir(exist_ok=True)
def read(d):
 s=requests.Session()
 s.trust_env=False
 s.headers.update({'Host':d,'User-Agent':'Site-owner media health check/1.0'})
 def get(path):
  assert path.startswith('/') and not path.startswith('//')
  for attempt in range(3):
   try:
    r=s.get('https://127.0.0.1'+path,verify=False,allow_redirects=False,timeout=(4,15))
    if r.status_code in (301,302,307,308):
     jump=urlsplit(urljoin('https://'+d+path,r.headers['Location']))
     if jump.hostname!=d:return r
     path=jump.path
     continue
    if r.status_code<500:return r
   except Exception:
    if attempt==2:raise
   time.sleep(.4)
  return r
 def page(p):
  f=out/(hashlib.sha256((d+p).encode()).hexdigest()+'.gz')
  if f.is_file():return gzip.decompress(f.read_bytes()).decode()
  r=get(p)
  if r.status_code!=200:raise ValueError(str(r.status_code))
  f.write_bytes(gzip.compress(r.content,compresslevel=1))
  return r.content.decode()
 x=ET.fromstring(page('/sitemap.xml'))
 paths=sorted({urlsplit(z.text).path for z in x.iterfind('.//{*}loc') if urlsplit(z.text).hostname==d})
 rows=[]
 for p in paths:
  try:
   t=page(p)
   title=re.search('<title[^>]*>(.*?)</title>',t,re.I|re.S)
   refs=[]
   for im in re.findall('<img\\b[^>]*>',t,re.I):
    m=re.search(r'\bsrc=["\']([^"\']+)',im,re.I)
    if not m:continue
    v=urlsplit(urljoin('https://'+d+p,unescape(m[1])))
    if v.hostname!=d:continue
    alt=re.search(r'\balt=["\']([^"\']*)',im,re.I)
    refs.append((v.path,unescape(alt[1])[:145] if alt else ''))
   allrefs=sorted(set(re.findall(r'/(?:indonesia|regions|editorial|images)/[\w./-]+\.(?:jpg|jpeg|png|webp|svg|gif)',t)))
   rows.append([p,unescape(title[1])[:170] if title else '',refs,allrefs])
  except Exception as e:rows.append([p,None,str(e)[:75],[]])
  time.sleep(.025)
 return d,rows
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(5) as pool,open('survey-'+mode+'.jsonl','w') as f:
  jobs={pool.submit(read,d):d for d in targets}
  for j in concurrent.futures.as_completed(jobs):
   try:d,rows=j.result()
   except Exception as e:print('error',jobs[j],repr(e)[:110],flush=True);continue
   print(json.dumps([d,rows],ensure_ascii=False),file=f,flush=True)
   print(d,len(rows),sum(r[1]==None for r in rows),len(set(v for r in rows for v in r[3])&set(targets[d])),flush=True)
 print('done')
