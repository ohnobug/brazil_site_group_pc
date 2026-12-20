"""Read public layouts in a fresh headless QA context. Block telemetry and third-party requests."""
import asyncio,sys,json
from urllib.parse import urlparse
from pathlib import Path
from playwright.async_api import async_playwright
from readers_ship import selected,keys,edits
async def main(mode):
  homes=[u for k in keys for u in selected({u:p for u,p in edits.items() if p['k']==k},1) if u.endswith('/')]
  if mode=='full':homes=list(dict.fromkeys(homes+['betkencana.com/','merantireel.com/','embunreel.com/','dalisaybet.com/','arcopg.com.br/','akashslots.com/','gintoslots.com/','pgkesumba.com/']))
  async with async_playwright() as p:
    b=await p.chromium.launch(proxy=dict(server='http://127.0.0.1:7891'))
    sem=asyncio.Semaphore(4)
    async def one(u,width):
      async with sem:
        ctx=await b.new_context(viewport=dict(width=width,height=880),is_mobile=width<600,has_touch=width<600,service_workers='block',extra_http_headers={'DNT':'1'})
        page=await ctx.new_page()
        async def route(r):
          req=r.request
          if urlparse(req.url).hostname==u[:-1] and req.method=='GET' and req.resource_type in ('script','document','stylesheet','image','font'):await r.continue_()
          else:await r.abort()
        await page.route('**/*',route)
        err=[]
        page.on('pageerror',lambda e:err.append(str(e)[:100]))
        try:
          response=await page.goto('https://'+u,wait_until='domcontentloaded',timeout=32000)
          await page.wait_for_timeout(1100)
          state=await page.evaluate("""() => {
            const visible=e=>e.getBoundingClientRect().height>0;
            const h=[...document.querySelectorAll('h1')].filter(visible)[0];
            const a=h?.closest('a') || document.querySelector('main a.mk-action,main .ed-front a.ed-action,main .reading-guide,main .generic-intro a[href]');
            return {title:document.title,lang:document.documentElement.lang,h:h?.innerText,path:a?.pathname,layout:document.body.dataset.edition,marker:!!document.querySelector('[name=reading-path]'),overflow:document.documentElement.scrollWidth>innerWidth+2,broken:[...document.images].filter(i=>visible(i)&&i.getBoundingClientRect().top<innerHeight&&i.complete&&!i.naturalWidth).length,car:document.body.innerText.includes("Elétricos"),external:[...new Set([...document.links].filter(a=>/^https?:/.test(a.protocol)&&a.origin!==location.origin).map(a=>a.hostname))]}
          }""")
          state.update(u=u,width=width,errors=err,http=response.status)
          if width==390 and u in ('betkencana.com/','mindanaoslots.com/','rangpurslots.com/','pgangsoka.com/','trevopg777.com.br/'):await page.screenshot(path=u[:-1]+'.jpg',quality=72,timeout=6500)
          return state
        except Exception as e:return dict(u=u,width=width,failed=str(e)[:110])
        finally:await ctx.close()
    res=await asyncio.gather(*(one(u,w) for u in homes for w in (390,1366)))
    for i,r in enumerate(res):
      if r.get('failed') or not r.get('marker') or r.get('broken'):
        res[i]=await one(r['u'],r['width'])
    await b.close()
    Path('browser-'+mode+'.json').write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding='utf8')
    print('total',len(res),'errors',[(r['u'],r.get('width'),r.get('failed'),r.get('errors'))for r in res if r.get('failed')or r.get('errors') or r.get('overflow')or not r.get('marker')or r.get('broken')][:8])
asyncio.run(main(sys.argv[1]))
