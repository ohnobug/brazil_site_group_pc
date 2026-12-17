"""Offline Playwright checks. No requests to analytics or campaign destinations."""
from pathlib import Path
import json,sys,hashlib
from playwright.sync_api import sync_playwright
from PIL import Image
base=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
cfg=base/'deploy/promotions-20261216'
version='slots-gallery-20261217'
markets=json.loads((cfg/'markets.json').read_bytes())
countries=json.loads((cfg/'domains.json').read_bytes())
codes={'巴西':'BR','印度尼西亚':'ID','菲律宾':'PH','孟加拉国':'BD'}
def seed(host,start=2):
 for c in host:start=(31*start+ord(c))&0xffffffff
 return start
assert len(countries)==615
catalog=json.loads((base/'deploy'/version/'sources.json').read_bytes())
assert len(catalog)==len({(seed(h)+i*73)%417 for h in countries for i in (0,1,3,4)})==417
for row in catalog:
 path=base/'public'/version/(str(row['slot'])+'.webp')
 assert hashlib.sha256(path.read_bytes()).hexdigest()==row['webp']
 with Image.open(path) as im:im.load()
reports=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome')
 targets=[next(k for k,v in countries.items() if codes[v]==c) for c in markets]
 targets.append(next(k for k in countries if seed(k,0)%20==0))
 for domain in targets:
  c=codes[countries[domain]]
  fragment=(cfg/(c+'.inc')).read_text(encoding='utf8').split("sub_filter '</html>' '")[1].rsplit("';",1)[0]
  for article in [False,True]:
   para='<p>'+('Guide to game graphics and game features. '*8)+'</p>'
   body='<article class="prose">'+para*12+'</article><aside class="sidebar">Links</aside>' if article else '<section>Home</section><section style="height:960px">Stories</section>'
   html='<html lang="'+('fil' if c=='PH' else 'en')+'"><head><meta charset=utf-8><style>body{margin:0;padding:10px}main{max-width:1080px;margin:auto}p{line-height:1.7}</style></head><body><header><nav>Menu</nav></header><main>'+body+'</main>'+fragment+'</body></html>'
   page=browser.new_page()
   def intercept(route):
    if route.request.resource_type=='document':return route.fulfill(body=html,content_type='text/html')
    if '/_country-promotion/' not in route.request.url:return route.abort()
    asset=route.request.url.split('/_country-promotion/')[1]
    f=base/'public'/asset
    if f.suffix in ('.js','.css'):f=base/'public/promotions-20261216'/f.name
    return route.fulfill(path=f)
   page.route('**/*',intercept)
   errors=[]
   page.on('pageerror',lambda ex:errors.append(str(ex)))
   page.add_init_script("window.events=[];window.umami={track:(n,d)=>events.push(n)};document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true)")
   page.goto('https://'+domain+('/guide' if article else '/'))
   page.wait_for_selector('.cp-gallery',state='attached',timeout=4000)
   for width in (1440,768,375,320,1740):
    page.set_viewport_size(dict(width=width,height=880))
    data=page.evaluate("""async()=>{const all=s=>Array.from(document.querySelectorAll(s));
    let images=all('.cp-gallery img,.cp-side-cover img,.cp-mobile-link img');
    await Promise.all(images.map(i=>{i.loading='eager';return i.decode()}));
    const urls=all('[data-promotion-placement] a').map(a=>[a.getAttribute('href'),a.rel]);
    return {urls,overflow:document.documentElement.scrollWidth-innerWidth,src:images.map(i=>i.currentSrc),shown:all('#country-promotion img').filter(i=>i.clientWidth).length,placements:all('[data-promotion-placement]').map(n=>n.dataset.promotionPlacement)} }""")
    assert not errors and not data['overflow'],(domain,width,errors,data)
    assert all(a==markets[c]['url'] and 'sponsored' in r and 'nofollow' in r for a,r in data.pop('urls'))
    imgs=data.pop('src')
    assert len(imgs)==len(set(imgs)) and all(version in u for u in imgs)
    assert data['shown']==(0 if width>=1640 and seed(domain,0)%20==0 else 2 if width<600 else 3),data
    if width in (1440,375) and not article:
     page.locator('#country-promotion').screenshot(path=out/f'{domain}-{width}.jpg')
     page.locator('#country-promotion img').first.click(timeout=3000)
     assert page.evaluate('events.includes("promotion_click")')
    reports.append(dict(domain=domain,article=article,width=width,**data))
   page.set_viewport_size(dict(width=375,height=800))
   page.evaluate('scrollTo(0,document.body.scrollHeight)')
   page.locator('.cp-mobile-close').click(timeout=3000)
   assert page.locator('.cp-mobile-bar').count()==0
   page.close()
 browser.close()
(out/'qa.json').write_text(json.dumps(reports,indent=1))
print('PASS',len(reports),'viewports, 615 assignments, 417 files')
