"""Read target-site artwork references and preserve their source URLs."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin
import json,subprocess,sys
OUT=Path('E:/brazil_site_group/reports/per-site-ads-20261216/brand-assets');OUT.mkdir(exist_ok=True)
TARGETS={'ID':'https://s6w5.zh1-j9.com?ch=12135','PH':'https://e1x3g6k1.com?ch=77419','BD':'https://f3u7c7k8.com?ch=13925','BR':'https://y6s7.z9z4l8s8.com?ch=24446'}
selected=sys.argv[1:] or list(TARGETS)
with sync_playwright() as p:
 for country in selected:
  folder=OUT/country;folder.mkdir(exist_ok=True)
  proxy='socks5://127.0.0.1:17892' if country=='BR' else 'http://127.0.0.1:7891'
  browser=p.chromium.launch(channel='chrome',headless=True,proxy={'server':proxy});page=browser.new_page(viewport={'width':1440,'height':1100});page.goto(TARGETS[country],wait_until='domcontentloaded',timeout=60000);page.wait_for_timeout(2300)
  for selector in ['.close-icon','ion-icon.close']:
   for node in page.locator(selector).all():
    if node.is_visible():
     try:node.click(timeout=1000);page.wait_for_timeout(150)
     except Exception:pass
  for step in range(6):page.mouse.move(720,700);page.mouse.wheel(0,750);page.wait_for_timeout(250)
  images=page.locator('ion-img,img').evaluate_all('(a)=>a.map(n=>({src:n.currentSrc||n.src||n.getAttribute("src"),cls:n.className,width:n.naturalWidth||0,height:n.naturalHeight||0})).filter(n=>n.src)');base=page.url
  for image in images:image['src']=urljoin(base,'/'+image['src'] if image['src'].startswith('upload-buckets/') else image['src'])
  logo=sorted([x for x in images if ('logo' in x['cls'] or 'h-[2.25rem]' in x['cls']) and 'platform' not in x['cls']],key=lambda x: x['width']/max(1,x['height']),reverse=True)[0]
  urls=list(dict.fromkeys(x['src'] for x in images if 'game-logo.' in x['src'] or '/prod/style' in x['src']))[:24]
  (folder/'images-debug.json').write_text(json.dumps(images,ensure_ascii=False,indent=2),encoding='utf8')
  if len(urls)<3:print(json.dumps({'country':country,'warning':'Game covers not loaded; saved source inventory for follow-up'}),flush=True)
  records=[{'file':'logo.png','url':logo['src'],'kind':'advertiser-logo'}]+[{'file':'game-'+str(i)+'.jpg','url':url,'kind':'game-cover','gameKey':url.rsplit('/',1)[-1].rsplit('.',1)[0]} for i,url in enumerate(urls)]
  def fetch(record):
   dest=folder/record['file'];args=['curl.exe','--silent','--show-error','--fail','--location','--max-time','40']
   args+=['--socks5-hostname','127.0.0.1:17892'] if country=='BR' else ['--proxy','http://127.0.0.1:7891']
   r=subprocess.run(args+['--output',str(dest),record['url']],capture_output=True,text=True,timeout=45);assert r.returncode==0,(record['file'],r.stderr);assert dest.stat().st_size>2000
   record['bytes']=dest.stat().st_size;return record
  with ThreadPoolExecutor(max_workers=4) as pool:records=list(pool.map(fetch,records))
  (folder/'sources.json').write_text(json.dumps({'country':country,'target':TARGETS[country],'finalUrl':base,'title':page.title(),'assets':records},ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps({'country':country,'title':page.title(),'covers':len(urls)}),flush=True);browser.close()
