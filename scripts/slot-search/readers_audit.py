import csv,json,re,threading,requests,concurrent.futures,collections
from pathlib import Path
from lxml import html
thread=threading.local()
def get(d,u):
 if not hasattr(thread,'s'):
  thread.s=requests.Session()
  thread.s.headers['User-Agent']='SiteOwner-LinkCheck/1.0'
  thread.s.proxies={'https':'http://127.0.0.1:7891'}
 for _ in range(2):
  try:
   r=thread.s.get('https://'+d+u,allow_redirects=False,timeout=10)
   if r.status_code in [404,200,301,302]:break
  except Exception: r=None
 if r is None:return 0,''
 return r.status_code,r.content.decode('utf8','replace')
def one(d):
 v=plan[d];s,b=get(d,'/')
 t=html.fromstring(b or '<html/>')
 meta=' '.join(t.xpath('//meta[@name="robots"]/@content')).lower()
 m,xml=get(d,'/sitemap.xml')
 urls=re.findall('<loc>https://'+re.escape(d)+'(/[^<]*)</loc>',xml)
 lang=t.get('lang','')
 h1=' '.join(t.xpath('//h1//text()')).strip()[:135]
 return dict(d=d,m=v['r'],http=s,lang=lang,expected=v['iso'],match=lang.lower()==v['iso'].lower(),canon=t.xpath('//link[@rel="canonical"]/@href')==['https://'+d+'/'],noindex='noindex'in meta,sitemap=m,count=len(urls),hasStats=('stats.brasilgiro.com'in b or 'data-website-id'in b or 'statistics.js'in b),h1=h1)
if __name__=='__main__':
 plan=json.loads(Path('../market-20261218/plan.json').read_bytes())
 with concurrent.futures.ThreadPoolExecutor(14)as pool: rows=list(pool.map(one,plan))
 Path('live.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
 print(collections.Counter((r['m'],r['http'],r['lang'],r['match'])for r in rows))
 print('bad',[(r['d'],r['http'],r['sitemap'],r['count'],r['canon'],r['noindex'],r['hasStats'])for r in rows if r['http']!=200 or not r['canon'] or r['noindex'] or not r['count'] or not r['hasStats']][:22])
