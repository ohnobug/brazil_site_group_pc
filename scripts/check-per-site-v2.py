from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import json
ROOT=Path(__file__).resolve().parents[1];OUT=Path('E:/brazil_site_group/reports/per-site-ads-20261216');READY=OUT/'ready-v2';selected=json.loads((ROOT/'deploy/per-site-ads-20261216/selected.json').read_text(encoding='utf8'));markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'));lookup={s['domain']:s for s in selected};catalog={}
for host in {s['host'] for s in selected}:catalog.update(json.loads((READY/host/'manifest.json').read_text(encoding='utf8')))
for s in selected:
 for fmt in ['pc','mobile']:
  with Image.open(READY/s['host']/s['domain']/(fmt+'.gif')) as im:assert im.n_frames==2 and im.info['duration']==1200
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 for site in selected+[{'domain':'unselected.test','country':'PH'}]:
  for width in [390,1440]:
   for kind in (['home','article'] if site['domain'] in lookup else ['home']):
    country=site['country'];fragment=(ROOT/'deploy/promotions-20261216'/(country+'.inc')).read_text(encoding='utf8').split("sub_filter '</html>' '",1)[1].rsplit("';",1)[0]
    para='<p>'+('A contextual explanation of the guide for a reader to understand before continuing. '*4)+'</p>'
    content='<h1>Guide</h1><article class="prose">'+para*12+'</article>' if kind=='article' else '<section><h1>Home</h1>'+para+'</section><section style="height:1000px">Library</section><details><summary>Archive</summary><div class="prose">'+para*12+'</div></details>'
    fixture='<html><head><style>body{margin:0;padding:16px}main{max-width:1000px;margin:auto}p{line-height:1.7}nav{display:flex;flex-wrap:wrap}</style></head><body><header><nav>Navigation</nav></header><main>'+content+'</main>'+fragment+'</body></html>'
    page=b.new_page(viewport={'width':width,'height':900})
    def route(r):
     url=r.request.url
     if '/per-site-v2-20261216/manifest.json' in url:r.fulfill(content_type='application/json',body=json.dumps(catalog));return
     if '/per-site-v2-20261216/' in url:
      suffix=url.split('/per-site-v2-20261216/')[1].split('?')[0];domain,name=suffix.split('/');file=READY/lookup[domain]['host']/domain/name;r.fulfill(content_type='image/gif' if name.endswith('.gif') else 'image/webp',body=file.read_bytes());return
     if '/_country-promotion/' in url:
      name=url.split('/_country-promotion/')[1].split('?')[0];file=ROOT/'public/promotions-20261216'/name;r.fulfill(content_type='application/javascript' if name.endswith('.js') else 'text/css' if name.endswith('.css') else 'image/gif' if name.endswith('.gif') else 'image/webp',body=file.read_bytes());return
     r.fulfill(content_type='text/html',body=fixture)
    page.route('**/*',route);page.add_init_script("window.events=[];window.umami={track:(n,d)=>events.push({n,d})};document.addEventListener('click',e=>e.preventDefault(),true)");page.goto('http://'+site['domain'],wait_until='networkidle');page.wait_for_function('window.countryPromotionAssetsReady')
    image=page.locator('#country-promotion img');image.scroll_into_view_if_needed();page.wait_for_function('document.querySelector("#country-promotion img").naturalWidth>0')
    if site['domain'] in lookup:
     assert image.evaluate('(n)=>n.currentSrc').endswith('/'+('mobile' if width==390 else 'pc')+'.gif')
     assert page.locator('html').get_attribute('data-per-site-ad')==catalog[site['domain']]['family']
     page.locator('#country-promotion a').click();assert any(e['n']=='promotion_click' and e['d']['creative'].startswith('site-v2-') for e in page.evaluate('events'))
     page.emulate_media(reduced_motion='reduce');page.wait_for_function('(suffix)=>document.querySelector("#country-promotion img").currentSrc.endsWith(suffix)',arg='/'+('mobile' if width==390 else 'pc')+'-a.webp')
    else:assert 'ph-wide.gif' in image.evaluate('(n)=>n.currentSrc') and not page.locator('html').get_attribute('data-per-site-ad')
    assert page.locator('#country-promotion a').get_attribute('href')==markets[country]['url']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not page.locator('details:not([open]) #country-promotion').count()
    results.append({'domain':site['domain'],'country':country,'width':width,'page':kind,'passed':True});page.close()
 b.close()
(OUT/'browser-v2-tests.json').write_text(json.dumps(results,indent=2),encoding='utf8');print(json.dumps({'cases':len(results),'allPassed':True,'liveEvents':0}))
