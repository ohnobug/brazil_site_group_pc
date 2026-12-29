from survey import *
import threading
data=json.load(open('plan.json'))
trial=[next(q for q in data if q['domain']==d) for d in ['akashslots.com','pixeltelabr.com','embunreel.com','telamundo.com.br']]
if mode=='pilot':data=trial
store=Path('test-render')
store.mkdir(exist_ok=True)
tls=threading.local()
def grab(r):
 if not hasattr(tls,'s'):tls.s=requests.Session()
 s=tls.s
 d=r['domain'];root='https://'+d
 try:
  t=s.get(root+r['path'],timeout=12,allow_redirects=False)
  b=t.content
  status='ok'
  if b'reel-example' not in b or r['src'].encode() not in b:
   status='stale'
   t=s.get(root+r['path']+'?illustration=20261229',timeout=12,allow_redirects=False)
   b=t.content
  if t.status_code!=200 or r['src'].encode() not in b or b'<table' not in b or b'<figcaption' not in b:
   return [r['id'],d,'not-seen',t.status_code,t.headers.get('cf-cache-status')]
  img=s.get(root+r['src'],timeout=12,allow_redirects=False)
  digest=hashlib.sha256(img.content).hexdigest()
  if img.status_code!=200 or digest!=r['sha']:return [r['id'],d,'invalid-img',img.status_code,img.headers.get('Content-Type'),digest]
  (store/(r['id']+'.html')).write_bytes(b)
  (store/(r['id']+'.webp')).write_bytes(img.content)
  return [r['id'],d,status,len(img.content),t.headers.get('cf-cache-status')]
 except Exception as e:return [r['id'],d,type(e).__name__]
with concurrent.futures.ThreadPoolExecutor(9) as pool,open(mode+'-articles.jsonl','w') as f:
 summary=collections.Counter()
 random=__import__('random');random.Random(8).shuffle(data)
 for j in concurrent.futures.as_completed([pool.submit(grab,r) for r in data]):
  row=j.result();summary[row[2]]+=1;print(json.dumps(row),file=f,flush=True)
  if mode=='pilot':print(row,flush=True)
 print('done',summary)

