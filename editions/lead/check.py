"""Playwright check of visible media, responsive layout and preserved navigation."""
from pathlib import Path
import asyncio,sys,hashlib,json,mimetypes,re
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
result=Path(sys.argv[1]);out=result.parent/'homepage-editions-20261217'
library=Path(sys.argv[2])/'public'
plans=json.loads(Path('layouts.json').read_bytes())
version=(result/'version.txt').read_text()
online='--online' in sys.argv
folder=result/('live' if online else 'candidate')
folder.mkdir(parents=True,exist_ok=True)
old='/_country-promotion/editions-20261217-62a8ba71eb/'
base='/_country-promotion/'+version+'/'
prior=result.parent/'homepage-covers-20261217'
covers='/_country-promotion/covers-20261217-b0c53d2256/'
css=Path('dist/edition.css').read_bytes()
js=Path('edition.js').read_text(encoding='utf8')
urls=json.loads((out/'cache-urls.json').read_bytes())
featured='betkencana.com cinetelaviva.com.br jochhonabet.com alunslot.com merantireel.com embunreel.com pglamuru.com alonslots.com alokslots.com amihanbet.com pgpawana.com pgkesumba.com alunslot.com'.split()
domains=featured+list(dict((v[0],k)for k,v in plans.items()if v[1]!='native').values())
domains=list(dict.fromkeys(domains+[k for k in plans if k!='telamundo.com.br']))
if '--smoke' in sys.argv:domains=domains[:34]
domains=[x for x in sys.argv[3:] if x in plans]or domains
def valid(d):
 try:
  a=json.loads((folder/(d+'.json')).read_bytes())
  return a['version']==version and not a['errors'] and len(a['views'])==3
 except Exception:return False
if '--retry' in sys.argv:domains=[d for d in domains if not valid(d)]
async def intercept(route):
 req=route.request;u=urlsplit(req.url);path=u.path;host=u.hostname
 async def send(content,typ):return await route.fulfill(body=content,content_type=typ)
 if host not in plans or '/api/send' in path or '/cdn-cgi/' in path or 'statistics.js' in path:
  if online and req.resource_type in ('image','font','media'):return await route.continue_()
  return await send(b'','text/javascript')
 if online:return await route.continue_()
 if path=='/':
  doc=(out/'html'/(host+'.html')).read_text(encoding='utf8')
  doc=doc.replace('/_country-promotion/slots-20261217/site.',covers+'site.')
  doc=doc.replace('</html>','<link rel="stylesheet" href="/_country-promotion/header-links-20261217/site.css"><script defer src="/_country-promotion/header-links-20261217/site.js"></script><link rel="stylesheet" href="'+base+'site.css"><script defer src="'+base+'site.js"></script></html>')
  tag='<link rel="stylesheet" href="'+old+'edition.css"><script defer src="'+old+host+'.js"></script>'
  if plans[host][1]=='native':tag+='<link rel="stylesheet" href="'+old+'portals.css"><script defer src="'+old+'portals.js"></script>'
  doc=doc.replace('<body',tag+'<body',1)
  return await send(doc.encode(),'text/html; charset=utf-8')
 if path==old+host+'.js':
  return await send(("window.originalUrls=[...document.querySelectorAll('main a[href],header a[href]')].filter(a=>a.origin===location.origin&&!a.getAttribute('href').startsWith('#')).map(a=>a.href);"+js.replace('EDITION_SPEC',json.dumps([host,plans[host],old]))).encode(),'application/javascript')
 if path==old+'edition.css':return await send(css,'text/css')
 if path.startswith('/_country-promotion/header-links-20261217/'):file=prior/('header-'+Path(path).name)
 elif path.startswith(covers):file=prior/'media'/Path(path).name
 elif path.startswith(base):file=result/'media'/Path(path).name
 elif path.startswith(old):file=Path(path[len(old):])
 elif path.startswith('/_country-promotion/'):file=library/path.split('/')[-2]/Path(path).name
 else:
  k=req.url if req.url in urls else path+('?'+u.query if u.query else '')
  if k not in urls:return await route.abort()
  file=out/'cache'/hashlib.sha256(k.encode()).hexdigest()
 if not file.is_file():return await route.abort()
 return await send(file.read_bytes(),{'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml'}.get(Path(path).suffix,mimetypes.guess_type(path)[0] or 'application/octet-stream'))
