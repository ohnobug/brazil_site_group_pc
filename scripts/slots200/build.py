from inventory import *
from spectrum import spectrum
from functools import lru_cache


@lru_cache(None)
def headline_map():
    path = WORK / "headlines.json"
    return load(path) if path.exists() else {}


from localize import strings, brand
from html import escape as E
import shutil, urllib.parse
from collections import Counter

palettes = [
    ("f9f4e9", "1e2926", "006047", "e5eddf"),
    ("101723", "f7f8fa", "84d9ff", "1c293d"),
    ("fffaf0", "2a1921", "a12838", "f5e5d4"),
    ("fcf9f5", "1e2543", "3543b7", "e3e9ff"),
    ("161d18", "f6f6db", "d6ef69", "233a30"),
    ("fff7f1", "2e1f1b", "a53d0e", "ffe4bf"),
    ("241b31", "fff4fb", "ffafc2", "382948"),
    ("fafafa", "191919", "b31b25", "eeeeeb"),
    ("f8f2ff", "27113e", "6d259d", "e9d9fd"),
    ("121212", "fdf4dd", "ffca60", "282625"),
    ("f4fbfa", "123538", "00636d", "deeeef"),
    ("233143", "fffdfa", "ffce91", "30415a"),
    ("f9faee", "183126", "44620a", "e9efcb"),
    ("300f19", "fff5ea", "ffc96d", "4b1e29"),
    ("fff8e8", "151d34", "034a81", "f5edce"),
    ("fef4f8", "28151c", "aa155c", "f7dce5"),
    ("152f31", "e7fcf6", "86ead0", "264246"),
    ("f9faf6", "152b41", "2e5469", "e9efee"),
    ("151721", "efeaff", "cfbaff", "232739"),
    ("fffdf9", "202222", "7d4131", "f4e8de"),
]
heads = [
    "Georgia,serif",
    "Arial,sans-serif",
    "Cambria,Georgia,serif",
    '"Trebuchet MS",sans-serif',
    '"Arial Black",Arial,sans-serif',
    '"Palatino Linotype",Georgia,serif',
]
icons = [
    '<path d="M7 22 22 6l15 16-15 16zM14 22h16M22 6v32"/>',
    '<circle cx="22" cy="22" r="14"/><path d="M12 12 32 32M12 32 32 12"/>',
    '<path d="M9 12h26M9 22h18M9 32h26M15 6v32"/>',
    '<path d="m22 6 5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/>',
    '<path d="M7 27 15 9l7 19L29 9l8 18M11 34h22"/>',
    '<path d="M22 6 7 15v15l15 8 15-8V15zM7 15l15 9 15-9M22 24v14"/>',
]


def textfile(p, s):
    p.parent.mkdir(exist_ok=True, parents=True)
    p.write_text(s, encoding="utf8")


def txt(s):
    return E(str(s), quote=True)


def short(s, n):
    if len(s) <= n:
        return s
    return s[: n - 1].rsplit(" ", 1)[0] + "…"


def slug(p):
    return "-vs-".join(p)


def scopes(html, key):
    return re.sub(
        r'class="([^"]+)"',
        lambda m: 'class="' + " ".join(key + "-" + z for z in m[1].split()) + '"',
        html,
    )


def docpath(s, p):
    return WORK / "comparisons" / s["key"] / (slug(p) + ".json")


def gamepath(lang, k):
    return WORK / "revised" / lang / (k + ".json")


def choose(s, p):
    fixed = WORK / "proofs" / s["key"] / (slug(p) + ".json")
    return fixed if fixed.exists() else docpath(s, p)


def media(k):
    return "media/" + k + ".webp"


def image(k, g, cls="", priority=False):
    return (
        f'<img src="{media(k)}" alt="{txt(g[k]["title"])}" width="380" height="380" '
        + (f'class="{cls}" ' if cls else "")
        + ('fetchpriority="high"' if priority else 'loading="lazy"')
        + ">"
    )


