"""Exercise ad placement and delayed/capture-phase analytics without live events."""
from pathlib import Path
import html,json,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'))
script=(ROOT/'public/promotions-20261216/site.js').read_text(encoding='utf8');css=(ROOT/'public/promotions-20261216/site.css').read_text(encoding='utf8')
def variant(host):
 h=0
 for c in host:h=(h*31+ord(c))&0xffffffff
 return 'sides' if h%20==0 else 'shine' if h%20==1 else 'article'
hosts={v:next('fixture'+str(i)+'.test' for i in range(1000) if variant('fixture'+str(i)+'.test')==v) for v in ['sides','shine','article']}
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 for country in markets:
  inc=(ROOT/'deploy/promotions-20261216'/(country+'.inc')).read_text(encoding='utf8');fragment=inc.split("sub_filter '</html>' '",1)[1].rsplit("';",1)[0]
  for kind in ['home','article']:
   for v,host in hosts.items():
    width=1800 if v=='sides' else 390
    paragraph='A useful explanation with enough context for a reader to understand the subject before following a reference. '
    content='<header class="article-heading"><h1>Article title</h1></header><div class="reading-layout"><article class="prose">'+''.join('<p>'+paragraph*2+'</p>' for _ in range(5))+'</article></div>' if kind=='article' else '<section class="hero"><h1>Homepage</h1><p>'+paragraph+'</p></section><section class="cards">'+''.join('<article class="story"><p>'+paragraph+'</p></article>' for _ in range(3))+'</section>'
    folded='<details class="cms"><summary>Archived text</summary><div class="prose">'+''.join('<p>'+paragraph*3+'</p>' for _ in range(5))+'</div></details>' if kind=='home' else ''
    fixture='<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px}main{max-width:900px;margin:auto}header nav{display:flex;flex-wrap:wrap}p{line-height:1.6}</style></head><body><header><nav><a href="/">Home</a></nav></header><main>'+content+folded+'</main>'+fragment+'</body></html>'
    page=b.new_page(viewport={'width':width,'height':1000})
    def route(r):
     if 'site.js' in r.request.url:r.fulfill(content_type='application/javascript',body=script)
     elif 'site.css' in r.request.url:r.fulfill(content_type='text/css',body=css)
     elif '/_country-promotion/' in r.request.url:
      name=r.request.url.split('/_country-promotion/')[1].split('?')[0]
      r.fulfill(content_type='image/gif' if name.endswith('.gif') else 'image/webp',body=(ROOT/'public/promotions-20261216'/name).read_bytes())
     else:r.fulfill(content_type='text/html',body=fixture)
    page.route('**/*',route)
    page.add_init_script("window.records=[];document.addEventListener('click',e=>e.preventDefault(),true)")
    page.goto('http://'+host+'/',wait_until='networkidle')
    page.evaluate("document.querySelector('header nav').addEventListener('click',e=>e.stopPropagation());window.umami={track:(name,data)=>window.records.push({name,data})}")
    page.wait_for_timeout(650)
    if kind=='home':assert page.evaluate("document.querySelector('#country-promotion').closest('article,details:not([open])')===null")
    else:assert page.evaluate("document.querySelector('#country-promotion').previousElementSibling.classList.contains('article-heading')")
    page.locator('.cp-entry a').click()
    if v!='sides':page.locator('#country-promotion a').click()
    else:page.locator('.cp-right .cp-float-link').click()
    records=page.evaluate('window.records');clicks=[r for r in records if r['name']=='promotion_click'];views=[r for r in records if r['name']=='promotion_view']
    assert len(clicks)==2 and views,(country,kind,v,records)
    assert all((r['data']['creative'].startswith('flux-') or r['data']['creative']=='brand-20261216-v1') and r['data']['brand'] for r in records)
    assert page.locator('#country-promotion a').get_attribute('href')==markets[country]['url']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    results.append({'country':country,'page':kind,'variant':v,'mockClicks':len(clicks),'mockViews':len(views),'overflow':False});page.close()
 b.close()
report=Path('E:/brazil_site_group/reports/promotion-more-slots-20261216');report.mkdir(exist_ok=True)
(report/'behavior-check.json').write_text(json.dumps({'cases':results,'liveEventsSent':0},indent=2),encoding='utf8')
print(json.dumps({'cases':len(results),'allPassed':True,'liveEventsSent':0}))
