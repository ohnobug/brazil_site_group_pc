import concurrent.futures
import html

from market_plan import save
from market_ship import prepare
from playwright.sync_api import sync_playwright


def check(width):
    tasks = {
        d: v
        for k in ["new", "br", "asia"]
        for d, v in prepare(k, 1).items()
        if v["active"]
    }
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, proxy={"server": "http://127.0.0.1:7891"})
        ctx = b.new_context(
            viewport={"width": width, "height": 850},
            user_agent="SiteOwner-LinkCheck/1.0",
            service_workers="block",
        )
        page = ctx.new_page()
        for d, x in tasks.items():
            try:
                page.unroute("**/*")
                page.route(
                    "**/*",
                    lambda r, d=d: (
                        r.continue_()
                        if r.request.method == "GET"
                        and r.request.url.startswith("https://" + d + "/")
                        and r.request.resource_type
                        in ["document", "script", "stylesheet", "font", "image"]
                        else r.abort()
                    ),
                )
                res = page.goto(
                    "https://" + d + "/", wait_until="domcontentloaded", timeout=22000
                )
                page.wait_for_timeout(450)
                a = page.evaluate(
                    """()=>{const t=document.querySelector('[data-local-edition]');return [document.documentElement.lang,document.title,t?.offsetWidth||0,t?t.scrollWidth-t.clientWidth:0,document.documentElement.scrollWidth-innerWidth,document.querySelector('meta[property="og:locale"]')?.content,document.querySelectorAll('[data-country-promotion]').length,document.querySelector('h1')?.innerText?.slice(0,64)]}"""
                )
                ok = (
                    res.status == 200
                    and a[0] == x["iso"]
                    and html.unescape(x["title"]) == a[1]
                    and (not x["local"] or a[2] > 135)
                    and max(a[3:5]) <= 4
                    and a[5] == x["iso"].replace("-", "_")
                )
                out.append([d, ok, a])
            except Exception as e:
                out.append([d, False, str(e)[:110]])
            save("browser-" + str(width) + ".json", out)
        b.close()
    print(width, len(out), [x[:2] for x in out if not x[1]], flush=True)


with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(check, [390, 1440]))
