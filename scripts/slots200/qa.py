"""Check all rendered pages and exercise a representative set in Chrome over HTTP."""

from build import *
from lxml import html, etree
from PIL import Image
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import functools, threading, sys

web = WORK / "web"
sites = load(WORK / "ready.json")


def audit():
    counts = Counter()
    issues = []
    titles = set()
    pairs = set()
    texts = set()
    lengths = []
    for s in sites:
        host = "https://" + s["domain"] + "/"
        folder = web / s["domain"]
        files = {f.name for f in folder.iterdir()} | {
            "media/" + f.name for f in (folder / "media").iterdir()
        }
        locs = etree.fromstring((folder / "sitemap.xml").read_bytes()).xpath(
            '//*[local-name()="loc"]/text()'
        )
        assert host + "sitemap.xml" in read(folder / "robots.txt")
        assert len(locs) == len(s["pairs"]) + 4 == len(set(locs))
        for k in s["books"]:
            with Image.open(folder / media(k)) as im:
                assert im.format == "WEBP"
                im.load()
                counts["validImages"] += 1
        for p in s["pairs"]:
            d = load(WORK / "final" / s["key"] / (slug(p) + ".json"))
            texts.add(d["analysis"].lower().strip())
            pairs.add((s["lang"], *sorted(p)))
            lengths.append(len(" ".join(d.values()).split()))
        assert len(list(folder.glob("*.html"))) == len(s["pairs"]) + 5
        for f in folder.glob("*.html"):
            t = html.fromstring(read(f))
            url = host + ("" if f.name == "index.html" else f.name)
            counts["pages"] += 1

            def check(ok, reason):
                if not ok:
                    issues.append([url, reason])

            title = t.findtext(".//title")
            check(title and title not in titles, "title")
            titles.add(title)
            check(
                t.get("lang") == s["lang"] and len(t.xpath("//h1")) == 1, "language/H1"
            )
            check(t.xpath('//link[@rel="canonical"]/@href') == [url], "canonical")
            desc = t.xpath('//meta[@name="description"]/@content')
            check(len(desc) == 1 and 10 < len(desc[0]) <= 155, "description")
            ld = json.loads(t.xpath('//script[@type="application/ld+json"]/text()')[0])
            check(ld["url"] == url and ld["inLanguage"] == s["lang"], "JSON-LD")
            if ld["@type"] == "Article":
                counts["articles"] += 1
                check(ld["headline"] == t.findtext(".//h1"), "headline")
            index = f.name != "saved.html"
            check(
                index
                == (url in locs)
                == t.xpath('//meta[@name="robots"]/@content')[0].startswith("index,"),
                "indexing",
            )
            counts["inSitemap"] += int(index)
            check(
                all(
                    c.startswith(s["key"] + "-")
                    for v in t.xpath("//@class")
                    for c in v.split()
                ),
                "class",
            )
            check(not t.xpath("//img[not(@alt)]"), "alt")
            for link in set(
                t.xpath(
                    '//a/@href|//img/@src|//script/@src|//link[not(@rel="canonical")]/@href'
                )
            ):
                target = urllib.parse.urlsplit(link)
                check(
                    not target.netloc and (not target.path or target.path in files),
                    "broken " + link,
                )
                if target.fragment == "search":
                    check('id="search"' in read(folder / target.path), "search")
                counts["linksChecked"] += 1
    counts.update(
        dict(
            uniqueAnalysis=len(texts),
            uniqueLocalPairs=len(pairs),
            uniqueTitles=len(titles),
            uniqueDesignCombinations=len(set(map(design, sites))),
            minComparisonWords=min(lengths),
            avgComparisonWords=round(sum(lengths) / len(lengths)),
        )
    )
    print(counts, len(issues), issues[:8], flush=True)
    save(WORK / "qa.json", dict(counts=counts, issues=issues))
    assert not issues and counts["articles"] == len(pairs) == len(texts)


class Handler(SimpleHTTPRequestHandler):
    def copyfile(self, *args):
        try:
            super().copyfile(*args)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            pass

    def log_message(self, *args):
        pass


def smoke():
    errors = []
    tests = 0
    with (
        ThreadingHTTPServer(
            ("127.0.0.1", 0), functools.partial(Handler, directory=str(web))
        ) as srv,
        sync_playwright() as pw,
    ):
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        b = pw.chromium.launch(
            executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe"
        )
        page = b.new_page()
        page.set_default_timeout(4000)
        page.on("pageerror", lambda e: errors.append([page.url, str(e)]))
        page.on(
            "response",
            lambda r: errors.append([r.url, r.status]) if r.status >= 400 else None,
        )
        for i in [0, 1, 2, 3, 4, 50, 57, 63, 100, 102, 117, 150, 153, 155, 160, 179]:
            s = sites[i]
            base = f"http://127.0.0.1:{srv.server_port}/" + s["domain"] + "/"
            for w in [320, 1360]:
                page.set_viewport_size(dict(width=w, height=860))

                def width():
                    if page.evaluate("document.documentElement.scrollWidth>innerWidth"):
                        errors.append([page.url, w])

                page.goto(base)
                page.locator("header nav a").nth(1).click()
                width()
                box = page.locator("#search")
                box.fill("zzxxyyzz")
                assert page.locator("[data-none]").is_visible()
                box.fill("")
                assert page.locator("[data-doc]:visible").count() == len(s["pairs"])
                page.locator("[data-doc]").first.click()
                width()
                page.locator("[data-gray]").click()
                assert (
                    page.locator("[data-gray]").get_attribute("aria-pressed") == "true"
                )
                page.locator("[data-save]").click()
                page.goto(base + "saved.html")
                width()
                assert page.locator("[data-doc]:visible").count() == 1
                page.locator("[data-doc]:visible").click()
                page.locator("[data-save]").click()
                page.locator('main a[href*="?a="]').first.click()
                width()
                sel = page.locator("[data-selector]").first
                sel.select_option(s["books"][4])
                assert page.locator('[data-column="0"] img').get_attribute(
                    "src"
                ) == media(s["books"][4])
                page.goto(base + "saved.html")
                assert page.locator("[data-none]").is_visible()
                tests += 1
        b.close()
        srv.shutdown()
    print(tests, errors[:10], flush=True)
    save(WORK / "smoke.json", dict(tests=tests, issues=errors))
    assert not errors


if __name__ == "__main__":
    if "smoke" not in sys.argv:
        audit()
    if "audit" not in sys.argv:
        smoke()
