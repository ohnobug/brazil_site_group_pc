"""Weekly draft queue. No DNS, publishing or changes to the accepted corpus."""

from accept import *
from datetime import date
import argparse, compare


def plan(path, sites):
    if path.exists():
        return load(path)
    used = {(s["lang"], *sorted(p)) for s in sites for p in s["pairs"]}
    for prev in path.parent.parent.glob("*/plan.json"):
        used.update((row["lang"], *sorted(row["pair"])) for row in load(prev))
    queue = []
    for s in sites:
        choices = [
            p
            for p in itertools.combinations(s["books"], 2)
            if (s["lang"], *sorted(p)) not in used
        ]
        if not choices:
            continue
        pair = random.Random(s["key"] + path.parent.name).choice(choices)
        used.add((s["lang"], *sorted(pair)))
        queue.append(dict(key=s["key"], lang=s["lang"], pair=list(pair)))
    save(path, queue)
    return queue


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--plan-only", action="store_true")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()
    base = WORK / "weekly" / date.today().strftime("%G-W%V")
    sites = load(WORK / "ready.json")
    bykey = {s["key"]: s for s in sites}
    queue = plan(base / "plan.json", sites)
    print("slots", len(queue), "exhausted", len(sites) - len(queue), flush=True)
    if args.plan_only:
        return
    compare.games = games

    def process(row):
        site = bykey[row["key"]]
        pair = row["pair"]
        out = base / "drafts" / (site["key"] + ".json")
        if out.exists():
            return
        if not choose(site, pair).exists():
            compare.compare((site, pair, date.today().isocalendar().week))
        f = choose(site, pair)
        d = validate(site, pair, load(f)) if f.exists() else None
        if not d:
            fix((site, pair, "weekly"))
            f = choose(site, pair)
            d = validate(site, pair, load(f)) if f.exists() else None
        if d:
            save(out, {**row, "content": d, "sources": [games[k]["src"] for k in pair]})

    with cf.ThreadPoolExecutor(int(os.getenv("SLOTS_WORKERS", "12"))) as pool:
        list(pool.map(process, queue[: args.limit or None]))
    status = {
        row["key"]: "awaiting-review"
        if (base / "drafts" / (row["key"] + ".json")).exists()
        else "pending"
        for row in queue
    }
    if (base / "review.json").exists():
        for key, value in load(base / "review.json").items():
            if key in status and value not in ("pending", "awaiting-review"):
                status[key] = value
    save(base / "review.json", status)
    print(Counter(status.values()))
    if not args.limit and "pending" in status:
        sys.exit(2)


if __name__ == "__main__":
    main()
