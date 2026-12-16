"""Revise recurring headlines using the actual two subjects of the comparison."""

from accept import *


def normalized(text):
    return re.sub(r"[\W_]+", " ", text.lower()).strip()


def revise(job):
    s, p, d = job
    l = s["lang"]
    names = [games[k]["title"] for k in p]
    path = WORK / "heads" / s["key"] / (slug(p) + ".json")
    if path.exists():
        return
    prompt = (
        f"""Rewrite this headline for a magazine in {languages[l]}. Identify one concrete visual difference in the supplied copy. Give a short vivid headline naming the actual objects or motifs on BOTH screens or two contrasting features described here. Do not use a generic heading, website name, game title, digits, marketing, betting tips or advice. Stay close to the text. No explanations. Respond as JSON {{"title":"..."}} only in {languages[l]}. Input data follows:\n"""
        + json.dumps(d, ensure_ascii=False)
    )
    for _ in range(2):
        try:
            a = polish(ask(prompt, 130), l)
            if (
                clean(a, ["title"], l)
                and 12 < len(a["title"]) < 87
                and not problem(a, l, p)
                and normalized(d["title"]) != normalized(a["title"])
            ):
                save(path, a)
                return
        except Exception:
            time.sleep(0.4)


def rows(sites):
    for s in sites:
        for p in s["pairs"]:
            yield s, p, load(WORK / "final" / s["key"] / (slug(p) + ".json"))


def revise_all():
    items = list(rows(load(WORK / "ready.json")))
    counts = Counter(normalized(d["title"]) for s, p, d in items)
    jobs = [
        (s, p, d)
        for s, p, d in items
        if counts[normalized(d["title"])] > 1
        or re.search(
            "Membaca layar|Perbedaan tampilan|Mendasar Tata Letak|Where the Eye Lands|Perbedaan Tata Letak",
            d["title"],
        )
    ]
    print("headlines to revise", len(jobs), flush=True)
    with cf.ThreadPoolExecutor(14) as pool:
        list(pool.map(revise, jobs))
    print("rewritten", len(list((WORK / "heads").glob("*/*.json"))))


if __name__ == "__main__":
    revise_all()
