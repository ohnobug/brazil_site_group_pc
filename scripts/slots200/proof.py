from compare import *
from build import choose

sys.path.insert(0, str(WORK / "lib"))
from lingua import Language, LanguageDetectorBuilder

codes = dict(
    zip(
        langs,
        [Language.PORTUGUESE, Language.INDONESIAN, Language.ENGLISH, Language.BENGALI],
    )
)
detect = LanguageDetectorBuilder.from_languages(*codes.values()).build()
games = load(WORK / "inventory.json")


def problem(d, lang, p):
    if not d:
        return "missing"

    def strip(t):
        t = t.replace(chr(39), "’")
        for k in sorted(p, key=len, reverse=True):
            t = re.sub(re.escape(games[k]["title"]), " ", t, flags=re.I)
        return re.sub(
            r"\b(Golden Joker|Crazy|Wilds-on-the-Way|Maneki Neko|Big Bass|Zeus|Hades|Gods of War|Ace|King|Queen|Jack|BAR|Ninja|Samurai|PG Soft|Pragmatic Play|TaDa Gaming|JILI|Wild|Scatter|Megaways|Tumble|Cascading|Slot|slots|Bonus|Wilds|Free Spins|Reel|Grid|vs|Spin)\b",
            " ",
            t,
            flags=re.I,
        )

    for k, x in d.items():
        text = strip(x)
        if lang == "id-ID" and re.search(
            r"\b(jeung|hiji|dina|pikeun|némbongkeun|ngagunakeun|sedengkeun|estreita|dourada|moldura|compacta|duas|linha|coluna|mutante|fixa|contra|duas|leituras|ritmos|colunas|quedas|diferentes|regras|símbolo|cascata|rolo|ganhar|giros)\b",
            text,
            re.I,
        ):
            return k
        if lang == "id-ID":
            text = re.sub(r"\b(rolo|rolos)\b", "gulungan", text, flags=re.I)
        if lang != "pt-BR" and re.search(
            r"formas de ganhar|Roda da Sorte|rodadas|até ganhar|giros|símbolos|dourada",
            text,
            re.I,
        ):
            return k
        if re.search(
            r"[\u4e00-\u9fff\u0600-\u06ff\u0900-\u0963]|<[^>]+>|https?://|[\d০-৯]+\s*[%$]|\b(RTP|guaranteed|bet now|play now|jackpot|tiger dourado)\b",
            text,
            re.I,
        ):
            return k
        if lang == "bn-BD":
            if len(re.findall("[a-zA-Z]{3,}", text)) >= 2 or re.search(
                r"\b(their|where|when|both|the|while|you|their|are|only|that|instead|itu|they|dan|each)\b|রক্তে",
                text,
            ):
                return k
        elif len(text.split()) >= 4 and detect.detect_language_of(text) != codes[lang]:
            return k
        if lang == "id-ID" and re.search(
            r"\b(grade|rolo|rolos|com|sem|giros|linhas|aparece|where|when|the|versus a|cada|gato|dourado|dois|lucky cat)\b",
            text,
            re.I,
        ):
            return k
        if lang == "pt-BR" and re.search(
            r"\b(where|when|how|the|two|both|versus the|layout of|dan|yang)\b",
            text,
            re.I,
        ):
            return k
    return ""


def fix(job):
    s, p, reason = job
    l = s["lang"]
    old = choose(s, p)
    d = load(old) if old.exists() else {}
    path = WORK / "proofs" / s["key"] / (slug(p) + ".json")
    instructions = dict(
        zip(
            langs,
            [
                "Escreva em português do Brasil, sem misturar o inglês.",
                "Gunakan bahasa Indonesia alami di semua kalimat dan judul, jangan gunakan bahasa Portugis atau Inggris.",
                "Use clear English throughout.",
                "প্রতিটি বাক্য সম্পূর্ণ বাংলায় লিখুন। কেবল গেমের নাম ইংরেজি অক্ষরে রাখুন।",
            ],
        )
    )
    prompt = (
        instructions[l]
        + f""" Edit this draft in {languages[l]} only. Topic: how to distinguish the two slot game designs. Use these two catalog descriptions solely as source data. No marketing claims, no advice about money, no guarantees or tips, no payouts, percentages, amounts or websites. Keep the proper titles {games[p[0]]["title"]} and {games[p[1]]["title"]} in Latin script in the lead. Output exactly JSON: title (5-8 words about a visual difference, no game names), lead (one sentence mentioning both titles), analysis (45 words comparing how the symbols, themes or layout work), check (30 words describing a concrete example to notice). No markup. Avoid generic language.\n"""
        + json.dumps([packet(games[k]) for k in p] + [d], ensure_ascii=False)
        + "\n"
        + instructions[l]
    )
    for n in range(3):
        try:
            ans = ask(prompt, 780 if l == "bn-BD" else 445)
            from polish import polish

            ans = polish(ans, l)
            if l == "id-ID" and problem({"title": ans["title"]}, l, p):
                ans["title"] = (
                    "Perbedaan tampilan "
                    + games[p[0]]["title"]
                    + " dan "
                    + games[p[1]]["title"]
                )
            if (
                clean(ans, ["title", "lead", "analysis", "check"], l)
                and len(ans["title"]) < 110
                and len(" ".join(ans.values()).split()) >= 51
                and not problem(ans, l, p)
            ):
                save(path, ans)
                return
        except Exception:
            time.sleep(1)
    print("pending", s["key"], slug(p), reason, flush=True)


def problems(limit=15):
    jobs = []
    for s in load(WORK / "sites.json"):
        for i, p in enumerate(s["pairs"][:limit]):
            f = choose(s, p)
            d = load(f) if f.exists() else {}
            reason = problem(d, s["lang"], p)
            if reason:
                jobs.append((s, p, reason))
    return jobs


if __name__ == "__main__":
    from collections import Counter

    jobs = problems(int(sys.argv[1]) if len(sys.argv) > 1 else 15)
    print(len(jobs), Counter((s["lang"], r) for s, p, r in jobs), flush=True)
    if "later" in sys.argv:
        jobs = [j for j in jobs if j[0]["pairs"].index(j[1]) >= 8]
    if "apply" in sys.argv:
        with cf.ThreadPoolExecutor(10) as pool:
            list(pool.map(fix, jobs))
