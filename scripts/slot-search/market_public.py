import concurrent.futures
import json
import re
import subprocess
import sys
import time

from lxml import etree
from lxml import html as H

data = {
    d: v
    for k in ["asia", "br", "new"]
    for d, v in json.load(open(k + "-snap.json")).items()
}
phase = sys.argv[1]


def fetch(args):
    d, u = args
    for n in range(2):
        p = subprocess.run(
            [
                "curl.exe",
                "--proxy",
                "http://127.0.0.1:7891",
                "--silent",
                "--compressed",
                "--max-time",
                "14",
                "-A",
                "SiteOwner-LinkCheck/1.0",
                "-w",
                "\n%{http_code}",
                "https://" + d + u,
            ],
            capture_output=True,
        )
        h, _, status = p.stdout.decode("utf8", "replace").rpartition("\n")
        if status == "200":
            break
        time.sleep(1)
    out = ""
    if status == "200":
        if u == "/robots.txt":
            out = (
                "allow"
                if "sitemap: https://" + d + "/sitemap.xml" in h.lower()
                and not re.search("(?mi)^Disallow: */ *$", h)
                else h[-250:]
            )
        elif u == "/sitemap.xml":
            try:
                out = len(
                    etree.fromstring(
                        h.encode(),
                        parser=etree.XMLParser(resolve_entities=False, no_network=True),
                    ).xpath('//*[local-name()="loc"]')
                )
            except:
                out = "invalid"
        else:
            try:
                b = H.fromstring(h)
                out = [
                    b.get("lang"),
                    b.xpath('//meta[@property="og:locale"]/@content'),
                    b.xpath('//link[@rel="canonical"]/@href') == ["https://" + d + u],
                    b.xpath("//title/text()")[:1],
                    len(b.xpath("//*[@data-local-edition]")),
                    "noindex" in h[:2200],
                    len(b.xpath("//*[@data-country-promotion]")),
                ]
            except:
                out = "invalid"
    return d, u, status, out


if __name__ == "__main__":
    tasks = [
        (d, u)
        for d, v in data.items()
        for u in (["/robots.txt", "/sitemap.xml"] if phase == "pre" else ["/", v[7]])
    ]
    if len(sys.argv) > 2:
        tasks = json.load(open(sys.argv[2]))
    with (
        concurrent.futures.ThreadPoolExecutor(14) as pool,
        open(phase + ".jsonl", "w", encoding="utf8") as f,
    ):
        for x in pool.map(fetch, tasks):
            print(json.dumps(x, ensure_ascii=False), file=f, flush=True)
