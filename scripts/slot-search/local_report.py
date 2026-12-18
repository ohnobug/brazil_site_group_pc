"""Reconcile origin, public and browser checks and export Chinese reports."""

import csv
import html
import json
from collections import Counter, defaultdict
from pathlib import Path

from market_plan import read, regions


def export(filename, records):
    def clean(cell):
        if isinstance(cell, str) and cell.lstrip().startswith(("=", "-", "+", "@")):
            return "'" + cell
        return cell

    with open(filename + ".csv", "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f).writerows([[clean(v) for v in row] for row in records])


def report():
    plan = read("plan.json")
    sites = read("../market-20261218/plan.json")
    checks = {}
    for fn in ["public.jsonl", "public2.jsonl"]:
        for row in Path(fn).read_text("utf-8").splitlines():
            d, u, err = json.loads(row)
            checks[d, u] = err
    assert set(checks) == {(d, u) for d, x in plan.items() for u in x["pages"]}
    assert not any(checks.values())
    assert set(map(tuple, read("retry.json"))) == {
        (d, u)
        for d, u, e in map(
            json.loads, Path("public2.jsonl").read_text("utf8").splitlines()
        )
    }
    for k in ["asia", "new", "br"]:
        rec = read(sorted(Path().glob(k + "-3-apply-*.json"))[-1])
        assert (
            rec["ok"]
            and not rec["restored"]
            and rec["checks"]
            == sum(len(z["pages"]) for z in plan.values() if z["k"] == k)
        )
    for w in (390, 1440):
        sample = read("browser-" + str(w) + ".json")
        hubs = read("hubs-browser-" + str(w) + ".json")
        assert len(sample) == 30 and len(hubs) == 7
        assert all(r[2] for r in sample + hubs) and all(r[3][4] == 3 for r in hubs)
    week = read("search-week-2026-12-17.json")
    bots = read("verified-googlebot.json")
    land = defaultdict(list)
    for d, r, u, v, pv in read("search-entries.json"):
        assert sites[d]["r"] == r
        land[d].append((u, int(v)))
    pages = [
        [
            "国家",
            "语言",
            "网址",
            "改动",
            "原始标题",
            "上线标题",
            "新增内链数",
            "新增内链目标",
            "移除重复导读数",
            "公网核验",
        ]
    ]
    table = [
        [
            "国家",
            "域名",
            "语言",
            "本轮HTML改动数",
            "站点地图改动数",
            "7天访问次数",
            "7天本土访问次数",
            "7天本土Google引荐次数",
            "本土Google入口及次数",
            "本土多页访问次数",
            "12月17日CF观察到Googlebot返回HTML 200",
            "CF观察到采样",
        ]
    ]
    total = defaultdict(Counter)
    for d, x in sorted(sites.items(), key=lambda z: (z[1]["r"], z[0])):
        r = x["r"]
        c = total[r]
        n, _, _, local, _, google, multi = map(
            sum, zip(*(day.get(d, [0] * 7) for day in week.values()))
        )
        assert google == sum(v for u, v in land[d])
        changes = plan.get(d, {}).get("pages", {})
        xml = sum(bool(y.get("xml")) for y in changes.values())
        bot = bool(bots[d].get("html"))
        c.update(
            sites=1,
            changed=int(bool(changes)),
            html=len(changes) - xml,
            xml=xml,
            local=local,
            google=google,
            bot=int(bot),
            multi=multi,
        )
        table.append(
            [
                regions[r],
                d,
                x["iso"],
                len(changes) - xml,
                xml,
                n,
                local,
                google,
                " | ".join(f"{u} ({v})" for u, v in land[d]),
                multi,
                "是" if bot else "未观察到",
                "是" if bots[d].get("sampled") else "未标记",
            ]
        )
        for u, y in changes.items():
            links = [a[0] for a in y["links"]]
            if y.get("hub"):
                links.extend(a[0] for a in y["hub"][4])
            dup = max(0, y["oldcount"] - 1)
            c.update(
                title=int(y.get("old") != y.get("title")), links=len(links), dup=dup
            )
            pages.append(
                [
                    regions[r],
                    x["iso"],
                    "https://" + d + u,
                    "、".join(y["tags"]),
                    html.unescape(y.get("old", "")),
                    html.unescape(y.get("title", "")),
                    len(links),
                    " | ".join(links),
                    dup,
                    "通过",
                ]
            )
    export("逐页上线核验", pages)
    export("各站本土流量基线", table)
    for k, v in total.items():
        print(k, dict(v))
    print(dict(sum(total.values(), Counter())))


if __name__ == "__main__":
    report()
