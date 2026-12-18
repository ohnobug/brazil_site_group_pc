"""Playwright layout checks with local assets before releases or with deployed assets afterwards."""
from style_build import *
import asyncio,mimetypes,collections
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
ed=Path('C:/Users/22815/.codex/worktrees/homepage-editions-20261217/pc/editions')
layouts=read(ed/'layouts.json')
covers=out.parent/'homepage-covers-20261217'
lead=out.parent/'lead-covers-20261217'
edition=(ed/'edition.js').read_text(encoding='utf8')
live='live'in sys.argv
spot='spot'in sys.argv
folder=out/('online'if live else 'preview')
folder.mkdir(exist_ok=True)
async def route(r):
    req=r.request;u=urlsplit(req.url);d=u.hostname;p=u.path;fn=Path(p).name
    if d not in theme or req.resource_type not in ('image','document','script','stylesheet','font') or any(x in p for x in ['statistics','/cdn-cgi/','/api/send']):return await r.abort()
    if live:return await r.continue_()
    if req.resource_type=='document'and p=='/':return await r.fulfill(body=render(d),content_type='text/html;charset=utf-8')
    ctype=mimetypes.guess_type(p)[0]or'application/octet-stream'
    async def send(b):return await r.fulfill(body=b,content_type=ctype)
    if '/'+version+'/'in p:return await send(styles[fn.split('.')[-1]] if fn.startswith('display.') else assets[fn])
    if '/editions-'in p:
        if fn==d+'.js':return await send(edition.replace('EDITION_SPEC',json.dumps([d,layouts[d],p.rsplit('/',1)[0]+'/'])).encode())
        f=ed/'dist'/fn if fn=='edition.css' else ed/'art'/fn if '/art/'in p else ed/fn
    elif '/covers-20261217-'in p:f=covers/'media'/fn
    elif '/lead-20261217-'in p:f=lead/'media'/fn
    elif '/header-links-'in p:f=covers/('header-'+fn)
    elif '/_country-promotion/'in p:
        if req.resource_type=='image':return await send((covers/'media/224-1.webp').read_bytes())
        return await r.abort()
    else:
        k=req.url if req.url in urls else p+('?'+u.query if u.query else '')
        f=cache/'cache'/sha(k.encode())
    if not f.exists():return await r.abort()
    return await send(f.read_bytes())
metric=r"""async () => {
  const all=s=>[...document.querySelectorAll(s)], vis=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
  const imgs=all('.mk-show img,.ed-front img').filter(i=>vis(i)&&!i.closest('.cp-extra,[data-country-promotion]'));
  for (const i of imgs) i.loading='eager';
  await Promise.race([Promise.allSettled(imgs.map(i=>i.decode())),new Promise(r=>setTimeout(r,2600))]);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const wide=document.documentElement.scrollWidth-innerWidth;
  const main=document.querySelector('main');
  const area=document.querySelector('.mk-feature,.ed-front');
  const probe=document.querySelector('.mk-find input');
  let filter=true;
  if(probe){
    probe.value='__empty__';probe.dispatchEvent(new Event('input'));
    filter=!all('.mk-list>a,.mk-query>a').some(vis);
    probe.parentElement.querySelector('button').click();probe.blur();
  }
  const bad=all('a[href],form[action]').filter(e=>e.hostname&&e.hostname!==location.hostname&&/^https?:/.test(e.protocol)&&!e.closest('[data-country-promotion],[data-promotion-placement],.cp-entry,.cp-float,.cp-extra')&&!e.rel.includes('sponsored'));
  const target=document.querySelector('[data-country-promotion] a')?.href;
  const adbad=all('a[rel~="sponsored"],[data-country-promotion] a,.cp-entry a').some(a=>a.href!==target);
  const checked=imgs.filter(vis);
  return {region:document.body.dataset.market,sel:!!main?.dataset.mkSelection,shape:document.body.dataset.edition,guard:document.documentElement.dataset.linkReview,
  h1:document.querySelector('h1')?.innerText,outer:wide,first:checked.filter(i=>i.naturalWidth>0 && i.getBoundingClientRect().top<innerHeight).length,
  broken:checked.filter(i=>!i.naturalWidth).map(i=>i.src).slice(0,3),lead:area?.getBoundingClientRect().height,filter,adbad,bad:bad.map(e=>e.hostname).slice(0,4),
  pix:/\bpix\b|R\$/i.test(main?.innerText||''),ads:all('[data-country-promotion]').length,
  spills:wide>1?all('body *').filter(i=>vis(i)&&i.getBoundingClientRect().right>innerWidth+3).slice(0,6).map(e=>e.tagName+'.'+e.className):[]};
}"""
async def run():
    async with async_playwright()as pw:
        browser=await pw.chromium.launch(channel='chrome',headless=True,proxy={'server':'http://127.0.0.1:7891'}if live else None)
        todo=asyncio.Queue()
        ds=[d for d in sys.argv[1:]if d in theme] or sorted(pilots if spot else theme)
        for d in ds:todo.put_nowait(d)
        fail=[];n=0
        async def worker():
            nonlocal n
            ctx=await browser.new_context(service_workers='block',accept_downloads=False)
            await ctx.route('**/*',route)
            while not todo.empty():
                d=todo.get_nowait();pg=await ctx.new_page();issues=[];tests=[]
                pg.on('pageerror',lambda e:issues.append('js '+str(e)[:110]))
                try:
                    for i,w in enumerate([1440,390,768,1024,375]if spot else [1440,390]):
                        await pg.set_viewport_size(dict(width=w,height=900 if w>=768 else 844))
                        if not i or spot:
                            res=await pg.goto('https://'+d+'/',wait_until='domcontentloaded',timeout=28000)
                            assert res.status==200
                        await pg.wait_for_timeout(170 if live else 55)
                        x=await pg.evaluate(metric);x['width']=w;tests.append(x)
                        if x.get('region')!=theme[d]['r'] or x['sel']!=(d in pages) or x.get('guard')!='active':issues.append('version')
                        if x['outer']>1:issues.append('overflow')
                        if not x['filter']:issues.append('filter')
                        if x['adbad'] or x['ads']!=1 or (x['bad'] and d not in separate):issues.append('navigation')
                        if x['pix'] and x['region']!='BR':issues.append('market')
                        if d in pages and (not x['first'] or x['broken']):issues.append('art')
                        if (spot or d in pilots or 'shots'in sys.argv) and w in (1440,390):
                            await pg.screenshot(path=folder/(d+'-'+str(w)+'.jpg'),type='jpeg',quality=84,timeout=18000)
                except Exception as e:issues.append(str(e)[:116])
                await pg.close()
                (folder/(d+'.json')).write_text(json.dumps(dict(d=d,issues=issues,tests=tests),ensure_ascii=False),encoding='utf8')
                n+=1
                if issues:fail.append(d)
                if n%50==0:print('done',n,len(fail),flush=True)
            await ctx.close()
        await asyncio.gather(*(worker()for _ in range(5 if not live else 7)))
        await browser.close()
        print('done',n,'fail',len(fail),fail[:12],flush=True)
asyncio.run(run())
