"""Derive local search changes only from listed, canonical, indexable pages."""

import collections
import html
import re
from pathlib import Path

from market_plan import digest, read, save

langs = {
    "en-PH": (
        "More guides in English",
        "Related reading",
        "Site information",
        "Compare the two games",
    ),
    "fil-PH": (
        "Iba pang gabay",
        "Kaugnay na babasahin",
        "Tungkol sa site",
        "Paghahambing ng mga laro",
    ),
    "pt-BR": (
        "Outras leituras em português",
        "Leituras relacionadas",
        "Sobre o site",
        "Comparação dos jogos",
    ),
    "id-ID": (
        "Panduan lain dalam bahasa Indonesia",
        "Bacaan terkait",
        "Informasi situs",
        "Perbandingan permainan",
    ),
    "bn-BD": ("বাংলায় আরও পড়ুন", "সম্পর্কিত লেখা", "সাইটের তথ্য", "দুই গেমের তুলনা"),
}
topics = {
    "pt-BR": {
        "spins": "Rodadas grátis",
        "multipliers": "Multiplicadores",
        "respin": "Rodadas de respin",
        "wild": "Símbolos Wild",
        "scatter": "Símbolos Scatter",
        "symbols": "Símbolos",
        "grid": "Grade do jogo",
        "cascades": "Cascatas",
    },
    "id-ID": {
        "spins": "Putaran gratis",
        "multipliers": "Pengali",
        "respin": "Putaran ulang",
        "wild": "Simbol Wild",
        "scatter": "Simbol Scatter",
        "symbols": "Simbol permainan",
        "grid": "Susunan gulungan",
        "cascades": "Simbol berjatuhan",
    },
}
cat = {
    "pt-BR": {
        "fichas-de-jogos": "Fichas de jogos e símbolos",
        "guias": "Guias de leitura e regras",
        "jogos": "Jogos e análises",
        "revista": "Artigos da revista",
        "celular": "Guias para celular",
        "no-celular": "Navegação no celular",
        "estudios": "Estúdios de jogos",
        "colecoes": "Coleções por tema",
        "glossario": "Glossário de jogos",
        "comparativos": "Comparações de jogos",
    },
    "bn-BD": {
        "games": "গেমের নিয়ম ও প্রতীকের ব্যাখ্যা",
        "guides": "গেমের নিয়ম পড়ার বাংলা নির্দেশিকা",
        "mobile": "মোবাইলে ব্রাউজার ও অ্যাপ ব্যবহার",
        "accounts": "অ্যাকাউন্ট ও ব্যক্তিগত তথ্যের নিরাপত্তা",
        "offers": "প্রচারের শর্ত কীভাবে পড়বেন",
        "payments": "পেমেন্টের তথ্য ও যাচাই",
        "policies": "ব্যবহারের শর্ত ও ব্যক্তিগত সীমা",
    },
    "en-PH": {
        "games": "Game symbols and rules explained",
        "guides": "How to read game rules and features",
        "mobile": "Mobile browser and app guides",
        "accounts": "Account access and privacy guides",
        "offers": "How to read promotional terms",
        "payments": "Payment terminology and verification",
        "policies": "Terms of use and personal limits",
    },
    "id-ID": {
        "permainan": "Simbol dan aturan permainan",
        "aplikasi": "Panduan aplikasi dan peramban seluler",
        "akun": "Akses dan keamanan akun",
        "dokumen": "Dokumen dan ketentuan layanan",
        "promosi": "Cara membaca ketentuan promosi",
        "panduan": "Panduan membaca aturan permainan",
        "koleksi": "Koleksi panduan permainan",
    },
}


def safe(s):
    return not re.search(r"[\n\r\\$<>]", s)


def esc(s):
    return html.escape(s, quote=True)


def label(t):
    s = t[5].split(" · ")[0]
    if t[1].startswith("/games/"):
        s = re.split(r":| — | – | by | এর |-[এর]", s)[0]
    return s


