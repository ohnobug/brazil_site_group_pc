import collections
import csv
import html
import json
from pathlib import Path

from market_plan import read, regions, save


def audit():
    rows = read("plan.json")
    pre = {
        (d, u): (c, t)
        for d, u, c, t in map(json.loads, open("pre.jsonl", encoding="utf8"))
    }
    assert len(pre) == 1228
    checks = {}
    for file in ["after.jsonl", "retry.jsonl", "last.jsonl"]:
        if Path(file).exists():
            for d, u, c, t in map(json.loads, open(file, encoding="utf8")):
                x = rows[d]
                errors = []
                if c != "200" or not isinstance(t, list):
                    errors.append("HTTP " + c)
                else:
                    if t[0] != x["iso"]:
                        errors.append("lang")
                    if not t[2]:
                        errors.append("canonical")
                    if t[5]:
                        errors.append("noindex")
                    if t[6] != 1:
                        errors.append("integration")
                    if u == "/":
                        if t[1] != [x["iso"].replace("-", "_")]:
                            errors.append("locale")
                        if t[3] != [html.unescape(x["title"])]:
                            errors.append("title")
                        if t[4] != int(x["local"]):
                            errors.append("guide")
                checks[d, u] = errors
    bad = [(d, u) for (d, u), v in checks.items() if v]
    print(
        "checked",
        len(checks),
        "errors",
        len(bad),
        collections.Counter(y for e in checks.values() for y in e),
        bad[:5],
    )
    save("todo.json", bad)
    if len(checks) != 1228:
        return
    visits = read("visits-2026-12-17.json")
    with open("国家定位与流量基线.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(
            [
                "所属国家",
                "域名",
                "语言",
                "本次处理",
                "之前标题",
                "当前标题",
                "12月17日会话",
                "PV",
                "同国会话",
                "同国PV",
                "同国Google来源会话",
                "同国多PV会话",
                "robots",
                "站点地图条目",
                "公网首页",
                "抽检内页",
                "公网内页",
                "首屏文章链接",
            ]
        )
        for d, x in sorted(rows.items(), key=lambda item: (item[1]["r"], item[0])):
            u = x["u"]
            details = []
            if x["og"]:
                details.append("首页分享地区")
            if x["short"]:
                details.append("印尼语地区及导语")
            if x["local"]:
                details.append("当地语言术语说明")
            if x.get("lead"):
                details.append("首页标题摘要与首屏核对")
            w.writerow(
                [
                    regions[x["r"]],
                    d,
                    x["iso"],
                    "、".join(details) or "核查保留",
                    html.unescape(x["old"]),
                    html.unescape(x["title"]),
                    *visits[d],
                    pre[d, "/robots.txt"][1],
                    pre[d, "/sitemap.xml"][1],
                    ",".join(checks[d, "/"]) or "通过",
                    "https://" + d + u,
                    ",".join(checks[d, u]) or "通过",
                    "https://" + d + x["lead"] if x.get("lead") else "",
                ]
            )


if __name__ == "__main__":
    audit()
