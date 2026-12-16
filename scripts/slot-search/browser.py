"""Render source responses on real hosts in Chromium with analytics and promotions' clicks blocked."""
from playwright.sync_api import sync_playwright
from sample import read,HOSTS
from ship import PILOT
import json,sys,concurrent.futures
from pathlib import Path
def test(name):
    ip=HOSTS[name][0]
    samples=[v for v in read(name+'-plan.json') if v['domain'] in PILOT]
    tasks=[]
    with sync_playwright() as p:
        br=p.chromium.launch(headless=True,args=['--no-proxy-server','--host-resolver-rules=MAP * '+ip])
        for w in [390,1360]:
            ctx=br.new_context(viewport={'width':w,'height':850},ignore_https_errors=True,service_workers='block')
            def safe(route):
                r=route.request
                if r.method!='GET' or r.url.split('/')[2] not in PILOT or r.resource_type in ('media','websocket','xhr','fetch','eventsource'):return route.abort()
                return route.continue_()
            ctx.route('**/*',safe)
            page=ctx.new_page()
            for a in samples:
                d=a['domain'];u=a['path']
                if w>1000 and u!='/':continue
                try:
                    resp=page.goto('https://'+d+u,wait_until='domcontentloaded',timeout=25000)
                    el=page.locator('[data-slot-reading]')
                    el.first.wait_for(state='visible',timeout=6000)
                    el.first.scroll_into_view_if_needed(timeout=4000)
                    page.wait_for_timeout(180)
                    val=el.first.evaluate("""s=>({title:document.title,dup:document.querySelectorAll('[data-slot-reading]').length,over:document.documentElement.scrollWidth-innerWidth,width:s.clientWidth,box:s.scrollWidth-s.clientWidth,h1:document.querySelectorAll('h1').length,ad:!!document.querySelector('[data-country-promotion]'),color:getComputedStyle(s).color})""")
                    ok=resp.status==200 and val['dup']==1 and val['title']==a['title'] and val['over']<=3 and val['box']<=2 and val['width']>160 and val['h1']==1
                    tasks.append([d,u,w,ok,val])
                    if u=='/' or not ok or len(tasks)<5: page.screenshot(path=f'{d}-{w}-{len(tasks)}.jpg',type='jpeg',quality=73,timeout=5000)
                except Exception as e:tasks.append([d,u,w,False,str(e)[:145]])
            ctx.close()
        br.close()
    Path(name+'-browser.json').write_text(json.dumps(tasks,ensure_ascii=False),'utf8')
    print(name,len(tasks),sum(t[3] for t in tasks),[t[:4] for t in tasks if not t[3]][:2],flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(test,sys.argv[1:] or HOSTS))