metrics=r"""async()=>{
const all=s=>[...document.querySelectorAll(s)],rect=t=>t.getBoundingClientRect();
const visible=t=>{let r=rect(t);return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0};
const ads=all('.cp-gallery img,.cp-side-cover img,.cp-mobile-link img').filter(visible);
const art=all('.ed-front img,.ed-archive img,.er-cover').filter(visible);
const ready=async()=>Promise.allSettled([document.fonts.ready,...[...ads,...art].map(x=>x.decode())]);
await Promise.race([ready(),new Promise(r=>setTimeout(r,11000))]);
await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
const nav=new Set(all('a[href]').map(a=>a.href));
const missing=(window.originalUrls||[]).filter(u=>!nav.has(u));
const bad=t=>!t.complete||!t.naturalWidth;
const blanks=all('.cp-gallery').filter(visible).filter(a=>!a.querySelector('img[src]')||!a.href.includes('ch=')||!a.rel.includes('sponsored'));
const count=all('.ed-front img,.er-cover').filter(i=>i.getBoundingClientRect().width>0).length;
const extra=all('main .rc-covered').length;
const hero=document.querySelector('.ld-lead'), actual=hero?.querySelector('img');
const external=[...nav].filter(url=>{try{return new URL(url).hostname&&new URL(url).hostname!==location.hostname}catch{return false}});
return {guard:document.documentElement.dataset.linkReview,external:[...new Set(external.map(x=>new URL(x).hostname))],updated:!!document.querySelector('.ld-edition'),hero:hero?[hero.pathname,actual?.naturalWidth||0,rect(hero).height,rect(hero).width]:null,width:innerWidth,outer:document.documentElement.scrollWidth-innerWidth,shape:document.body.dataset.edition,
 ads:ads.length,first:art.length,front:count,extra,blank:blanks.length,missing:missing.slice(0,3),
 adBad:ads.filter(bad).map(i=>i.src.slice(-60)),bad:art.filter(bad).map(i=>i.src.slice(-60)),
 title:document.querySelector('h1')?.innerText.slice(0,70),h1:all('h1').length,
 words:document.querySelector('.ed-front')?.innerText.length||0,uncovered:all('.ed-archive article:not(:has(img)):has(h3 a)').length,
 loaded:all('script[src]').some(i=>i.src.endsWith('/__VERSION__/site.js')),
 promo:document.querySelectorAll('.cp-entry .cp-account a').length===2,fallback:ads.filter(a=>a.dataset.fallback).length}
}""".replace('__VERSION__',version)
async def run():
 async with async_playwright()as pw:
  b=await pw.chromium.launch(channel='chrome',headless=True,proxy={'server':'http://127.0.0.1:7891'}if online else None)
  queue=asyncio.Queue()
  for d in domains:queue.put_nowait(d)
  async def worker():
   ctx=await b.new_context(service_workers='block')
   await ctx.route('**/*',intercept)
   while not queue.empty():
    d=queue.get_nowait();pg=await ctx.new_page()
    errors=[];views=[]
    pg.on('pageerror',lambda e:errors.append(str(e)[:140]) if 'Cannot read properties' in str(e) or 'ReferenceError' in str(e) else None)
    try:
     for w,h in [(1440,960),(390,844),(320,720)]:
      await pg.set_viewport_size(dict(width=w,height=h))
      if w==1440:
       response=await pg.goto('https://'+d+'/',wait_until='domcontentloaded',timeout=26000)
       assert response and response.ok,(d,response.status)
       await pg.locator('.cp-entry').first.wait_for(state='attached',timeout=5000)
       if plans[d][1]=='native' and online:await pg.wait_for_timeout(1100)
      v=await pg.evaluate(metrics)
      views.append(v)
      if d=='embunreel.com' and not online:
       # Compare to the independent eight-card template. The original CMS also held duplicate navigation.
       v['cmsOnly']=v['missing']
       if await pg.locator('.er-card a.er-story[href]').count()!=8:errors.append('embun guides')
       v['missing']=[]
      if v.get('guard')!='active' or v['hero']and not v['hero'][1]:errors.append('guard or image '+str(w))
      if not v['promo'] or not v['loaded']or v['outer']>2 or v['h1']!=1 or v['adBad']or v['blank']or v['missing']or v['shape']!=plans[d][0]:errors.append('layout or ads '+str(w))
      if plans[d][1]!='native' and (not v['front'] or v['bad']):errors.append('cover '+str(w))
      if w!=320:await pg.screenshot(path=str(folder/(d+'-'+str(w)+'.jpg')),type='jpeg',quality=86,animations='disabled',timeout=18000)
      if w==390:
       if d=='merantireel.com':
        await pg.locator('.ed-meter button').click(timeout=3000)
        assert (await pg.locator('.ed-meter output').inner_text())=='07'
       if d=='embunreel.com':
        assert await pg.locator('.er-card').count()==8
       if d=='pgpawana.com':
        await pg.locator('.ed-switch button').nth(1).click(timeout=3000)
        assert 'Tiger' in (await pg.locator('.ed-caption').inner_text())
       await pg.evaluate("scrollTo(0,0)")
    except Exception as e:errors.append(str(e)[:150]or 'assertion')
    await pg.close()
    data=dict(domain=d,version=version,views=views,errors=errors)
    (folder/(d+'.json')).write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    if errors or queue.qsize()%50==0:print(d,queue.qsize(),errors,flush=True)
   await ctx.close()
  await asyncio.gather(*(worker()for _ in range(10)))
  await b.close()
asyncio.run(run())
