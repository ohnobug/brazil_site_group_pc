import json,requests,concurrent.futures,re,html,sys,os,time,threading
from pathlib import Path
from urllib.parse import unquote,urlsplit
import xml.etree.ElementTree as ET
rd=Path(__file__).resolve().parent
batch=json.loads((rd/'corrected.json').read_text())
mode=sys.argv[1];groups=sys.argv[2].split(',')
targets=set(sys.argv[3:]) or {d for d,x in batch.items() if x['stack'] in groups}
tls=threading.local()
def get(url):
 if not hasattr(tls,'s'):tls.s=requests.Session()
 for k in range(3):
  try:
   r=tls.s.get(url,timeout=(5,17),allow_redirects=False)
   if r.status_code==200:
    return r.content.decode('utf-8','replace')
   err=str(r.status_code)
  except Exception as e:err=type(e).__name__
  if k<2:time.sleep(k+1)
 raise RuntimeError(err)
def check(d):
 s=batch[d];url='https://'+d;paths={a['path'] for a in s['items']}
 r={'domain':d,'expected':len(paths),'ok':0,'errors':[],'sm':0,'missing':[]}
 for j in range(3):
  try:
   data=ET.fromstring(get(url+'/sitemap.xml'))
   locs={urlsplit(q.text.strip()).path for q in data.iterfind('.//{*}loc') if urlsplit(q.text.strip()).hostname in (d,'www.'+d) and not urlsplit(q.text.strip()).query}
   if len(locs)>r['sm']:r.update(sm=len(locs),missing=sorted(paths-locs))
   if r['sm']>=60 and not r['missing']:break
  except Exception as e:r['smerr']=str(e)[:100]
  time.sleep(2)
 for item in s['items']:
  p=item['path']
  try:
   t=get(url+p)
   text=html.unescape(re.sub('<[^>]+>',' ',t))
   compact=lambda v:re.sub(r'[\s\W]+','',v).lower()
   err=[]
   h1=re.search(r'<h1[^>]*>(.*?)</h1>',t,re.I|re.S)
   if not h1 or compact(item['title'])[:36] not in compact(html.unescape(re.sub('<[^>]+>','',h1[1]))):err.append('title')
   if compact(html.unescape(re.sub('<[^>]+>',' ',item['body'])))[:66] not in compact(text):err.append('intro')
   if not re.search(r'caça.níque|tragamonedas|\bslot\b',text,re.I):err.append('topic')
   if item["topic"]>=0:
    if '<table' not in t or t.count('<td')<15:err.append('grid')
    if compact(html.unescape(re.sub('<[^>]+>',' ',item['body']))) [-100:-36] not in compact(text):err.append('answer')
   if re.search(r'<meta\b[^>]*?noindex',t,re.I):err.append('noindex')
   if not re.search('<html[^>]+lang=["\']'+s['locale'][:2],t,re.I):err.append('lang')
   if err:r['errors'].append([p,','.join(err)])
   else:r['ok']+=1
  except Exception as e:r['errors'].append([p,str(e)[:90]])
 return r
with (rd/(mode+'.results')).open('w') as f,concurrent.futures.ThreadPoolExecutor(int(os.getenv('THREADS','7'))) as pool:
 for j,t in enumerate(concurrent.futures.as_completed([pool.submit(check,d) for d in sorted(targets)])):
  a=t.result()
  print(json.dumps(a),file=f,flush=True)
  if len(targets)<=16 or j%40==0:print(j,a['domain'],a['sm'],a['ok'],str(a['errors'])[:140],len(a['missing']),flush=True)