def style(s):
    i = s["i"]
    n = i % 20
    r = random.Random(s["key"])
    bg, ink, key, panel = palettes[(i * 7 + i // 20 * 3) % 20]
    rad = r.choice([0, 2, 5, 9, 14, 20])
    vars = {
        "paper": "#" + bg,
        "ink": "#" + ink,
        "key": "#" + key,
        "panel": "#" + panel,
        "scheme": "dark" if int(bg[:2], 16) < 120 else "light",
        "head": heads[(i // 4 + n * 3) % 6],
        "body": '"Nirmala UI","Noto Sans Bengali",sans-serif'
        if s["lang"] == "bn-BD"
        else r.choice(
            [
                "Arial,sans-serif",
                '"Segoe UI",Arial,sans-serif',
                '"Trebuchet MS",Arial,sans-serif',
            ]
        ),
        "weight": r.choice([650, 700, 800]),
        "tracking": r.choice(["-.03em", "-.012em", "-.04em"]),
        "rule": "color-mix(in srgb,var(--ink) 22%,transparent)",
        "r": str(rad) + "px",
        "btn": str(r.choice([rad, rad, 40])) + "px",
        "max": str(r.choice([1150, 1200, 1260, 1300, 1360])) + "px",
        "gap": str(r.choice([18, 24, 28, 34])) + "px",
        "cols": r.choice([3, 4]),
    }
    css = read(ROOT / "base.css")
    css = re.sub(
        r"\.([a-zA-Z][a-zA-Z0-9-]*)", lambda m: "." + s["key"] + "-" + m[1], css
    )
    return (
        ":root{"
        + ";".join("--" + k + ":" + str(v) for k, v in vars.items())
        + "}\n"
        + css
    )


def design(s):
    i = s["i"]
    return (
        i % 20,
        (i // 20 + i % 20) % 6,
        ((i // 20) // 6 * 3 + i % 20) % 6,
        (i // 20 * 3 + i % 20) % 5,
    )


class Edition:
    def __init__(self, s, games, out):
        self.s = s
        self.dir = out / s["domain"]
        self.name = brand(s)
        self.key = s["key"]
        self.host = "https://" + s["domain"] + "/"
        self.lang = s["lang"]
        self.l = strings(self.lang)
        self.g = games
        self.pages = []
        self.books = s["books"]
        self.layout, self.mast, self.skin, self.article = design(s)
        self.articles = [
            (p, load(WORK / "final" / s["key"] / (slug(p) + ".json")))
            for p in s["pairs"]
        ]
        for pair, doc in self.articles:
            doc["title"] = headline_map().get(
                self.key + "/" + slug(pair) + ".json", doc["title"]
            )
        self.books = list(dict.fromkeys(self.articles[0][0] + self.books))
        self.ref = {k: load(gamepath(self.lang, k)) for k in self.books}
        self.dir.mkdir(parents=True, exist_ok=True)
        self.prefix = dict(zip(langs, ["comparar", "bandingkan", "compare", "tulona"]))[
            self.lang
        ]
        self.index = (
            dict(zip(langs, ["leituras", "bacaan", "features", "lekha"]))[self.lang]
            + ".html"
        )
        self.about = (
            dict(zip(langs, ["sobre", "tentang", "about", "porichoy"]))[self.lang]
            + ".html"
        )
        self.tool = self.prefix + ".html"
        self.svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" fill="currentColor" rx="{[2, 11, 22][s["i"] % 3]}"/><g stroke="var(--paper)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" fill="none">{icons[(s["i"] // 3) % 6]}</g></svg>'

    def url(self, p):
        return self.prefix + "-" + slug(p) + ".html"

    def pair(self, p, primary=False):
        return (
            '<div class="pair">'
            + "".join(image(k, self.g, priority=primary) for k in p)
            + "</div>"
        )

    def namepair(self, p):
        return " × ".join(txt(self.g[k]["title"]) for k in p)

    def feature(self, i=0, mode="card"):
        p, d = self.articles[i]
        label = f'<div class="label">{self.namepair(p)}</div>'
        title = f"<h3>{txt(d['title'])}</h3>"
        if mode == "number":
            inside = f"<div>{label}{title}</div>" + image(p[0], self.g)
        elif mode == "item":
            inside = image(p[0], self.g) + f"<div>{label}{title}</div>"
        elif mode == "indexrow":
            inside = (
                self.pair(p)
                + f'<div>{label}{title}<p class="short">{txt(d["lead"])}</p></div><span class="icon">↗</span>'
            )
        else:
            inside = (
                self.pair(p) + label + title + f'<p class="short">{txt(d["lead"])}</p>'
            )
        return f'<a class="{mode}" href="{self.url(p)}" data-doc="{slug(p)}" data-refs="{" ".join(p)}">{inside}</a>'

    def group(self, kind, items):
        return '<div class="' + kind + '">' + "".join(items) + "</div>"

    def imglist(self, kind, keys):
        return self.group(
            kind, [f'<a href="{self.tool}?a={k}">{image(k, self.g)}</a>' for k in keys]
        )

    def hero(self, i=0):
        p, d = self.articles[i]
        return f'<div class="hero"><div class="eyebrow">{self.namepair(p)}</div><h1>{txt(d["title"])}</h1><p class="intro">{txt(d["lead"])}</p><a class="cta" href="{self.url(p)}">{self.l["read"]} <span>↗</span></a></div>'

    def section(self, h, url, body):
        return f'<section class="block"><div class="section"><h2>{h}</h2><a href="{url}">{self.l["all"]} ↗</a></div>{body}</section>'

    def book(self, k):
        return f'<a href="{self.tool}?a={k}">{image(k, self.g)}<h3>{txt(self.g[k]["title"])}</h3><p class="short">{txt(self.ref[k]["hook"])}</p></a>'

    def home(self):
        n = self.layout
        p, d = self.articles[0]
        l = self.l
        h = self.hero()
        photo = self.pair(p, True)
        a, b = (image(k, self.g, priority=True) for k in p)

        def stories(start, count, mode="item", kind="stack"):
            return self.group(
                kind,
                [
                    self.feature(j, mode)
                    for j in range(start, min(start + count, len(self.articles)))
                ],
            )

        def gallery(kind, num):
            return self.imglist(kind, self.books[:num])

        def panel(kind, *blocks):
            return self.group(kind, blocks)

        cluster = gallery("cluster", 3)
        quilt = gallery("quilt", 4)
        pile = panel("pile", a, b)
        series = f'<div class="eyebrow">{l["series"]} · {l["edition"]} 01</div>'
        strip = (
            '<div class="ribbon">'
            + "".join(
                f'<a href="{self.tool}?a={k}">{txt(self.g[k]["title"])} ↗</a>'
                for k in self.books[:5]
            )
            + "</div>"
        )
        if n == 0:
            top = panel("split", h, pile)
        elif n == 1:
            top = panel(
                "deck",
                panel("stack", photo, h),
                panel("tint", f"<h2>{l['recent']}</h2>", stories(1, 4)),
            )
        elif n == 2:
            top = panel("poster", a, h, b)
        elif n == 3:
            top = panel("board", panel("panel", h), stories(1, 5, "number"))
        elif n == 4:
            top = panel("banner", a, h)
        elif n == 5:
            top = panel("center", h) + gallery("shelf", 5)
        elif n == 6:
            top = panel("columns", panel("stack", series, h), gallery("squares", 9))
        elif n == 7:
            top = panel("stage", cluster, h)
        elif n == 8:
            top = panel(
                "deck",
                panel("stack", h, strip),
                panel(
                    "quilt",
                    a,
                    b,
                    image(self.books[2], self.g),
                    image(self.books[3], self.g),
                ),
            )
        elif n == 9:
            top = panel("photo", photo, h)
        elif n == 10:
            top = panel(
                "rail",
                "<aside><h2>"
                + l["games"]
                + "</h2>"
                + "".join(
                    f'<a href="{self.tool}?a={k}">{txt(self.g[k]["title"])}</a>'
                    for k in self.books[:7]
                )
                + "</aside>",
                panel("split", h, cluster),
            )
        elif n == 11:
            top = panel("split", quilt, panel("leftline", h))
        elif n == 12:
            top = panel(
                "spread",
                stories(1, 3),
                panel("stack", photo, h),
                stories(4, 3, "number"),
            )
        elif n == 13:
            top = panel("banner", h, panel("pile", b, a))
        elif n == 14:
            top = panel(
                "split", panel("stack", series, h), panel("stack", photo, stories(1, 2))
            )
        elif n == 15:
            top = panel("rack", a, h) + strip
        elif n == 16:
            top = panel("stage", h, photo) + stories(1, 2, "item", "listing")
        elif n == 17:
            top = strip + panel("split lead", pile, h)
        elif n == 18:
            top = panel("columns", panel("stack", h, photo), stories(1, 3, "indexrow"))
        else:
            top = panel(
                "split", panel("stack", h, stories(1, 1)), gallery("mosaic", 12)
            )
        used = {1: 5, 3: 6, 12: 7, 14: 3, 16: 3, 18: 4, 19: 2}.get(n, 1)
        count = 4 if n % 3 else 3
        first = self.section(
            l["features"],
            self.index,
            stories(used, count, "card", "grid")
            if self.skin % 2 == 0
            else stories(used, 4, "indexrow", "listing"),
        )
        second = self.section(
            l["library"],
            self.tool,
            self.group("grid books", [self.book(k) for k in self.books[:6]]),
        )
        start = used + (count if self.skin % 2 == 0 else 4)
        back = (
            self.section(
                l["next"],
                self.index,
                stories(start, 6, "number" if n % 2 else "item", "listing"),
            )
            if len(self.articles) > start
            else ""
        )
        return (
            '<div class="lead">'
            + top
            + "</div>"
            + (first + second if n % 3 else second + first)
            + back
        )

    def shell(self, file, heading, desc, main, kind="WebPage", index=True):
        l = self.l
        title = txt(short(heading, 68) + " · " + self.name)
        description = txt(short(desc, 154))
        url = self.host + ("" if file == "index.html" else file)
        if index:
            self.pages.append(url)
        brand = f'<a href="index.html" class="brand">{self.svg}{self.name}</a>'
        nav = "".join(
            '<a href="'
            + f
            + '"'
            + (' aria-current="page"' if f == file else "")
            + ">"
            + l[k]
            + "</a>"
            for k, f in [
                ("home", "index.html"),
                ("features", self.index),
                ("tool", self.tool),
                ("about", self.about),
            ]
        )
        icons = f'<div class="tools"><a href="saved.html" aria-label="{l["saved"]}"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8"><path d="M5 3h14v18l-7-5-7 5Z"/></svg></a><a href="{self.index}#search" aria-label="{l["search"]}"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></a></div>'
        jsonld = {
            "@context": "https://schema.org",
            "@type": kind,
            "name": heading,
            "url": url,
            "inLanguage": self.lang,
            "description": short(desc, 154),
        }
        if kind == "Article":
            jsonld.update(
                headline=self.headline,
                publisher={"@type": "Organization", "name": self.name},
                image=[self.host + media(k) for k in self.current],
            )
        jsonld = json.dumps(jsonld, ensure_ascii=False).replace("<", "\\u003c")
        html = f'''<!doctype html><html lang="{self.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title>
<meta name="robots" content="{"index,follow" if index else "noindex,follow"}"><meta name="description" content="{description}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{description}"><meta property="og:image" content="{self.host + media(self.current[0] if kind == "Article" else self.articles[0][0][0])}">
<link rel="stylesheet" href="{self.key}.css"><link rel="icon" href="mark.svg"><script type="application/ld+json">{jsonld}</script><script src="app.js" defer></script></head>
<body data-site="{self.key}" class="skin{self.skin}"><a class="skip" href="#main">{l["jump"]}</a>
<header class="top mast{self.mast}"><div class="wrap nav">{brand}<nav class="links">{nav}</nav>{icons}</div></header>
<main id="main" class="wrap">{main}</main>
<footer class="footer"><div class="wrap"><div class="row">{brand}<div class="links">{nav}</div></div><p>{l["note"]} · <a class="under" href="saved.html">{l["saved"]}</a></p></div></footer></body></html>'''
        textfile(self.dir / file, scopes(html, self.key))

    def articlepage(self, p, d):
        l = self.l
        self.current = p
        self.headline = d["title"]
        related = [
            i
            for i, (other, _) in enumerate(self.articles)
            if other != p and set(p) & set(other)
        ]
        if not related:
            related = [i for i, (other, _) in enumerate(self.articles) if other != p]
        other = self.group("stack", [self.feature(i, "item") for i in related[:4]])
        title = self.namepair(p)
        trail = f'<div class="trail"><a href="{self.index}">{l["features"]}</a> / {title}</div>'
        lead = f'<div class="hero"><h1>{txt(d["title"])}</h1><p class="intro">{txt(d["lead"])}</p></div>'
        save = f'<div class="actions"><button type="button" data-save="{slug(p)}" data-add="{l["remember"]}" data-remove="{l["forget"]}" data-error="{l["error"]}">{l["remember"]}</button><a class="more" href="{self.tool}?a={p[0]}&amp;b={p[1]}">{l["tool"]} ↗</a></div>'
        body = f'<p>{txt(d["analysis"])}</p><div class="panel"><h2>{l["question"]}</h2><p>{txt(d["check"])}</p></div>'
        body += spectrum(p, self.g, self.lang)
        body += f'<p><a class="under" href="{self.tool}?a={p[0]}&amp;b={p[1]}">{l["tool"]} · {title} ↗</a></p>'
        body += f'<p class="meta"><a href="{self.about}">{l["source"]}</a> · {self.name}</p>'
        aside = f"<aside><h2>{l['next']}</h2>{other}</aside>"
        photo = self.pair(p, True)
        if self.article == 0:
            main = f'<div class="split storyhead">{lead}{photo}</div>{save}<div class="reading"><article class="prose">{body}</article>{aside}</div>'
        elif self.article == 1:
            main = (
                f'<article class="focus">{lead}{save}{photo}<div class="prose">{body}</div></article>'
                + self.section(l["next"], self.index, other)
            )
        elif self.article == 2:
            main = f'<div class="reading"><article class="prose">{lead}{save}<br>{body}</article><div>{photo}<br>{aside}</div></div>'
        elif self.article == 3:
            main = f'<div class="center">{lead}{save}</div><div class="reading"><article class="prose">{photo}<br>{body}</article>{aside}</div>'
        else:
            main = f'<div class="stage storyhead">{photo}{lead}</div>{save}<div class="reading"><article class="prose">{body}</article>{aside}</div>'
        self.shell(
            self.url(p), title + " · " + d["title"], d["lead"], trail + main, "Article"
        )

    def generate(self):
        l = self.l
        textfile(self.dir / (self.key + ".css"), style(self.s))
        textfile(
            self.dir / "mark.svg",
            self.svg.replace("currentColor", "#20242f").replace("var(--paper)", "#fff"),
        )
        shutil.copyfile(ROOT / "app.js", self.dir / "app.js")
        (self.dir / "media").mkdir(exist_ok=True)
        for k in self.books:
            shutil.copyfile(WORK / "art" / (k + ".webp"), self.dir / media(k))
        self.shell(
            "index.html",
            l["series"] + " · " + self.namepair(self.articles[0][0]),
            self.name
            + " · "
            + l["series"]
            + " · "
            + ", ".join(self.g[k]["title"] for k in self.books[:6]),
            self.home(),
            "WebSite",
        )
        for p, d in self.articles:
            self.articlepage(p, d)
        for saved in [False, True]:
            title = l["saved" if saved else "features"]
            controls = (
                "<div data-saved></div>"
                if saved
                else f'<input type="search" id="search" aria-label="{l["search"]}" placeholder="{l["search"]}">'
            )
            rows = self.group(
                "grid" if self.skin in [0, 2, 4] else "listing",
                [
                    self.feature(i, "card" if self.skin in [0, 2, 4] else "indexrow")
                    for i in range(len(self.articles))
                ],
            )
            main = f'<div class="row lead"><h1>{title}</h1>{controls}</div><p data-none hidden>{l["empty" if saved else "none"]}</p><div class="lead">{rows}</div>'
            self.shell(
                "saved.html" if saved else self.index,
                title,
                l["series"] + " · " + ", ".join(self.g[k]["title"] for k in self.books),
                main,
                "CollectionPage",
                not saved,
            )

        def entry(k):
            r = self.ref[k]
            return f"{image(k, self.g, 'thumb')}<h2>{txt(self.g[k]['title'])}</h2><p>{txt(r['lead'])}</p><p>{txt(r['structure'])}</p><p>{txt(r['motion'])}</p><details><summary>{txt(r['question'])}</summary><p>{txt(r['answer'])}</p></details>"

        templates = "".join(
            f'<template id="slot-{k}">{entry(k)}</template>' for k in self.books
        )

        def column(i):
            options = "".join(
                f'<option value="{k}" {"selected" if i == j else ""}>{txt(self.g[k]["title"])}</option>'
                for j, k in enumerate(self.books)
            )
            return f'<div class="panel"><select data-selector aria-label="{l["games"]} {i + 1}">{options}</select><br><br><div data-column="{i}">{entry(self.books[i])}</div></div>'

        main = f'<div class="lead"><span class="eyebrow">{l["tool"]}</span><h1>{l["views"]}</h1></div>{templates}<div class="twin">{column(0)}{column(1)}</div>'
        main += self.section(
            l["next"],
            self.index,
            self.group(
                "listing", [self.feature(i, "item") for i in range(len(self.articles))]
            ),
        )
        self.shell(
            self.tool,
            l["tool"],
            l["views"] + " · " + ", ".join(self.g[k]["title"] for k in self.books),
            main,
        )
        sources = "".join(
            f"<li>{txt(self.g[k]['title'])} — {txt(urllib.parse.urlsplit(self.g[k]['src']).hostname)}</li>"
            for k in sorted(self.books)
        )
        main = f'<div class="focus lead"><h1>{l["about"]} · {self.name}</h1><div class="prose"><p>{l["method"]}</p><p>{l["policy"]}</p><h2>{l["source"]}</h2><ul>{sources}</ul></div></div>'
        self.shell(
            self.about, l["about"], self.name + " · " + l["method"], main, "AboutPage"
        )
        textfile(
            self.dir / "robots.txt",
            f"User-agent: *\nAllow: /\nSitemap: {self.host}sitemap.xml\n",
        )
        textfile(
            self.dir / "sitemap.xml",
            '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            + "".join(f"<url><loc>{url}</loc></url>" for url in self.pages)
            + "</urlset>",
        )


def build(sites, out):
    games = load(WORK / "inventory.json")
    for s in sites:
        edition = Edition(s, games, out)
        edition.generate()


if __name__ == "__main__":
    build(load(WORK / "ready.json"), WORK / "web")
