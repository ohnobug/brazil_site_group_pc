from survey import *
from itertools import chain
tls=__import__('threading').local()
def check(pair):
 d,path=pair;u='https://'+d+path
 if not hasattr(tls,'s'):
  tls.s=requests.Session();tls.s.trust_env=False
 s=tls.s
 if network=='origin':u='https://127.0.0.1'+path
 for i in range(3):
  try:
   r=s.get(u,headers={'Host':d,'User-Agent':'Site-owner media health check/1.0'},timeout=(6,14),allow_redirects=False,verify=network!='origin')
   b=r.content
   if r.status_code==200 and (b.startswith((b'RIFF',b'GIF',b'\x89PNG',b'\xff\xd8')) or b'<svg' in b[:600] or b'ftyp' in b[:64]):
    sha=hashlib.sha256(b).hexdigest()
    path=cache/sha
    if not path.is_file():path.write_bytes(b)
    return [d,pair[1],200,sha,len(b)]
   state=str(r.status_code) if r.status_code!=200 else 'bad-content'
   if r.status_code<500:break
  except Exception as e:state='dns' if 'NameResolutionError' in str(e) else type(e).__name__
  time.sleep(.5)
 return [d,pair[1],state,None,0]
network=sys.argv[2]
cache=Path('images');cache.mkdir(exist_ok=True)
if len(sys.argv)>3:
 pairs=[tuple(q) for q in json.load(open(sys.argv[3]))]
else:
 pairs=set()
 for d,rows in map(json.loads,open('survey-'+mode+'.jsonl')):
  for p,title,refs,more in rows:
   for url in set(more)|{q[0] for q in refs if title}:
    if url.startswith(('/images/','/images-v1/','/_reading-art/','/editorial/','/indonesia/','/regions/','/rota/','/universo/','/art-1229/')):pairs.add((d,url))
import random
pairs=sorted(pairs);random.Random(32).shuffle(pairs)
stats=collections.Counter()
with concurrent.futures.ThreadPoolExecutor(7 if network=='origin' else 10) as pool,open(mode+'-'+network+'.jsonl','w') as f:
 for i,t in enumerate(concurrent.futures.as_completed([pool.submit(check,p) for p in pairs])):
  v=t.result()
  print(json.dumps(v),file=f,flush=True);stats[v[2]]+=1
  if i%500==0:print(i,stats,flush=True)
 print('done',len(pairs),stats,flush=True)
