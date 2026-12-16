"""Read-only browser release checks; block analytics POSTs and never click live ads."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,io
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
REPORT=Path('E:/brazil_site_group/reports/promotion-more-slots-20261216')
markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'))
samples=[('koinseroja.com','ID'),('perlasslots.com','PH'),('khulnaslots.com','BD'),('nexopg.com.br','BR'),('fichacarioca.com','BR'),('akashslotsbd.com','BD')]
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True,proxy={'server':'http://127.0.0.1:7891'})
 for host,country in samples:
  context=b.new_context(viewport={'width':1440,'height':1000})
  context.route('**/*',lambda r:r.abort() if r.request.method=='POST' else r.continue_())
  page=context.new_page()
  for width in [1440,390]:
   page.set_viewport_size({'width':width,'height':1000})
   response=page.goto('https://'+host+'/?release=gif2',wait_until='domcontentloaded',timeout=60000)
   page.wait_for_function('window.countryPromotionReady===true',timeout=30000)
   assert response.status==200,(host,response.status)
   assert page.locator('[data-country-promotion]').get_attribute('data-country-promotion')==country
   assert page.locator('script[src*="/_country-promotion/site.js?v=gif2"]').count()==1
   image=page.locator('#country-promotion img');image.scroll_into_view_if_needed()
   page.wait_for_function('document.querySelector("#country-promotion img").naturalWidth>0',timeout=30000)
   assert image.evaluate('(n)=>n.currentSrc.includes("-wide.gif")')
   links=page.locator('[data-promotion-placement] a').evaluate_all('(a)=>a.map(n=>({href:n.getAttribute("href"),rel:n.rel}))')
   assert links and all(a['href']==markets[country]['url'] and 'sponsored' in a['rel'] for a in links)
   assert page.locator('.cp-extra').count()>=1
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(host,width,'overflow')
   if width==390:
    page.evaluate('scrollTo(0,800)');page.wait_for_timeout(200)
    assert page.locator('.cp-mobile-bar').is_visible()
    page.locator('.cp-mobile-close').click();assert page.locator('.cp-mobile-bar').count()==0
   if width==1440:
    r=context.request.get('https://'+host+'/_country-promotion/'+country.lower()+'-wide.gif?v=gif2',timeout=30000)
    assert r.status==200 and 'image/gif' in r.headers.get('content-type','')
    with Image.open(io.BytesIO(r.body())) as gif:assert gif.n_frames==2 and gif.info['duration']==1200
    page.screenshot(path=str(REPORT/(host+'-desktop.png')),full_page=False)
   positions=page.locator('[data-promotion-placement]').evaluate_all('(a)=>a.map(n=>n.dataset.promotionPlacement)')
   results.append({'host':host,'country':country,'width':width,'status':response.status,'placements':positions,'gifLoaded':True,'linksCorrect':True,'overflow':False})
   print(json.dumps(results[-1]),flush=True)
  context.close()
 b.close()
(REPORT/'public-browser.json').write_text(json.dumps({'checks':results,'liveAdClicks':0},indent=2),encoding='utf8')
