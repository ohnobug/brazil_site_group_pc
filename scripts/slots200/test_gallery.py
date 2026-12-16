"""Verify country/layout filters, screenshot switching and a first article on local HTTP."""

from inventory import *
import preview_server as preview
from threading import Thread
from playwright.sync_api import sync_playwright


def test():
    preview.base = WORK.resolve()
    preview.Preview.log_message = lambda *args: None
    with (
        preview.ThreadingHTTPServer(("127.0.0.1", 0), preview.Preview) as server,
        sync_playwright() as pw,
    ):
        Thread(target=server.serve_forever, daemon=True).start()
        uri = "http://127.0.0.1:" + str(server.server_port) + "/"
        browser = pw.chromium.launch(
            executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe"
        )
        page = browser.new_page(
            viewport=dict(width=1440, height=1000), device_scale_factor=0.8
        )
        page.set_default_timeout(6000)
        assert page.request.get(uri + "inventory.json").status == 404
        page.goto(uri)
        assert page.locator("article:visible").count() == 200
        page.wait_for_function(
            "Array.from(document.images).slice(0, 9).every(img=>img.complete && img.naturalWidth>0)"
        )
        page.screenshot(path=str(WORK / "board.jpg"), quality=88)
        page.locator("#region").select_option(index=2)
        assert page.locator("article:visible").count() == 50
        page.locator("#layout").select_option(index=1)
        assert page.locator("article:visible").count() in [2, 3]
        page.locator("button").click()
        assert (
            page.locator("article:visible img")
            .first.get_attribute("src")
            .endswith("-390.jpg")
        )
        page.locator("#layout").select_option(index=0)
        page.locator("#region").select_option(index=0)
        page.locator("input").fill("ipeslots.com")
        assert page.locator("article:visible").count() == 1
        link = page.locator("article:visible footer a").first.get_attribute("href")
        page.goto(uri + link)
        page.locator("[data-tones]").scroll_into_view_if_needed()
        page.locator("[data-tones]").screenshot(
            path=str(WORK / "tones.jpg"), quality=94
        )
        browser.close()
        server.shutdown()
    print("gallery, filters, private path and sample article passed")


if __name__ == "__main__":
    test()
