"""Verify the first eight live sites without creating ad click events."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import io,json
ROOT=Path(__file__).resolve().parents[1];OUT=Path('E:/brazil_site_group/reports/per-site-ads-20261216');selected=json.loads((ROOT/'deploy/per-site-ads-20261216/selected.json').read_text(encoding='utf8'));markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'));rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True,proxy={'server':'http://127.0.0.1:7891'})
 for s in selected:
  context=b.new_context(viewport={'width':1440,'height':1000});context.route('**/*',lambda r:r.abort() if r.request.method=='POST' else r.continue_());page=context.new_page()
  for width in [1440,390]:
   page.set_viewport_size({'width':width,'height':1000});response=page.goto('https://'+s['domain']+'/?ad_release=per-site-v2',wait_until='domcontentloaded',timeout=60000);assert response.status==200
   page.wait_for_function('window.countryPromotionAssetsReady===true',timeout=30000);assert page.locator('html').get_attribute('data-per-site-ad') in ['hero','gallery','feature']
   image=page.locator('#country-promotion img');image.scroll_into_view_if_needed();page.wait_for_function('document.querySelector("#country-promotion img").naturalWidth>0',timeout=30000)
   expected='/'+s['domain']+'/'+('mobile' if width==390 else 'pc')+'.gif';assert image.evaluate('(n)=>n.currentSrc').endswith(expected),(s['domain'],width,image.evaluate('(n)=>n.currentSrc'))
   assert page.locator('#country-promotion a').get_attribute('href')==markets[s['country']]['url']
   assert 'sponsored' in page.locator('#country-promotion a').get_attribute('rel');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if width==390:
    page.evaluate('scrollTo(0,800)');page.wait_for_timeout(100);assert page.locator('.cp-mobile-bar').is_visible();page.locator('.cp-mobile-close').click();assert page.locator('.cp-mobile-bar').count()==0
   else:
    r=context.request.get('https://'+s['domain']+'/_country-promotion/per-site-v2-20261216/'+s['domain']+'/pc.gif',timeout=30000);assert r.status==200 and 'image/gif' in r.headers.get('content-type','')
    with Image.open(io.BytesIO(r.body())) as gif:assert gif.n_frames==2 and gif.info['duration']==1200
   page.locator('#country-promotion').screenshot(path=str(OUT/(s['domain']+'-'+str(width)+'-live-v2.png')))
   rows.append({'domain':s['domain'],'country':s['country'],'width':width,'status':200,'family':page.locator('html').get_attribute('data-per-site-ad'),'gifLoaded':True,'correctDestination':True,'overflow':False});print(json.dumps(rows[-1]),flush=True)
  context.close()
 context=b.new_context();context.route('**/*',lambda r:r.abort() if r.request.method=='POST' else r.continue_());page=context.new_page();page.goto('https://sinagslots.com/?ad_release=per-site-v2',wait_until='domcontentloaded',timeout=60000);page.wait_for_function('window.countryPromotionAssetsReady===true');assert not page.locator('html').get_attribute('data-per-site-ad');page.locator('#country-promotion img').scroll_into_view_if_needed();page.wait_for_function('document.querySelector("#country-promotion img").naturalWidth>0');assert 'ph-wide.gif' in page.locator('#country-promotion img').evaluate('(n)=>n.currentSrc');context.close();b.close()
(OUT/'live-v2-checks.json').write_text(json.dumps({'selectedCases':rows,'unselectedLegacyFallback':True,'liveAdClicks':0},indent=2),encoding='utf8');print('8 sites / 16 viewports passed; legacy fallback passed; no live ad clicks')
