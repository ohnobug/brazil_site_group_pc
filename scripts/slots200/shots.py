from build import *
from playwright.sync_api import sync_playwright
import sys

sites = load(WORK / "ready.json")
web = WORK / "web"
photos = WORK / "shots"
photos.mkdir(exist_ok=True)


def check():
    issues = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe"
        )
        page = browser.new_page(
            viewport=dict(width=1360, height=930), device_scale_factor=0.63
        )
        page.on("pageerror", lambda e: issues.append([page.url, str(e)]))
        for i, s in enumerate(sites):
            user = s["key"]
            path = web / s["domain"]
            page.goto((path / "index.html").as_uri(), wait_until="load")
            for w, h in [(1360, 930), (390, 850), (320, 750)]:
                page.set_viewport_size(dict(width=w, height=h))
                overflow = page.evaluate(
                    "document.documentElement.scrollWidth-innerWidth"
                )
                if overflow:
                    issues.append([user, w, overflow])
                if w > 320:
                    page.screenshot(path=str(photos / f"{user}-{w}.jpg"), quality=84)
            if i % 10 == 0:
                print(i, len(issues), flush=True)
        browser.close()
    save(photos / "issues.json", issues)
    print(issues[:15])


if __name__ == "__main__":
    check()
