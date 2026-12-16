"""Prepare a fixed, auditable source inventory and a unique set of comparisons per edition."""

import csv, json, random, re, itertools, os, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORK = Path(os.getenv("SLOTS_DATA", "E:/brazil_site_group/reports/slots-200-20261216"))
SOURCE = Path(os.getenv("SLOTS_SOURCE", str(WORK.parent / "regional-100-2026-12-15")))


def read(p):
    return Path(p).read_text(encoding="utf-8-sig")


def load(p):
    return json.loads(read(p))


def save(p, obj):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf8")
    tmp.replace(p)


langs = ["pt-BR", "id-ID", "en-PH", "bn-BD"]


def prep():
    games = {}
    for site in load(SOURCE / "jobs.json"):
        for x in site["items"]:
            k = x["k"]
            t = x["text"]
            if "tigre dourado" in t.lower() and k != "fortune-tiger":
                continue
            if k in "goal aviamasters mines dice hi-lo plinko aviator".split():
                continue
            if len(t) < 375 or len(t) <= len(games.get(k, {}).get("text", "")):
                continue
            games[k] = {
                **x,
                "file": str(next((SOURCE / "media" / site["key"]).glob(k + ".*"))),
            }
    save(WORK / "inventory.json", games)
    domains = list(csv.DictReader(read(WORK / "domains-200-ip.csv").splitlines()))
    assert len(domains) == len({d["域名"] for d in domains}) == 200
    sites = []
    seen = set()
    for i, row in enumerate(domains):
        domain = row["域名"]
        key = domain.split(".")[0]
        lang = langs[i // 50]
        assert re.fullmatch("[a-z]+[.]com", domain)
        if i % 50 == 0:
            seen = set()
        rng = random.Random(domain)
        for attempt in range(1000):
            selection = rng.sample(sorted(games), 12)
            pairs = [(selection[n], selection[(n + 1) % 12]) for n in range(12)]
            pairs += [(selection[n], selection[(n + 5) % 12]) for n in range(12)]
            pairs = [p for p in pairs if tuple(sorted(p)) not in seen][:15]
            if len(pairs) == 15 and len(set(sum(pairs, ()))) == 12:
                break
        assert len(pairs) == 15 and len(set(sum(pairs, ()))) == 12
        seen.update(tuple(sorted(p)) for p in pairs)
        sites.append(
            dict(
                domain=domain,
                key=key,
                lang=lang,
                ip=row["目标解析IP"],
                i=i,
                books=selection,
                pairs=pairs,
            )
        )
    save(WORK / "sites.json", sites)
    print(len(games), len(sites))


if __name__ == "__main__":
    prep()
