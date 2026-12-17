from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import json
ROOT=Path(__file__).resolve().parents[1];OUT=Path('E:/brazil_site_group/reports/fullbleed-slot-art-20261217');READY=ROOT/'public/zodiac-20261217/sites';selected=json.loads((ROOT/'deploy/per-site-ads-20261216/selected.json').read_text(encoding='utf8'));markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'));lookup={s['domain']:s for s in selected};catalog={}
for host in {s['host'] for s in selected}:catalog.update(json.loads((READY/host/'manifest.json').read_text(encoding='utf8')))
for s in selected:
 for fmt in ['pc','mobile']:
  with Image.open(READY/s['host']/s['domain']/(fmt+'.gif')) as im:assert im.n_frames==2 and im.info['duration']==1200
for gif in (ROOT/'public/zodiac-20261217').rglob('*.gif'):
 with Image.open(gif) as im:
  assert im.n_frames==2 and im.info['duration']==1200,gif
  im.seek(1); im.load()
 with Image.open(gif.with_name(gif.stem+'-a.webp')) as im:im.load()
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 for site in selected+[{'domain':'ph15.test','country':'PH'}]+[{'domain':k+'.test','country':('PH' if k=='fil' else k.upper())} for k in ('ph','fil','bd','br','id')]:
  for width in [390,1440]:
   for kind in (['home','article'] if site['domain'] in lookup else ['home']):
    country=site['country'];fragment=(ROOT/'deploy/promotions-20261216'/(country+'.inc')).read_text(encoding='utf8').split("sub_filter '</html>' '",1)[1].rsplit("';",1)[0]
    para='<p>'+('A contextual explanation of the guide for a reader to understand before continuing. '*4)+'</p>'
    content='<h1>Guide</h1><article class="prose">'+para*12+'</article>' if kind=='article' else '<section><h1>Home</h1>'+para+'</section><section style="height:1000px">Library</section><details><summary>Archive</summary><div class="prose">'+para*12+'</div></details>'
    fixture='<html><head><meta charset="utf-8"><style>body{margin:0;padding:16px}main{max-width:1000px;margin:auto}p{line-height:1.7}nav{display:flex;flex-wrap:wrap}</style></head><body><header><nav>Navigation</nav></header><main>'+content+'</main>'+fragment+'</body></html>'
    if site['domain']=='fil.test':fixture=fixture.replace('<html>','<html lang="fil-PH">')
    page=b.new_page(viewport={'width':width,'height':900})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
     url=r.request.url
     if '/zodiac-20261217/sites/manifest.json' in url:r.fulfill(content_type='application/json',body=json.dumps(catalog));return
     if '/zodiac-20261217/sites/' in url:
      suffix=url.split('/zodiac-20261217/sites/')[1].split('?')[0];domain,name=suffix.split('/');file=READY/lookup[domain]['host']/domain/name;r.fulfill(content_type='image/gif' if name.endswith('.gif') else 'image/webp',body=file.read_bytes());return
     if '/_country-promotion/' in url:
      name=url.split('/_country-promotion/')[1].split('?')[0];file=ROOT/'public/promotions-20261216'/Path(name).name if name.endswith(('.js','.css')) else ROOT/'public'/name;r.fulfill(content_type='application/javascript' if name.endswith('.js') else 'text/css' if name.endswith('.css') else 'image/gif' if name.endswith('.gif') else 'image/webp',body=file.read_bytes());return
     r.fulfill(content_type='text/html',body=fixture)
    page.route('**/*',route);page.add_init_script("window.events=[];window.umami={track:(n,d)=>events.push({n,d})};document.addEventListener('click',e=>e.preventDefault(),true)");page.goto('http://'+site['domain'],wait_until='domcontentloaded');page.wait_for_function('window.countryPromotionAssetsReady')
    animals=page.locator('[data-animal]').evaluate_all('(nodes)=>nodes.map(x=>x.dataset.animal)')
    assert len(animals)==len(set(animals)) and len(animals)>=3,animals
    assert '-icon-a.webp' in page.locator('.cp-mobile-link img').get_attribute('src')
    image=page.locator('#country-promotion img');image.scroll_into_view_if_needed();page.wait_for_function('document.querySelector("#country-promotion img").naturalWidth>0')
    if site['domain'] in lookup:
     assert image.evaluate('(n)=>n.currentSrc').endswith('/'+('mobile' if width==390 else 'pc')+'.gif')
     assert page.locator('html').get_attribute('data-per-site-ad')==catalog[site['domain']]['family']
     page.locator('#country-promotion a').click();assert any(e['n']=='promotion_click' and e['d']['creative'].startswith('site-v2-') for e in page.evaluate('events'))
     page.emulate_media(reduced_motion='reduce');page.wait_for_function('(suffix)=>document.querySelector("#country-promotion img").currentSrc.endsWith(suffix)',arg='/'+('mobile' if width==390 else 'pc')+'-a.webp')
    else:
     prefix='ph' if site['domain']=='ph15.test' else site['domain'].split('.')[0]
     assert prefix+'-'+page.locator('#country-promotion').get_attribute('data-animal')+('-square.gif' if width==390 else '-wide.gif') in image.evaluate('(n)=>n.currentSrc')
     assert not page.locator('html').get_attribute('data-per-site-ad')
    copy=json.loads((ROOT/'deploy/per-site-ads-20261216/copy.json').read_text(encoding='utf8'))['FIL' if site['domain']=='fil.test' else country]
    assert copy['entry'] in page.locator('.cp-entry-link').inner_text(),(site['domain'],page.locator('.cp-entry-link').inner_text(),copy['entry'])
    assert all(t in image.get_attribute('alt') for t in (copy['brand'],copy['headlines'][0],copy['entry']))
    assert page.locator('#country-promotion a').get_attribute('rel').startswith('sponsored')
    if width==390:
     assert copy['entry'] in page.locator('.cp-mobile-link strong').inner_text()
     assert abs(image.bounding_box()['width']-image.bounding_box()['height'])<1
    assert page.locator('#country-promotion a').get_attribute('href')==markets[country]['url']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not page.locator('details:not([open]) #country-promotion').count()
    if site['domain']=='ph15.test':
     page.set_viewport_size({'width':1800,'height':950})
     sides=page.locator('.cp-side-art')
     assert sides.count()==2 and sides.first.is_visible() and sides.last.is_visible()
     urls=sides.evaluate_all('(nodes)=>nodes.map(n=>n.style.backgroundImage)')
     assert len(set(urls))==2 and all('-tall.gif' in v for v in urls)
     assert page.locator('#country-promotion').is_hidden()
    assert not errors,errors
    results.append({'domain':site['domain'],'country':country,'width':width,'page':kind,'passed':True});page.close()
 b.close()
(OUT/'browser-v2-tests.json').write_text(json.dumps(results,indent=2),encoding='utf8');print(json.dumps({'cases':len(results),'allPassed':True,'liveEvents':0}))
