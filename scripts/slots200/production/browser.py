from playwright.sync_api import sync_playwright
from pathlib import Path
import json

sites = json.loads(Path("public.json").read_text())
out = []
with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe",
        proxy={"server": "http://127.0.0.1:7891"},
    )
    for s in sites[::50]:
        p = b.new_page(viewport={"width": 390, "height": 840}, device_scale_factor=1)
        script = []
        events = []
        p.on(
            "response",
            lambda r: (
                script.append(r.status)
                if r.url == "https://stats.brasilgiro.com/script.js"
                else None
            ),
        )

        def observe(route):
            if route.request.method == "POST":
                events.append(
                    route.request.post_data_json["payload"].get("website") == s["umami"]
                )
                route.fulfill(status=200, body="{}", content_type="application/json")
            else:
                route.continue_()

        p.route("https://stats.brasilgiro.com/api/send*", observe)
        try:
            d = s["domain"]
            response = p.goto("https://" + d + "/", timeout=30000, wait_until="load")
            p.wait_for_timeout(1400)
            result = {
                "domain": d,
                "status": response.status,
                "language": p.locator("html").get_attribute("lang"),
                "loadedImages": p.evaluate(
                    "Array.from(document.images).filter(i=>i.naturalWidth>0).length"
                ),
                "script": script,
                "analyticsPayloadMatches": events,
                "overflow": p.evaluate(
                    "document.documentElement.scrollWidth-innerWidth"
                ),
            }
            p.screenshot(path=d + ".jpg", quality=84)
            out.append(result)
            print(result, flush=True)
        except Exception as e:
            print(s["domain"], str(e)[:120], flush=True)
        p.close()
    b.close()
Path("browser.json").write_text(json.dumps(out, indent=2))
