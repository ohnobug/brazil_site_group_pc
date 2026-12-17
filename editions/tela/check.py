import json, sys
from urllib.parse import urlparse
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).parent/'site'
out=Path(sys.argv[1])
online = '--online' in sys.argv
target = out/('live' if online else 'candidate')
host='telamundo.com.br'
base='https://'+host
data=json.loads((root/'catalogo.json').read_text(encoding='utf8'))
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',proxy={'server':'http://127.0.0.1:7891'} if online else None)
    context=browser.new_context(locale='pt-BR',service_workers='block')
    errors=[]
    def handle(route):
        u=urlparse(route.request.url)
        if u.hostname=='stats.brasilgiro.com' and u.path=='/script.js':
            route.fulfill(status=200,content_type='application/javascript',body='')
        elif u.hostname!=host:
            errors.append(u.hostname);route.abort()
        elif online: route.continue_()
        else: route.fulfill(path=str(root/(u.path[1:] or 'index.html')))
    context.route('**/*',handle)
    pg=context.new_page()
    pg.on('pageerror',lambda ex:errors.append(str(ex)))
    def visit(path):
        response=pg.goto(base+path,timeout=30000)
        assert response.status==200 and pg.url==base+path,(pg.url,response.status)
        assert pg.evaluate("Array.from(document.links).every(a=>a.origin===location.origin)")
        assert '独立图片编辑器' not in pg.content()
        assert not any(x in pg.content().lower() for x in ['_country-promotion','?ch=','data-country-promotion','y6s7.','patchy.js','apostas'])
    def check():
        pg.evaluate("document.fonts.ready")
        pg.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))")
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth && document.querySelectorAll('h1').length===1"),pg.url
        assert not errors,errors
    visit('/')
    for w,h in [(1440,900),(390,844),(320,720)]:
        pg.set_viewport_size(dict(width=w,height=h))
        pg.evaluate("scrollTo(0,0)")
        check()
        if w!=320:pg.screenshot(path=str(target/f'{host}-{w}.jpg'),quality=90)
        pg.locator('#find').click()
        pg.locator('dialog input').fill("estacao")
        pg.locator('#results a').first.wait_for(timeout=6000)
        pg.locator('#close').click()
        pg.locator('#filters button').nth(1).click()
        assert pg.locator('.card:visible').count()==2
        pg.locator('#filters button').first.click()
        pg.locator('.card button').first.click()
        pg.locator('#library').click()
        expect(pg.locator('.card:not([hidden])')).to_have_count(1)
        pg.locator('.card:visible button').click()
        assert pg.locator('#empty').is_visible()
        pg.locator('.games a').last.click()
        expect(pg.locator('.card:not([hidden])')).to_have_count(2)
        pg.locator('#filters button').first.click()
        results.append(dict(width=w,errors=[],ad=False,shape='revista'))
    for slug,game,title in data:
        visit('/'+slug+'.html')
        assert pg.locator('h1').inner_text()==title
        for w in [320,390,1440]:
            pg.set_viewport_size(dict(width=w,height=900))
            check()
        if slug==data[0][0]:
            pg.screenshot(path=str(target/'revista-article.jpg'),quality=88)
            pg.locator('[data-save]').click()
            pg.reload()
            assert pg.locator('[data-save]').get_attribute('aria-pressed')=='true'
    if online:
        for path in ['/patchy.html','/index.html','/contact']:visit(path)
        for path in ['/_country-promotion/festival-20261217/site.js','/patchy.wasm']:
            assert context.request.get(base+path).status==404
    browser.close()
(target/(host+'.json')).write_text(json.dumps(results))
print('OK',online,len(data),'articles, 3 sizes, local links, filters, search, saved, no campaign tags')
