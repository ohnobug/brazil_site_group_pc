from review6 import *
import gzip
from collections import defaultdict
def signature(x):
 return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
def grams(x):
 w=norm(' '.join(body(x))).split()
 return set(zip(*(w[k:]for k in range(10))))
if __name__=='__main__':
 for i in [923,951]:A[i]=load(base/f'additional-{i}.json')
 assert len(A)==358
 rec={}
 groups=defaultdict(set)
 seen={}
 hist=dict()
 for k,x in live.items():
  for g in grams(x):hist[g]=k
 for i,x in A.items():
  gs=grams(x)
  seen[i]=gs
  for g in gs:groups[g].add(i)
 for i,x in A.items():
  k=jobs[i]['id'];a=load(base/'reviews'/f'{i}.json')
  assert a['falhas']
  overlaps=sum(1 for g in seen[i] if len(groups[g])>1 or g in hist)
  rec[k]=dict(num=i,sha=signature(x),decision=a['decisao'],flags=a['falhas'],match=overlaps,title=x['titulo'],path=jobs[i]['path'],site=jobs[i]['site'])
 save(base/'report'/'decisions.json',rec)
 print(len(rec),Counter(a['decision']for a in rec.values()),'have repeated 10-word sequences',sum(int(a['match']>0) for a in rec.values()))
