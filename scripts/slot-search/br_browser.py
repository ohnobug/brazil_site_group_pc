from br_public import tasks
from playwright.sync_api import sync_playwright
import json,sys,concurrent.futures
from pathlib import Path
stage=int(sys.argv[1])
def check(width):
    results=[]
    with sync_playwright()as pw:
        b=pw.chromium.launch(headless=True,proxy={'server':'http://127.0.0.1:7891'})
        ctx=b.new_context(viewport=dict(width=width,height=850),user_agent='SiteOwner-LinkCheck/1.0',service_workers='block')
        page=ctx.new_page()
        for d,u,own in tasks(stage):
            if u=='/sitemap.xml':continue
            if stage==3 and not (any(v['new'] for v in own) or d in ['araraemjogo.com','ipeslots.com','nexopg.com.br','faroldoslots.com.br','jogopixelbr.com.br','girodamare.com','vivapg777.com.br']):continue
            url='https://'+d+u
            try:
                page.unroute('**/*')
                page.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and r.request.url.startswith('https://'+d+'/') and r.request.resource_type in ['document','script','stylesheet','font','image'] else r.abort())
                page.goto(url,wait_until='domcontentloaded',timeout=20000)
                page.wait_for_timeout(350)
                target=page.locator('[data-guia-br]')
                target.wait_for(state='visible',timeout=3500)
                target.scroll_into_view_if_needed(timeout=3500)
                vals=target.evaluate('''el=>[el.clientWidth,el.scrollWidth-el.clientWidth,document.documentElement.scrollWidth-innerWidth,el.querySelectorAll('a').length,el.innerText.length]''')
                ok=vals[0]>170 and max(vals[1:3])<=4 and vals[3]>=1
                results.append([url,ok,vals])
                if not ok or (d in ['girobacaba.com','ipeslots.com','brisa777.com.br'] and u!='/'):page.screenshot(path=d+str(width)+'-'+str(len(results))+'.jpg',type='jpeg',quality=75,timeout=4500)
            except Exception as e:results.append([url,False,str(e)[:95]])
        b.close()
    Path(f'visual-{stage}-{width}.json').write_text(json.dumps(results),'utf8')
    print(width,len(results),[r for r in results if not r[1]][:4],flush=True)
with concurrent.futures.ThreadPoolExecutor(2)as pool:list(pool.map(check,[390,1360]))