def plan():
    registry = read("../market-20261218/plan.json")
    rows = {}
    stats = collections.Counter()
    for k in ["asia", "br", "new"]:
        base = Path(
            "../market-20261218/" + k + "-test-00-slot-search-20261216.conf"
        ).read_bytes()
        assert (
            digest(base)
            == read(k + "-before.json")["sha256"]["00-slot-search-20261216.conf"]
        )
        Path(k + "-kw.txt").write_bytes(base)
        by = collections.defaultdict(dict)
        for t in read(k + "-pages.json"):
            d, u = t[:2]
            if (
                t[2] == "200"
                and not t[8]
                and t[7] == "https://" + d + u
                and t[15] == 1
                and t[13] == 1
            ):
                by[d][u] = t
        for d, items in by.items():
            assert d in registry and "telamundo" not in d
            r = registry[d]["r"]
            lang = registry[d]["iso"]
            assert all(t[3] == lang for t in items.values())
            edits = {}

            def entry(t):
                return edits.setdefault(
                    t[1],
                    dict(
                        old=t[4],
                        title=t[4],
                        og=bool(t[17]),
                        oldcount=t[14],
                        stats=t[12],
                        links=[],
                        tags=[],
                    ),
                )

            def title(t, s, tag):
                if not s or not safe(s) or (t[17] and t[17] != [t[4]]) or t[14]:
                    return
                if s == html.unescape(t[4]):
                    return
                assert safe(html.unescape(t[4]))
                x = entry(t)
                x["title"] = esc(s)
                x["tags"].append(tag)

            def nav(t, heading, targets, limit=6):
                if t[14] or (t[1] in edits and edits[t[1]]["links"]):
                    return
                links = []
                used = set()
                for z in targets:
                    if z[1] in t[10] or z[1] == t[1] or z[1] not in items:
                        continue
                    s = label(z)
                    if not safe(s) or len(s) > 102 or len(s) < 3 or s in used:
                        continue
                    used.add(s)
                    links.append([z[1], esc(s)])
                    if len(links) == limit:
                        break
                if links:
                    x = entry(t)
                    x.update(links=links, heading=heading)
                    x["tags"].append("正文内链")

            incoming = collections.Counter(
                v for u, t in items.items() for v in t[10] if v != u
            )
            names = collections.Counter(t[4] for t in items.values())
            for u, t in items.items():
                if u == "/":
                    continue
                if t[14] > 1:
                    assert k != "new" and t[14] == t[16]
                    entry(t)["tags"].append("去除重复导读")
                parts = html.unescape(t[4]).split(" · ")
                if len(parts) == 3 and "…" in parts[1] and " × " in parts[0]:
                    assert t[5].startswith(parts[1].rstrip("…"))
                    pair = parts[0].replace(
                        " × ",
                        {
                            "pt-BR": " e ",
                            "bn-BD": " ও ",
                            "en-PH": " vs ",
                            "id-ID": " dan ",
                        }[lang],
                    )
                    if len(pair) + len(t[5]) <= 79 and "…" not in t[5]:
                        s = pair + " — " + t[5]
                    else:
                        s = {
                            "pt-BR": "Comparação entre ",
                            "en-PH": "Slot comparison | ",
                            "bn-BD": "স্লটের তুলনা | ",
                            "id-ID": "Perbandingan slot | ",
                        }[lang] + pair
                    title(t, s, "修复截断标题")
                elif (
                    len(parts) == 3
                    and parts[1].startswith(parts[2])
                    and len(parts[2]) >= 2
                ):
                    title(t, " · ".join(parts[:2]), "去除重复站名")
                elif u.startswith("/colecao/") and names[t[4]] > 1:
                    title(
                        t,
                        "Coleção de leituras — " + html.unescape(t[4]),
                        "区分合集和分类",
                    )
                elif u.startswith("/category/") and u.split("/")[-1] in cat.get(
                    lang, {}
                ):
                    s = cat[lang][u.split("/")[-1]]
                    if len(parts) == 2 and t[9] >= 200:
                        title(t, s + " | " + parts[-1], "本地分类标题")
                elif u.startswith(("/topik/", "/temas/")) and len(t[4]) > 76:
                    nameset = [
                        q.split("/")[2].replace("-", " ").title()
                        for q in t[10]
                        if q in items
                        and q.startswith(("/jogos/", "/permainan/"))
                        and q.count("/") == 3
                    ]
                    nameset = [
                        g
                        for g in nameset
                        if 3 <= len(g) <= 26
                        and g.lower() in (t[5] + " " + html.unescape(t[6])).lower()
                    ]
                    if len(nameset) >= 2 and all(
                        g.lower() in t[5].lower() for g in nameset[:2]
                    ):
                        word = topics[lang][u.split("/")[2]]
                        s = (
                            word
                            + (" em " if lang == "pt-BR" else " dalam ")
                            + (" e " if lang == "pt-BR" else " dan ").join(nameset[:2])
                        )
                        if len(s) < 76:
                            title(t, s, "本地专题标题")
            for u, t in items.items():
                if t[14] or u == "/":
                    continue
                if u == "/library":
                    nav(
                        t,
                        langs[lang][2],
                        [
                            items[q]
                            for q in [
                                "/about",
                                "/privacy",
                                "/safer-play",
                                "/tentang",
                                "/privasi-situs",
                                "/sobre",
                                "/privacidade",
                            ]
                            if q in items and not incoming[q]
                        ],
                    )
                if u in ["/category/games", "/category/permainan", "/permainan"]:
                    candidates = [
                        z
                        for q, z in items.items()
                        if q.startswith(("/games/", "/permainan/"))
                        and z[9] >= 750
                        and not incoming[q]
                        and not z[5].startswith("#")
                    ]
                    nav(t, langs[lang][0], candidates, 9)
                if lang == "pt-BR" and u.startswith("/category/"):
                    key = u.split("/")[-1]
                    paths = ["/colecao/" + key]
                    if key in ["fichas-de-jogos", "jogos"]:
                        paths += ["/catalogo", "/category/fichas-de-jogos"]
                    if key in ["guias", "guias-praticos"]:
                        paths += ["/guias", "/category/guias-praticos"]
                    if key == "revista":
                        paths += ["/revista"]
                    if key == "celular":
                        paths += ["/category/no-celular"]
                    extra = [
                        z
                        for q, z in items.items()
                        if z[9] > 650
                        and (
                            q.startswith("/articles/editorial-")
                            or "ficha de leitura" in z[5]
                        )
                    ]
                    if t[9] < 200:
                        paths += ["/library", "/guias", "/catalogo"]
                        if len(parts := html.unescape(t[4]).split(" · ")) == 2:
                            title(
                                t,
                                cat[lang].get(key, parts[0]) + " | " + parts[1],
                                "分类导航标题",
                            )
                    matched = [
                        items[q] for q in paths if q in items and items[q][9] > 250
                    ]
                    nav(t, "Na biblioteca", matched + (extra if t[9] < 200 else []), 5)
                if (
                    lang == "pt-BR"
                    and u.endswith(".html")
                    and "ficha de leitura" in t[5]
                ):
                    z = [
                        x
                        for q, x in items.items()
                        if q.startswith(u[:-5] + "-")
                        and x[9] >= 900
                        and re.search(
                            r"-(analise|mecanicas|ficha-tecnica|tema|recurso|celular|volatilidade|rtp|mitos|perguntas|erros-comuns|curiosidades|limites|checklist)\.html$",
                            q,
                        )
                    ]
                    nav(
                        t,
                        "Mais sobre " + esc(t[5].split(":")[0]),
                        sorted(z, key=lambda x: incoming[x[1]]),
                        7,
                    )
                if u.startswith("/read/") and t[9] > 850:
                    terms = [
                        "mahjong ways",
                        "sweet bonanza",
                        "fortune tiger",
                        "pg soft",
                        "pragmatic play",
                        "slot volatility",
                        "big bass",
                        "aviator",
                        "plinko",
                        "gates of olympus",
                        "fortune rabbit",
                        "fortune ox",
                        "dragon tiger",
                        "sugar rush",
                        "wild",
                        "scatter",
                        "rtp",
                        "paytable",
                        "volatilitas",
                        "pengali",
                        "ফ্রি স্পিন",
                        "ওয়াইল্ড",
                        "আরটিপি",
                        "রিল",
                        "ক্যাসকেড",
                        "গুণক",
                    ]
                    matches = [term for term in terms if term in t[5].lower()]
                    others = [
                        z
                        for q, z in items.items()
                        if q.startswith("/read/")
                        and z[9] > 850
                        and any(m in z[5].lower() for m in matches)
                    ]
                    nav(t, langs[lang][1], others, 2)
            if d == "pulsopg.com.br":
                assert "/sobre/" in items and "/sobre" not in items
                edits["/sitemap.xml"] = dict(
                    tags=["规范网址去重"], xml=True, links=[], oldcount=0
                )
            future = collections.Counter(
                edits.get(u, {}).get("title", t[4]) for u, t in items.items()
            )
            for u, x in list(edits.items()):
                if x.get("xml"):
                    continue
                if x["title"] != x["old"] and future[x["title"]] > 1:
                    x["title"] = x["old"]
                    x["tags"] = [
                        t
                        for t in x["tags"]
                        if "标题" not in t and "站名" not in t and "合集" not in t
                    ]
                if not x["tags"]:
                    del edits[u]
                    continue
                stats.update(x["tags"])
            if edits:
                rows[d] = dict(k=k, r=r, iso=lang, pages=edits)
    from local_hubs import hubs

    hubs(rows)
    save("plan.json", rows)
    print(
        stats,
        len(rows),
        sum(len(x["pages"]) for x in rows.values()),
        collections.Counter(x["r"] for x in rows.values()),
    )


if __name__ == "__main__":
    plan()
