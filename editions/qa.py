import asyncio,sys,json,hashlib,mimetypes,re,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
out=Path(sys.argv[1])
plans=json.loads(Path('layouts.json').read_text(encoding='utf8'))
examples='pgpawana.com merantireel.com pgkesumba.com pglamuru.com embunreel.com'.split()
samples=list(dict((v[0],k) for k,v in plans.items()).values())
urls=json.loads((out/'cache-urls.json').read_text())
css=Path('dist/edition.css').read_bytes()
js=Path('edition.js').read_text(encoding='utf8')
ads=Path('../public/promotions-20261216')
base='/_country-promotion/ed-qa/'
online='--online' in sys.argv
log=out/('candidate' if '--candidate' in sys.argv else 'live' if online else 'qa');log.mkdir(exist_ok=True)
smoke='--smoke' in sys.argv
targets=[s for s in sys.argv[2:] if s in plans] or (list(dict.fromkeys(examples+samples)) if smoke else list(dict.fromkeys(examples+samples+list(plans))))
# The independent, ad-free magazine has its own content and navigation checks in tela/check.py.
if online:
    targets=[d for d in targets if d!='telamundo.com.br']
if '--retry' in sys.argv:targets=[s for s in targets if not (log/(s+'.json')).exists() or any(t['errors'] for t in json.loads((log/(s+'.json')).read_text(encoding='utf8')))]
async def intercept(route):
    req=route.request;u=urlsplit(req.url);path=u.path;host=u.hostname
    async def send(body,typ):await route.fulfill(body=body,content_type=typ)
    if online and req.resource_type in ('image','font','media') and host not in plans:return await route.continue_()
    if host not in plans or '/api/send' in path or '/cdn-cgi/' in path or 'statistics.js' in path:return await send(b'','text/javascript')
    if online and '--candidate' in sys.argv and '/_country-promotion/editions-' in path and path.endswith(('.js','.css')):
        r=await route.fetch()
        body=await r.body()
        return await route.fulfill(response=r,body=body+b'\n'+Path('portals.'+path.rsplit('.',1)[1]).read_bytes())
    if online:return await route.continue_()
    if path=='/':
        html=(out/'html'/(host+'.html')).read_text(encoding='utf8')
        tag='<link rel="stylesheet" href="'+base+'edition.css"><script defer src="'+base+'edition.js"></script>'
        html=html.replace('<body',tag+'<body',1)
        return await send(html.encode(),'text/html; charset=utf-8')
    if path==base+'edition.js':
        return await send(("window.originalUrls=[...document.querySelectorAll('main a[href],header a[href]')].filter(a=>a.origin===location.origin&&!a.getAttribute('href').startsWith('#')).map(a=>a.href);"+js.replace('EDITION_SPEC',json.dumps([host,plans[host],base]))).encode(),'text/javascript; charset=utf-8')
    if path==base+'edition.css':return await send(css,'text/css')
    if path.startswith(base+'art/'):
        file=Path('art')/Path(path).name
    elif path.startswith('/_country-promotion/'):
        if path.endswith('manifest.json'):return await send(b'{}','application/json')
        file=ads/Path(path).name
    else:
        k=path+('?'+u.query if u.query else '')
        if req.url in urls:k=req.url
        if k not in urls:return await route.abort()
        file=out/'cache'/hashlib.sha256(k.encode()).hexdigest()
    if not file.is_file():return await route.abort()
    typ={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml'}.get(Path(path).suffix,mimetypes.guess_type(path)[0] or 'application/octet-stream')
    await send(file.read_bytes(),typ)
check=r'''() => {
const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)],vis=n=>n&&n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0;
const outer=document.documentElement.scrollWidth-innerWidth;
const offenders=outer>2?all('body *').filter(n=>vis(n)&&n.getBoundingClientRect().right>innerWidth+3&&!n.closest('nav,[class*=slider],.ed-prints')).map(n=>[n.className?.baseVal||n.className||n.tagName,Math.round(n.getBoundingClientRect().right)]).slice(0,4):[];
const front=q('.ed-front')||q('.ed-portal')||q('#loader');
const measure=n=>[n.className,...['left','top','width','height'].map(k=>Math.round(n.getBoundingClientRect()[k]/24))];
const oldUrls=window.originalUrls||[];
const currentUrls=new Set(all('a[href]').map(a=>a.href));
const lost=oldUrls.filter(u=>!currentUrls.has(u));
const bad=all('.ed-front img, .ed-header img').filter(n=>n.complete&&!n.naturalWidth).map(n=>n.src);
return {lost,shape:document.body.dataset.edition,outer,offenders,h1:all('h1').length,ad:!!q('[data-country-promotion]'),links:all('main a[href]').length,bad,
front:!!front, lead: q('.ed-title')?.innerText.slice(0,50), sizes:front?[measure(front),...Array.from(front.children).map(measure)]:[],
first:all('.ed-front a')[0]?.href,menu:vis(q('.ed-toggle')),empty:!!q('.ed-front .ed-prints:empty'),tracking:all('[data-website-id]').map(n=>n.dataset.websiteId),panel:all('.ed-front a').length}
}'''
async def verify(page,d,width,height,errors):
    await page.set_viewport_size({'width':width,'height':height})
    if width==1440:
        await page.goto('https://'+d+'/',wait_until='domcontentloaded',timeout=22000)
        await page.locator('body[data-edition]').wait_for(state='attached',timeout=6000)
        await page.locator('.cp-entry').first.wait_for(state='attached',timeout=6500)
    await page.evaluate('''async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.ed-front img,.ed-header img')].map(t=>t.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}''')
    data=await page.evaluate(check)
    if data.get('shape')!=plans[d][0]:errors.append('shape')
    if data['outer']>3:errors.append('overflow')
    if not data['ad']:errors.append('ad')
    if not data['front']:errors.append('front')
    if data['bad'] or data['empty']:errors.append('media')
    if data['h1']!=1:errors.append('h1')
    if plans[d][1]!='native' and (data['panel']<1 or (width<600 and not data['menu'])):errors.append('access')
    if online and plans[d][1]=='native':
        await page.wait_for_timeout(1600 if width==1440 else 550)
    if width!=320:
        await page.screenshot(path=str(log/(d+'-'+str(width)+'.jpg')),type='jpeg',quality=85,animations='disabled',timeout=12000)
    if width==390 and d in examples:
        await page.locator('.ed-toggle').click(timeout=1800)
        assert await page.locator('.ed-nav').is_visible()
        await page.locator('.ed-toggle').click(timeout=1800)
        if d=='pgpawana.com':
            await page.locator('.ed-switch button').nth(1).click(timeout=2000)
            assert 'Tiger' in await page.locator('.ed-caption').inner_text()
            assert '60ce423' in await page.locator('.ed-feature a').get_attribute('href')
        if d=='merantireel.com':
            await page.locator('.ed-meter button').click(timeout=2000)
            assert await page.locator('.ed-meter output').inner_text()=='07'
        if d=='embunreel.com':
            await page.locator('.ed-task input').first.check(timeout=2000)
            assert await page.locator('.ed-notebook output').inner_text()=='1 / 3'
    return dict(width=width,**data,errors=list(errors))
async def main():
 async with async_playwright() as p:
    browser=await p.chromium.launch(channel='chrome',headless=True,args=['--disable-gpu'],proxy={'server':'http://127.0.0.1:7891'} if online else None)
    queue=asyncio.Queue()
    for d in targets:queue.put_nowait(d)
    async def worker():
        ctx=await browser.new_context(service_workers='block')
        await ctx.route('**/*',intercept)
        while not queue.empty():
            d=queue.get_nowait();page=await ctx.new_page();records=[];bugs=[]
            page.on('pageerror',lambda e:bugs.append(str(e)[:120]))
            try:
                for w,h in [(1440,960),(390,844),(320,720)]:
                    r=await verify(page,d,w,h,bugs.copy())
                    records.append(r)
            except Exception as ex:records.append(dict(width=w,errors=[str(ex)[:190] or 'assertion']+bugs))
            finally:
                await page.close()
                (log/(d+'.json')).write_text(json.dumps(records,ensure_ascii=False),encoding='utf8')
                if any(r['errors'] for r in records) or queue.qsize()%50==0:print(d,queue.qsize(),[(r['width'],r['errors']) for r in records if r['errors']],flush=True)
        await ctx.close()
    await asyncio.gather(*(worker() for _ in range(7)))
    await browser.close()
asyncio.run(main())
