"""Read only. Avoid counting these visits or loading third parties."""
from pathlib import Path
import json,sys,asyncio,hashlib,re,os
from playwright.async_api import async_playwright
from urllib.parse import urlsplit
from draft import words
stories=json.loads(Path(__file__).with_name('batch.json').read_bytes())
for domain,rows in json.loads(Path(__file__).with_name('second.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('third.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('fourth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('fifth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('sixth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('seventh.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('eighth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('tenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('ninth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentyfourth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('eleventh.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twelfth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('thirteenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('fourteenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('fifteenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('sixteenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('seventeenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('eighteenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('nineteenth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentieth.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentyfirst.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentysecond.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentythird.json').read_bytes()).items():
 stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentyfifth.json').read_bytes()).items():stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentysixth.json').read_bytes()).items():stories[domain].update(rows)
for domain,rows in json.loads(Path(__file__).with_name('twentyseventh.json').read_bytes()).items():stories[domain].update(rows)
out=Path('public27')
out.mkdir(exist_ok=True)
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(proxy={'server':os.getenv('LOCAL_WEB_PROXY','http://127.0.0.1:7891')})
  sem=asyncio.Semaphore(4)
  async def test(d,t,x,w):
   async with sem:
    k=str(out/(d.split('.')[0]+'-'+x['id']))
    ctx=await b.new_context(viewport=dict(width=w,height=930 if w>500 else 860),extra_http_headers={'DNT':'1'},service_workers='block',device_scale_factor=1)
    page=await ctx.new_page()
    async def block(route):
     r=route.request;u=urlsplit(r.url)
     if u.hostname==d and r.method=='GET' and r.resource_type in ('document','stylesheet','image','font') and not u.path.startswith('/api/'):return await route.continue_()
     return await route.abort()
    await page.route('**/*',block)
    url='https://'+d+t
    try:
     resp=await page.goto(url,wait_until='domcontentloaded',timeout=35000)
     await page.wait_for_selector('.pt969',timeout=6000)
     imgs=page.locator('.pt969 figure img')
     assert await imgs.count()==2
     for img in await imgs.all():
      await img.evaluate("async i=>{i.loading='eager';await i.decode()}")
     r=await page.evaluate("""()=>({lang:document.documentElement.lang,summary:document.querySelector('meta[name="description"]')?.content,captions:[...document.querySelectorAll('.pt969 figcaption')].map(e=>e.textContent),headings:[...document.querySelectorAll('.pt969 h2')].map(e=>e.textContent),w:document.documentElement.scrollWidth,h1:[...document.querySelectorAll('h1')].map(e=>e.textContent),stats:document.querySelectorAll('[data-website-id]').length,body:[...document.querySelectorAll('.pt969 p')].map(e=>e.textContent).join(' '),canon:document.querySelector('link[rel=canonical]')?.href,index:!document.querySelector('meta[name=robots]')?.content.includes('noindex'),pics:[...document.querySelectorAll('.pt969 figure img')].map(i=>[i.getAttribute('src'),i.naturalWidth,i.clientWidth,i.alt]),links:document.querySelectorAll('.pt969 a').length})""")
     body=r.pop('body')
     r.update(url=page.url,status=resp.status,words=words(body),digest=hashlib.sha256(body.encode()).hexdigest())
     r['ok']=r['status']==200 and r['url']==r['canon']==url and r['w']==w and r['h1']==[x['titulo']] and r['stats']==1 and r['index'] and not r['links'] and r['words']==x['words']>=1200 and r['digest']==x['digest'] and all(src==('/_pt969-images/' if a.get('local') else '/_country-promotion/slots-gallery-20261217/')+a['file'] and nw>0 and 0<cw<=w and alt==a['desc'] for a,(src,nw,cw,alt) in zip(x['art'],r['pics']))
     if x.get('art') and x['art'][0].get('caption')=='Exemplo visual para leitura da arte.':
      r['localizado']=r['lang']=='pt-BR' and r['headings']==[part['h'] for part in x['secoes']] and len(r['captions'])==2 and all(a['title'] in t and t.endswith(a['caption']) for a,t in zip(x['art'],r['captions']))
      r['ok']=r['ok'] and r['localizado'] and r['summary']==x['resumo']
     await page.screenshot(path=k+'-'+str(w)+'.jpg',quality=84)
     await imgs.first.evaluate("i=>i.scrollIntoView({block:'center',behavior:'instant'})")
     await page.wait_for_timeout(250)
     await page.screenshot(path=k+'-figure-'+str(w)+'.jpg',quality=85)
    except Exception as ex:r=dict(url=url,error=str(ex)[:175],ok=False)
    await ctx.close()
    print(k,w,r['ok'],r.get('error',''),flush=True)
    Path(k+'-'+str(w)+'.json').write_text(json.dumps(r,ensure_ascii=False),'utf8')
    return r['ok']
  done=await asyncio.gather(*(test(d,t,x,w) for d,rows in stories.items() if len(sys.argv)==1 or d.split('.')[0] in sys.argv[1:] for t,x in rows.items() for w in (390,1366)))
  await b.close()
  if not all(done):sys.exit(1)
asyncio.run(main())
