from readers_input import *
from readers_copy import portals,focus,topics
def choose(u,x,h,c):
 key=u.split('.')[0]
 links=x.xpath('//main//a/@href')
 if key in portals:
  pre='/articles/'+portals[key][0]
 elif key in focus:
  pre=focus[key][0]
 elif c=='cover-copy':
  return h.getnext().getnext().get('href')
 elif c=='mk':
  return h.getnext().getnext().get('href')
 elif c in ('p-hero-copy','r-hero-copy','hero-copy') and (key in topics or u in prev):
  return x.xpath('//*[@data-slot-reading]//a')[0].get('href')
 else:return None
 return next((v for v in links if v.startswith(pre)),'MISSING '+pre)
if __name__=='__main__':
 from readers_audit import get
 import concurrent.futures
 targets={}
 for u,a,b,x,h,k,r,c in work():
  p=choose(u,x,h,c)
  if p and k!='new':
   if not p.startswith('/'):print(u,p)
   else:targets[u]=p
 def one(u):
  p=targets[u]
  n,b=get(u[:-1],p)
  x=H.fromstring(b or '<html/>')
  return u,dict(path=p,code=n,heading=' '.join(txt(e) for e in x.xpath('//h1'))[:143],lang=x.get('lang'),canonical=x.xpath('//link[@rel="canonical"]/@href'),deck=' '.join(txt(e) for e in x.xpath('//main//p'))[:195])
 with concurrent.futures.ThreadPoolExecutor(14)as pool:j=dict(pool.map(one,targets))
 Path('linkdata.json').write_text(json.dumps(j,ensure_ascii=False),encoding='utf8')
 print(len(j),[(u,r['code'])for u,r in j.items() if r['code']!=200])
