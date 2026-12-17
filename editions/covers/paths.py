"""Check live/candidate article pages and the actual fallback chain without following ad links."""
import asyncio, json, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
out=Path(sys.argv[1])
live='--live' in sys.argv
v=(out/'version.txt').read_text()
targets=['alonslots.com/articles/editorial-d9d6a8ce1bff','merantireel.com/panduan/panduan-permainan-slot','embunreel.com/akun/daftar-periksa-pendaftaran-akun','pglamuru.com/read/ad55dffed13ea094','alokslots.com/tulona-dragon-hatch-vs-charge-buffalo.html','arcopg.com.br/articles/editorial-008eb2f269e3']
async def test():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(channel='chrome',proxy={'server':'http://127.0.0.1:7891'})
  async def one(path,breakage=0):
   host=path.split('/')[0]
   pg=await b.new_page(viewport=dict(width=390,height=844))
   errors=[];broken=[]
   pg.on('pageerror',lambda e:errors.append(str(e)[:90]))
   async def route(r):
    u=urlsplit(r.request.url)
    if u.hostname!=host:
     if r.request.is_navigation_request():errors.append('outside navigation')
     return await r.abort()
    p=u.path
    if breakage and p.endswith('/401.webp')and breakage>1:return await r.abort()
    if breakage and p.endswith('-401.webp'):
     broken.append(p);return await r.abort()
    if not live and '/_country-promotion/' in p and (v in p or p.endswith(('/site.js','/site.css'))):
     return await r.fulfill(path=str(out/'media'/Path(p).name))
    await r.continue_()
   await pg.route('**/*',route)
   try:
    res=await pg.goto('https://'+path,wait_until='domcontentloaded',timeout=30000)
    assert res.ok,res.status
    await pg.locator('.cp-gallery').first.wait_for(state='attached',timeout=8000)
    await pg.evaluate("document.fonts.ready")
    if breakage:
     im=pg.locator('.cp-gallery img[data-slot="401"]').first
     await im.scroll_into_view_if_needed(timeout=7000)
     await im.evaluate("async i=>{for(let j=0;j<90&&!i.naturalWidth;j++)await new Promise(r=>setTimeout(r,140))}")
     assert await im.get_attribute('data-fallback')==str(breakage)
     assert await im.evaluate('i=>i.naturalWidth>0')
     assert broken
     return dict(path=path,failures=breakage,recovered=True)
    data=await pg.evaluate("""async()=>{
     const hits=[...document.querySelectorAll('main img')].filter(x=>!x.closest('.cp-gallery,.cp-extra,aside,.related,.r-card,.story,footer,header nav'));
     const i=hits[0];if(i){i.loading='eager';await i.decode().catch(()=>{})}
     return {cover:i?.src.slice(-90),width:i?.naturalWidth,ads:document.querySelectorAll('a.cp-gallery[rel~=sponsored][href*="ch="]').length,
      h1:document.querySelector('h1')?.innerText,over:document.documentElement.scrollWidth-innerWidth}
    }""")
    assert data.get('width') and data['ads'] and data['over']<=2 and not errors,(data,errors)
    await pg.screenshot(path=str(out/(('public-' if live else 'test-')+host+'-story.jpg')),quality=80)
    return dict(path=path,**data)
   finally:await pg.close()
  results=await asyncio.gather(*(one(s)for s in targets),one('merantireel.com/',1),one('merantireel.com/',2),return_exceptions=True)
  await b.close()
  for x in results:print(str(x)[:210])
  assert not any(isinstance(x,Exception) for x in results)
  (out/('paths-live.json' if live else 'paths-candidate.json')).write_text(json.dumps(results,ensure_ascii=False),encoding='utf8')
asyncio.run(test())
