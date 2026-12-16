from accept import *
from build import choose


def main():
    scores = {
        name: (float(a), float(b))
        for name, a, b, _ in list(
            csv.reader(read(WORK / "similarity.csv").splitlines())
        )[1:]
    }
    jobs = []
    for site in load(WORK / "ready.json"):
        for p in site["pairs"]:
            name = site["key"] + "/" + slug(p) + ".json"
            if name not in scores:
                continue
            a, b = scores[name]
            if a > 0.12 or b > 0.32:
                jobs.append((site, p, "overlap"))
    print(len(jobs), flush=True)
    with cf.ThreadPoolExecutor(8) as pool:
        list(pool.map(fix, jobs))
    for s, p, _ in jobs:
        f = choose(s, p)
        d = validate(s, p, load(f))
        if d:
            save(WORK / "final" / s["key"] / f.name, d)


if __name__ == "__main__":
    main()
