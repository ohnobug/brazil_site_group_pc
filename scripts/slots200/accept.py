from proof import *
from polish import polish
from collections import Counter


def validate(s, p, d):
    lang = s["lang"]
    d = polish(d, lang)
    if lang == "id-ID" and problem({"title": d["title"]}, lang, p):
        a, b = [games[k]["title"] for k in p]
        d["title"] = f"Membaca layar {a} dan {b}"
    issue = problem(d, lang, p)
    if issue:
        return None
    if (
        re.search(
            r"\b(ganho garantido|retorno certo|guaranteed|cuan|pasti menang|ganhe dinheiro|dep[oó]sito|real money|best casino|formas de ganhar|moldfr)\b",
            " ".join(d.values()),
            re.I,
        )
        and lang != "pt-BR"
    ):
        return None
    return d


def assess(maximum=15):
    jobs = []
    ok = []
    for site in load(WORK / "sites.json"):
        for p in site["pairs"][:maximum]:
            f = choose(site, p)
            d = validate(site, p, load(f)) if f.exists() else None
            if d:
                ok.append((site, p, d))
            else:
                jobs.append((site, p, "missing" if not f.exists() else "language"))
    print(
        "accepted",
        len(ok),
        "pending",
        Counter((s["lang"], r) for s, p, r in jobs),
        flush=True,
    )
    return ok, jobs


if __name__ == "__main__":
    ok, jobs = assess()
    if "repair" in sys.argv:
        with cf.ThreadPoolExecutor(12) as pool:
            list(pool.map(fix, jobs))
    if "freeze" in sys.argv:
        out = []
        for s in load(WORK / "sites.json"):
            good = [(p, d) for site, p, d in ok if s["key"] == site["key"]]
            pairs = [p for p, d in good]
            assert len(pairs) >= 11, s["key"]
            for p, d in good:
                save(WORK / "final" / s["key"] / (slug(p) + ".json"), d)
            out.append({**s, "pairs": pairs})
        save(WORK / "ready.json", out)
