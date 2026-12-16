from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1];markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'));out=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 for country in markets:
  inc=(ROOT/'deploy/promotions-20261216'/(country+'.inc')).read_text(encoding='utf8');fragment=inc.split("sub_filter '</html>' '",1)[1].rsplit("';",1)[0]
  for width in [390,1440]:
   for kind in ['home','article']:
    page=b.new_page(viewport={'width':width,'height':900});para='<p>'+('A detailed contextual paragraph for the reader to understand the topic and its evidence before continuing. '*3)+'</p>'
    content=('<header class="article-heading"><h1>Reading guide</h1></header><div style="display:flex;gap:20px"><article class="prose" style="min-width:0;flex:1">'+para*12+'</article><aside class="sidebar" style="width:230px;flex-shrink:0">Contents</aside></div>') if kind=='article' else '<section><h1>Home</h1>'+para+'</section><section style="height:900px">Library</section><details><summary>Archive</summary><div class="prose">'+para*12+'</div></details>'
    fixture='<html><head><style>body{margin:0;padding:16px}main{max-width:1000px;margin:auto}p{line-height:1.7}@media(max-width:760px){.sidebar{display:none}main>div{display:block!important}}</style></head><body><header><nav>Navigation</nav></header><main>'+content+'</main>'+fragment+'</body></html>'
    def route(r):
     url=r.request.url
     if '/_country-promotion/' in url:
      name=url.split('/_country-promotion/')[1].split('?')[0];file=ROOT/'public/promotions-20261216'/name
      r.fulfill(body=file.read_bytes(),content_type='application/javascript' if name.endswith('.js') else 'text/css' if name.endswith('.css') else 'image/gif' if name.endswith('.gif') else 'image/webp')
     else:r.fulfill(body=fixture,content_type='text/html')
    page.route('**/*',route);page.add_init_script("window.events=[];window.umami={track:(name,data)=>events.push({name,data})};document.addEventListener('click',e=>e.preventDefault(),true)")
    page.goto('http://expanded.test/',wait_until='networkidle')
    positions=page.locator('.cp-extra').evaluate_all('(a)=>a.map(n=>n.dataset.promotionPlacement)')
    assert ('article_middle' if kind=='article' else 'home_middle') in positions
    assert ('article_end' if kind=='article' else 'page_end') in positions
    for anchor in page.locator('.cp-extra a').all():assert anchor.get_attribute('href')==markets[country]['url']
    page.locator('.cp-extra:not(.cp-sidebar) a').first.click();assert any(e['name']=='promotion_click' and e['data']['creative'].startswith('flux-square-') for e in page.evaluate('events'))
    if width==390:
     page.evaluate('scrollTo(0,800)');page.wait_for_timeout(150);assert page.locator('.cp-mobile-bar').is_visible()
     page.locator('.cp-mobile-link').click();assert any(e['name']=='promotion_click' and e['data']['placement']=='mobile_bottom' for e in page.evaluate('events'))
     page.locator('.cp-mobile-close').click();assert page.locator('.cp-mobile-bar').count()==0
     page.reload(wait_until='networkidle');page.evaluate('scrollTo(0,800)');assert page.locator('.cp-mobile-bar').count()==0
    page.emulate_media(reduced_motion='reduce');page.reload(wait_until='networkidle');assert page.locator('#country-promotion img').evaluate('(im)=>im.currentSrc.includes(".webp")')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.locator('.cp-extra').evaluate_all('(a)=>a.every(n=>!n.closest("details:not([open])"))')
    out.append({'country':country,'width':width,'page':kind,'slots':positions,'passed':True});page.close()
 b.close()
r=Path('E:/brazil_site_group/reports/promotion-more-slots-20261216');r.mkdir(exist_ok=True);(r/'tests.json').write_text(json.dumps(out,indent=2),encoding='utf8');print(json.dumps({'cases':len(out),'passed':True,'liveClickEventsSent':0}))
