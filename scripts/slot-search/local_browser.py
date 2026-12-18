import concurrent.futures
import html
import sys

from local_ship import prepare
from market_plan import save
from playwright.sync_api import sync_playwright


def check(width):
    tasks = []
    for k in ["asia", "br", "new"]:
        for d, x in prepare(k, 1).items():
            if not x["active"]:
                continue
            pages = x["pages"]
            for kind in ["copies", "links", "title"]:
                choices = [
                    (u, y)
                    for u, y in pages.items()
                    if not y.get("xml")
                    and (
                        (
                            "copies"
                            if y["oldcount"] > 1
                            else "links"
                            if y["links"]
                            else "title"
                        )
                        == kind
                    )
                ]
                if choices:
                    tasks.append(
                        (d, *max(choices, key=lambda pair: len(pair[1]["links"])))
                    )
    if len(sys.argv) > 1:
        tasks = [
            (d, "/games", x["pages"]["/games"])
            for k in ["br", "asia"]
            for d, x in prepare(k, 3).items()
            if "/games" in x["pages"]
        ]
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, proxy={"server": "http://127.0.0.1:7891"})
        ctx = b.new_context(
            viewport={"width": width, "height": 850},
            user_agent="SiteOwner-LinkCheck/1.0",
            service_workers="block",
        )
        page = ctx.new_page()
        for d, u, y in tasks:
            try:
                page.unroute("**/*")
                page.route(
                    "**/*",
                    lambda r, *, d=d: (
                        r.continue_()
                        if r.request.method == "GET"
                        and r.request.url.startswith("https://" + d + "/")
                        and r.request.resource_type
                        in ["document", "script", "stylesheet", "font", "image"]
                        else r.abort()
                    ),
                )
                res = page.goto(
                    "https://" + d + u, wait_until="domcontentloaded", timeout=22000
                )
                page.wait_for_timeout(250)
                selector = (
                    "[data-selection]"
                    if y.get("hub")
                    else "[data-local-reading]"
                    if y["links"]
                    else "[data-slot-reading]"
                    if y["oldcount"]
                    else "main"
                )
                t = page.locator(selector).first
                t.scroll_into_view_if_needed(timeout=4500)
                m = t.evaluate(
                    """e=>[e.clientWidth,e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth,document.querySelectorAll('[data-slot-reading]').length,e.querySelectorAll('a[href]').length,e.getBoundingClientRect().height]"""
                )
                ok = (
                    res.status == 200
                    and page.title() == html.unescape(y["title"])
                    and m[0] > 125
                    and m[1] <= 5
                    and m[2] <= 5
                    and m[3] == min(1, y["oldcount"])
                    and m[4] >= len(y["links"])
                    and m[5] > 12
                )
                out.append([d, u, ok, m])
                if not ok:
                    page.screenshot(path=f"{width}-{d}.png")
            except Exception as ex:
                out.append([d, u, False, str(ex)[:110]])
            save(("hubs-" if len(sys.argv) > 1 else "") + f"browser-{width}.json", out)
        b.close()
    print(width, len(out), [a for a in out if not a[2]][:4], flush=True)


with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(check, [390, 1440]))
