from paths600 import *
from threading import Lock
lock=Lock()
def internet(d):
 if not (here/(d+'.receipt')).is_file():return
 s=requests.Session();s.trust_env=False
 def check(u):
  for i in range(3):
   try:
    resp=s.get('https://'+d+u,headers={'User-Agent':'Publisher image validation'},timeout=(5,12),allow_redirects=False)
    b=resp.content
    assert resp.status_code==200 and b,(u,resp.status_code)
    if u.endswith('/'):
     assert not patch.search(b) and b'<h1' in b and b'src="/media/' in b and b'src="/app.js"' in b
     assert ('href="/'+d.split('.')[0]+'.css"').encode() in b
     return set(q.decode() for q in re.findall(rb'<img[^>]*src="(/media/[^"]+)"',b))
    if u.endswith('.webp'):assert b.startswith(b'RIFF') and b[8:12]==b'WEBP'
    else:assert b'<html' not in b[:512].lower() and (b'text/css' in resp.headers.get('Content-Type','').encode() if u.endswith('.css') else b'javascript' in resp.headers.get('Content-Type','').encode())
    return set()
   except Exception as e:
    if i==2:raise RuntimeError([u,type(e).__name__,str(e)[:120]])
    time.sleep(1+i)
 try:
  imgs=set()
  for u in sites[d][2]:
   hereimgs=check(u);assert hereimgs;imgs.update(hereimgs)
  for u in sorted(imgs)+['/app.js','/'+d.split('.')[0]+'.css']:check(u)
  with lock:emit(d,'public',{'status':200,'pages':len(sites[d][2]),'images':len(imgs),'js':1,'css':1})
 except Exception as e:
  with lock:emit(d,'check',{'reason':str(e)[:165]})
if __name__=='__main__':
 todo=sys.argv[1:] or sorted(sites);prev={json.loads(l)['domain'] for l in open(here/'ledger.ndjson') if '"public"' in l}
 with cf.ThreadPoolExecutor(14) as pool:list(pool.map(internet,[d for d in todo if d not in prev]))
 print('finished',flush=True)
