"""Compare normalized 8-word phrases against earlier archives and the new project."""

from inventory import *
from collections import Counter
from html import unescape


def norm(s):
    return re.sub(
        r"[^\w\u0980-\u09ff]+", " ", unescape(re.sub("<[^>]+>", " ", s)).lower()
    ).strip()


def grams(t):
    tokens = norm(t).split()
    return {tuple(tokens[i : i + 8]) for i in range(len(tokens) - 7)}


def run():
    rows = []
    headlines = set()
    numbers = Counter()
    allgrams = Counter()
    old = set()
    titles = set()
    paths = {}
    for s in load(WORK / "ready.json"):
        for pair in s["pairs"]:
            file = s["key"] + "/" + "-vs-".join(pair) + ".json"
            d = load(WORK / "final" / file)
            updated = WORK / "heads" / file
            if updated.exists():
                d.update(load(updated))
            proposed = d["title"]
            if norm(proposed) in headlines:
                g = load(WORK / "inventory.json")
                proposed = (
                    g[pair[0]]["title"] + " × " + g[pair[1]]["title"] + " · " + proposed
                )
            headlines.add(norm(proposed))
            paths[file] = proposed
            text = " ".join(d[k] for k in ("lead", "analysis", "check"))
            new = grams(text)
            allgrams.update(new)
            rows.append((file, new, norm(text), proposed))
    candidates = set(allgrams)

    def index(text, t):
        old.update(candidates.intersection(grams(text)))
        titles.add(norm(t))

    for f in (SOURCE / "edited").glob("*/*.json"):
        d = load(f)
        index(d["lead"] + " " + " ".join(d["paragraphs"]), d["title"])
        numbers["previous100"] += 1
    for f in (
        WORK.parent / "local-model-editorial-2026-12-09" / "reviewed-drafts"
    ).glob("*.json"):
        d = load(f)["draft"]
        index(d.get("summary", "") + " " + d.get("bodyHtml", ""), d["title"])
        numbers["previous60"] += 1
    for d in load(WORK / "inventory.json").values():
        index(d["text"], d["title"])
        numbers["sources"] += 1
    audit = []
    for file, new, body, heading in rows:
        score = len(new & old) / len(new)
        shared = sum(allgrams[g] > 1 for g in new) / len(new)
        audit.append((file, round(score, 4), round(shared, 4), norm(heading) in titles))
    numbers.update(
        dict(
            headlines=len(headlines),
            oldTitles=sum(x[3] for x in audit),
            oldOverlapOver20=sum(x[1] > 0.20 for x in audit),
            newOverlapOver35=sum(x[2] > 0.35 for x in audit),
            maxOld=max(x[1] for x in audit),
            maxNew=max(x[2] for x in audit),
        )
    )
    print(
        numbers,
        sorted(audit, key=lambda r: -r[1])[:3],
        sorted(audit, key=lambda r: -r[2])[:3],
    )
    save(WORK / "headlines.json", paths)
    save(WORK / "overlap.json", numbers)
    with (WORK / "similarity.csv").open("w", encoding="utf-8-sig", newline="") as fp:
        writer = csv.writer(fp)
        writer.writerow(
            ["稿件", "与旧库共用8词片段占比", "与其他新稿共用8词片段占比", "旧标题相同"]
        )
        writer.writerows(audit)


if __name__ == "__main__":
    run()
