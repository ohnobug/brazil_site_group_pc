import html
import json
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

from lxml import etree
from lxml import html as H
from market_plan import read

rows = read("plan.json")


def fetch(task):
    d, u = task
    x = rows[d]
    y = x["pages"][u]
    url = "https://" + d + u
    for n in range(3):
        errors = []
        try:
            p = subprocess.run(
                [
                    "curl.exe",
                    "-sS",
                    "--compressed",
                    "--max-time",
                    "16",
                    "--proxy",
                    "http://127.0.0.1:7891",
                    "-A",
                    "SiteOwner-LinkCheck/1.0",
                    "-w",
                    "\n%{http_code}",
                    url,
                ],
                capture_output=True,
            )
            h, _, code = p.stdout.decode("utf8", "replace").rpartition("\n")
            if code != "200":
                errors.append(code)
            elif y.get("xml"):
                locs = etree.fromstring(
                    h.encode(),
                    parser=etree.XMLParser(resolve_entities=False, no_network=True),
                ).xpath('//*[local-name()="loc"]/text()')
                if len(locs) != len(set(locs)):
                    errors.append("duplicate")
                if y.get("add"):
                    if "https://" + d + "/games" not in locs:
                        errors.append("games")
                elif (
                    "https://" + d + "/sobre" in locs
                    or "https://" + d + "/sobre/" not in locs
                ):
                    errors.append("xml")
            else:
                b = H.fromstring(h)
                if b.get("lang") != x["iso"] or b.xpath("//title/text()") != [
                    html.unescape(y["title"])
                ]:
                    errors.append("title")
                if (
                    b.xpath('//link[@rel="canonical"]/@href') != [url]
                    or "noindex" in h[:2500]
                ):
                    errors.append("canonical")
                if len(b.xpath("//*[@data-slot-reading]")) != min(1, y["oldcount"]):
                    errors.append("dup")
                if y["oldcount"] > 1 and not b.xpath(
                    "(//main//article)[1]//*[@data-slot-reading]"
                ):
                    errors.append("article")
                if y.get("hub") and b.xpath("//*[@data-selection]//a/@href") != [
                    q for q, t, z in y["hub"][4]
                ]:
                    errors.append("hub")
                if y["links"] and b.xpath("//*[@data-local-reading]//a/@href") != [
                    q for q, t in y["links"]
                ]:
                    errors.append("nav")
                if (
                    h.count("data-country-promotion=") != 1
                    or h.count("data-website-id=") != y["stats"]
                ):
                    errors.append("integration")
        except Exception as e:
            errors = [type(e).__name__]
        if not errors:
            break
        time.sleep(1 + n)
    return d, u, errors


if __name__ == "__main__":
    tasks = [(d, u) for d, x in rows.items() for u in x["pages"]]
    if len(sys.argv) > 1:
        tasks = read("retry.json")
    with (
        ThreadPoolExecutor(16) as pool,
        open(
            "public" + ("2" if len(sys.argv) > 1 else "") + ".jsonl",
            "w",
            encoding="utf8",
        ) as f,
    ):
        for r in pool.map(fetch, tasks):
            print(json.dumps(r), file=f, flush=True)
