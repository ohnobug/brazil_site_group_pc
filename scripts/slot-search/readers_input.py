from pathlib import Path
from lxml import html as H
import json,re,collections
load=lambda f:json.loads(Path(f).read_bytes())
plan=load('../market-20261218/plan.json')
prev=load('../country-discovery-20261219/changes.json')
raw={u:v for k in ('br','asia','new') for u,v in load(k+'-raw.json').items()}
txt=lambda e:' '.join(e.text_content().split())
def work():
 for u,(a,b) in raw.items():
  x=H.fromstring(b); m=plan[u[:-1]];k=m['k'];r=m['r']
  h=x.xpath('//h1')[0]
  c=h.getparent().get('class','?')
  if 'data-mk-selection'in b:c='mk'
  yield u,a,b,x,h,k,r,c
if __name__=='__main__':
 groups=collections.Counter()
 for u,a,b,x,h,k,r,c in work():
  key=(k,r,c)
  if not groups[key] and k!='new':
   print(' '.join(key),u,txt(h)[:58],txt(x.xpath('//title')[0])[:60])
  groups[key]+=1
 print(groups.most_common(36))
