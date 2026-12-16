"""Meaningful pre-release content, responsive and routing checks with real articles."""
import importlib.util,json,os,re,threading,hashlib,html,urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];REPORT=Path('E:/brazil_site_group/reports/lowtraffic-next50-20261216')
n=json.loads((REPORT/'native-before.json').read_text(encoding='utf8'))
drafts=[json.loads(f.read_text(encoding='utf8')) for f in (REPORT/'drafts').glob('*.json')]
assert len(drafts)==100 and all(d['reviewStatus']=='approved' for d in drafts)
assert len({d['article']['id'] for d in drafts})==100 and len({d['article']['title'] for d in drafts})==100
def shingles(s):
 words=re.sub('<[^>]+>',' ',s).lower().split();return {' '.join(words[i:i+10]) for i in range(max(0,len(words)-9))}
dupes=[]
for i,a in enumerate(drafts):
 sa=shingles(a['article']['body'])
 for b in drafts[:i]:
  sb=shingles(b['article']['body']);score=len(sa&sb)/max(1,min(len(sa),len(sb)))
  if score>.18:dupes.append([a['article']['id'],b['article']['id'],score])
assert not dupes,dupes
for d in drafts:
 a={**d['article'],'publishedAt':d['article']['updatedAt']};n['published'].append({'article_id':a['id'],'site_id':a['siteId'],'slug':a['slug'],'data':a})
packet=json.loads((REPORT/'publication-packet.json').read_text(encoding='utf8'))
for c in packet['newCategories']:n['categories'].append({'id':c['id'],'site_id':c['siteId'],'data':c})
(REPORT/'preview-data.json').write_text(json.dumps(n,ensure_ascii=False),encoding='utf8')
os.environ['PREVIEW_DATA']=str(REPORT/'preview-data.json')
spec=importlib.util.spec_from_file_location('editorial',ROOT/'lowtraffic50/frontend/server.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
original_request=m.request
import urllib.request
proxy=urllib.request.build_opener(urllib.request.ProxyHandler({'https':'http://127.0.0.1:7891'}))
image_cache={}
for item in json.loads((REPORT/'image-cache.json').read_text(encoding='utf8')):
 if item.get('key'):image_cache[item['domain']+item['path']]=(200,{'Content-Type':'image/png' if item['path'].endswith('.png') else 'image/webp'},(REPORT/'image-cache'/item['key']).read_bytes())
def preview_request(url,host=None):
 if host and url.startswith('http://'):
  path=urllib.parse.urlsplit(url).path
  if path=='/sitemap.xml':
   maps=json.loads((REPORT/'sitemaps-before.json').read_text(encoding='utf8'));return 200,{'Content-Type':'application/xml'},maps[host].encode()
  key=host+path
  if key in image_cache:return image_cache[key]
  try:
   with proxy.open('https://'+host+path,timeout=15) as response:value=(response.status,dict(response.headers),response.read())
  except Exception as e:return 502,{'Content-Type':'text/plain'},str(e).encode()
  image_cache[key]=value;return value
 return original_request(url,host)
m.request=preview_request
checks=[]
canonical_checks=0
for p in m.PROFILES.values():
 status,mime,body=m.render(p,'/');text=body.decode();assert status==200 and len(re.findall(r'<h1\b',text))==1 and '<html lang="'+p['language']+'"' in text
 for d in drafts:
  if d['article']['siteId']==p['id']:
   a=d['article'];assert '/articles/'+a['slug'] in text
   status,_,body=m.render(p,'/articles/'+a['slug']);assert status==200 and a['title'] in body.decode() and 'rel="canonical"' in body.decode()
 for a in m.content(p)['articles']:
  if a['id'].startswith('lt50_'):continue
  status,_,body=m.render(p,m.href(a))[:3];assert status==200
  text=body.decode();assert 'href="https://'+p['domain']+html.escape(m.href(a),quote=True)+'"' in text
  assert ('content="noindex, follow"' in text)==a['_noindex']
  if m.href(a)!='/articles/'+a['slug']:
   result=m.render(p,'/articles/'+a['slug']);assert result[0]==301 and result[3]['Location']==m.href(a)
  canonical_checks+=1
 checks.append({'domain':p['domain'],'home':200,'newArticles':2,'language':p['language'],'layout':p['layout']})
server=m.Server(('127.0.0.1',3390),m.Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
screens=REPORT/'screenshots';screens.mkdir(exist_ok=True)
targets=['kilaujackpot.id','ligayaslots.com','rupalibet.com','pulsopg.com.br','koinseroja.com','rotadosjogos.com.br','universogiro.com.br','cinetelaviva.com.br']
visual=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True)
 for domain in targets:
  os.environ['SITE_DOMAIN']=domain
  for width in [1440,390]:
   page=browser.new_page(viewport={'width':width,'height':1000},device_scale_factor=1)
   page.goto('http://127.0.0.1:3390/',wait_until='domcontentloaded',timeout=45000)
   try:page.wait_for_load_state('networkidle',timeout=18000)
   except Exception:pass
   for y in range(0,page.evaluate('document.body.scrollHeight'),700):
    page.evaluate('(y)=>scrollTo(0,y)',y);page.wait_for_timeout(70)
   page.evaluate('scrollTo(0,0)');page.wait_for_timeout(200)
   evidence=page.evaluate('''() => ({overflow:document.documentElement.scrollWidth>innerWidth,h1:document.querySelectorAll('h1').length,columns:getComputedStyle(document.querySelector('.story-grid')).gridTemplateColumns,images:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src'))})''')
   assert not evidence['overflow'],(domain,width,evidence)
   assert evidence['h1']==1
   page.screenshot(path=str(screens/(domain+'-'+str(width)+'.png')),full_page=True)
   visual.append({'domain':domain,'width':width,**evidence});page.close()
 browser.close()
server.shutdown()
(REPORT/'preflight.json').write_text(json.dumps({'structural':checks,'duplicatePairs':dupes,'visual':visual},ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({'sites':len(checks),'approvedArticles':len(drafts),'duplicatePairs':len(dupes),'oldCanonicalChecks':canonical_checks,'responsiveScreenshots':len(visual),'brokenImages':sum(len(v['images']) for v in visual)}))
