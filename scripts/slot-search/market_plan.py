"""Match the current visible story. Keep unrelated topics and editorial pages intact."""

import collections
import hashlib
import html
import json
import re
from pathlib import Path


def read(name):
    return json.loads(Path(name).read_text("utf-8-sig"))


def save(name, obj):
    Path(name).write_text(json.dumps(obj, ensure_ascii=False, indent=1), "utf8")


def digest(b):
    return hashlib.sha256(b).hexdigest()


def get(h, pattern):
    return re.search(pattern, h, re.S)[1]


def esc(s):
    return html.escape(s, quote=True)


regions = {"BR": "巴西", "PH": "菲律宾", "ID": "印度尼西亚", "BD": "孟加拉国"}
labels = {
    "pt-BR": "Português do Brasil",
    "id-ID": "Bahasa Indonesia",
    "bn-BD": "বাংলাদেশের পাঠকদের জন্য",
    "fil-PH": "Filipino · Pilipinas",
    "en-PH": "English · Philippines",
}
# Glosses refer to the topic already selected on this site, not to unverified game features.
gloss = {
    "pt-BR": [
        "Na ficha, “reels” são os rolos e “rows” são as linhas horizontais. Uma grade de cinco rolos com três posições em cada um tem 15 casas.",
        "Na tela em inglês, “multiplier” significa multiplicador. Se o valor indicado for 1,50 e o fator for 2×, o resultado dessa conta é 3,00.",
        "Em “cascades”, os símbolos removidos dão lugar a outros. Compare o primeiro e o último quadro da mesma rodada antes de contar os giros.",
        "Na tabela em inglês, procure “substitutes”. A lista ao lado mostra quais símbolos o Wild pode substituir e quais ficam de fora.",
        "“Payline” é uma linha de pagamento. Siga o desenho da linha na tabela, pois ela pode atravessar mais de uma fileira.",
        "“Free spins” são rodadas grátis. Um contador de 2/8 pode indicar a segunda rodada de oito. Confira se a legenda mostra as usadas ou as restantes.",
        "“Cluster” é um grupo de símbolos. A regra de conexão indica se elementos na diagonal entram na contagem.",
    ],
    "id-ID": [
        "Dalam panduan berbahasa Indonesia, “reel” berarti gulungan dan “row” berarti baris. Lima gulungan dengan tiga posisi per gulungan membentuk 15 petak.",
        "Istilah “multiplier” berarti pengali. Pada layar berformat Indonesia, 1,50 dikali 2 menjadi 3,00. Periksa angka mana yang dikenai pengali.",
        "Istilah “tumble” merujuk pada pergantian simbol. Beberapa perubahan layar dapat terjadi dalam satu putaran. Lihat kapan penghitung putaran berubah.",
        "Keterangan “substitutes for” menjelaskan simbol apa saja yang dapat digantikan oleh Wild. Baca juga pengecualian di bawah tabel.",
        "“Payline” berarti garis pembayaran. Urutannya mengikuti jalur pada diagram, termasuk saat jalurnya berpindah baris.",
        "“Free spins” berarti putaran gratis. Kata “remaining” menunjukkan jumlah yang tersisa, sedangkan “total” menunjukkan jumlah keseluruhan.",
        "Dalam aturan “cluster”, periksa apakah simbol harus bersentuhan di sisi yang sama atau boleh terhubung secara diagonal.",
        "RTP adalah angka teoretis untuk banyak putaran. Penulisan 96.5% dalam bahasa Inggris setara dengan 96,5% dalam bahasa Indonesia. Angka ini tidak memprediksi hasil satu sesi.",
        "Istilah “respin” berarti putaran ulang. Perhatikan gulungan mana yang berubah dan posisi mana yang tetap terkunci.",
        "“Scatter” adalah nama simbol. Lihat jumlah yang disyaratkan dan apakah ada batasan posisi pada versi yang dibahas.",
        "“Paytable” berarti tabel pembayaran. Cocokkan simbol dan jumlah kemunculannya dengan kolom yang sama sebelum membaca nilai di bawahnya.",
        "Istilah “saque” dalam arsip berbahasa Portugis berarti penarikan. Ketentuan dan mata uang pada halaman sumber berlaku dalam konteks Brasil.",
    ],
    "en-PH": [
        "A reel is a column, or “haligi” in Filipino. A row runs across the screen. Five reels with three positions each give you 15 spaces.",
        "“Multiplier” tells you which value is multiplied. In Filipino, ask “Aling halaga ang dodoble?” Check whether the 2× label sits beside a line or the total.",
        "In Filipino, “bumabagsak na mga simbolo” describes a cascade. Follow the round counter to tell a new frame from a new spin.",
        "The Filipino phrase “pamalit na simbolo” describes the Wild. Look for exceptions in the legend before assuming it replaces every icon.",
        "Follow the payline diagram from reel to reel. The Filipino word “hanay” can describe a row, but a payline may change rows.",
        "“Natitirang ikot” means spins left. A display of 3 remaining out of 8 means five have been used.",
        "Check the cluster rule for diagonal connections before counting a group of matching symbols.",
        "RTP describes a theoretical average over many rounds. It cannot tell you how much will come back in one session.",
        "A respin is a repeat spin, or “muling pag-ikot”. Compare which positions stay fixed and which reels move again.",
        "For a Scatter, check “ilang simbolo” (how many symbols) and “saan” (where). Both conditions can matter when reading the rules.",
    ],
    "fil-PH": [
        "Ang reel ay isang patayong hanay ng mga simbolo. Kung may limang reel at tig-tatlong puwesto ang bawat isa, may 15 puwesto sa screen.",
        "Ang multiplier ay inilalapat sa halagang tinutukoy sa talaan. Tingnan kung isang linya o ang kabuuan ang may markang 2×.",
        "Kapag may cascade, may mga bagong simbolong pumapalit sa mga nawala. Tingnan kung nagbago rin ang bilang ng ikot.",
        "Ang Wild ay puwedeng pumalit sa ibang simbolo. Basahin sa talaan kung alin ang kasama at alin ang hindi.",
        "",
        "",
        "",
        "Ang RTP ay teoretikal na karaniwang balik sa napakaraming ikot. Hindi nito hinuhulaan ang resulta ng isang sesyon.",
        "",
        "Sa Scatter, tingnan kung ilang simbolo ang kailangan at kung saang mga puwesto dapat lumitaw ang mga ito.",
    ],
    "bn-BD": [
        "ইংরেজি পর্দায় Reel বলতে উল্লম্ব কলাম আর Row বলতে আড়াআড়ি সারি বোঝায়। পাঁচটি রিলের প্রতিটিতে তিনটি করে ঘর থাকলে মোট ঘর হয় ১৫টি।",
        "Multiplier মানে গুণক। ১.৫০-এর পাশে ২× লেখা থাকলে গুণফল ৩.০০। গুণকটি এক সারির মানে নাকি মোট ফলে প্রযোজ্য তা দেখুন।",
        "Cascade হলে ফাঁকা ঘরে নতুন প্রতীক আসে। একবার ঘোরার মধ্যেও পর্দা কয়েকবার বদলাতে পারে। ঘূর্ণনের সংখ্যা কখন বদলায় তা দেখুন।",
        "Wild হলো বিকল্প প্রতীক। এটি কোন কোন প্রতীকের জায়গায় বসতে পারে তা নিয়মের তালিকায় দেখুন।",
        "Payline হলো প্রতীক মেলানোর নির্দিষ্ট পথ। চিত্রে পথটি এক সারি থেকে অন্য সারিতে গেছে কি না দেখুন।",
        "Free spins-এর পাশে Remaining মানে বাকি। মোট ৮টির মধ্যে ৩টি বাকি থাকলে ৫টি ঘূর্ণন শেষ হয়েছে।",
        "Cluster মানে একই ধরনের প্রতীকের গুচ্ছ। কোণাকুণি থাকা প্রতীকও গোনা হয় কি না তা নিয়মের ছবি দেখে মিলিয়ে নিন।",
        "RTP অনেক ঘূর্ণনের তাত্ত্বিক গড় ফেরতের হার। একবার খেললে কত ফেরত আসবে তা এই হার থেকে জানা যায় না।",
        "Respin মানে আবার ঘোরা। আগের ছবির সঙ্গে মিলিয়ে দেখুন কোন রিলটি স্থির আছে আর কোনটি নতুন করে ঘুরেছে।",
        "Scatter প্রতীকের সংখ্যা ও অবস্থান আলাদাভাবে দেখুন। নিয়মের ছবিতে কোনো নির্দিষ্ট ঘর চিহ্নিত আছে কি না খেয়াল করুন।",
        "Paytable হলো প্রতীক ও মানের সারণি। প্রথমে প্রতীকটি খুঁজুন, তারপর তার সংখ্যার সঙ্গে মেলে এমন কলামটি পড়ুন।",
    ],
}


def topic(t):
    for i, pat in enumerate(
        [
            "^$",
            "multipli|pengali|গুণক",
            "cascad|cascat|berjatuhan|pagbagsak|ক্যাসকেড",
            "wild|ওয়াইল্ড",
            "linhas|পে লাইন",
            "free spins|grátis|gratis|ফ্রি স্পিন",
            "cluster|grupos|ক্লাস্টার",
            "rtp|আরটিপি",
            "respin|রিস্পিন",
            "scatter",
            "tabel|পে টেবিল",
            "arsip",
        ]
    ):
        if re.search(pat, t, re.I):
            return i
    assert t in [
        "Como funciona um slot online",
        "Cara kerja mesin slot",
        "How online slots work",
        "স্লট মেশিন কীভাবে কাজ করে",
        "Paano basahin ang mga reel ng slot",
    ], t
    return 0


def plan():
    registry = read("asia-before.json")["regions"]
    rows = {}
    for k in ["asia", "new", "br"]:
        assert (
            digest(Path(k + "-kw.txt").read_bytes())
            == read(k + "-before.json")["sha256"]["00-slot-search-20261216.conf"]
        )
        for d, (r, c, h, cs, n, cr, robots, u, ci, i) in read(k + "-snap.json").items():
            assert (
                d not in rows
                and "telamundo" not in d
                and registry[d] == regions[r]
                and c == ci == cs == cr == "200"
            )
            lang = get(h, '<html lang="([^"]+)"')
            assert lang == get(i, '<html lang="([^"]+)"')
            iso = "id-ID" if lang == "id" else lang
            assert iso.endswith("-" + r)
            old = get(h, r"<title>(.*?)</title>")
            x = rows[d] = dict(
                k=k,
                r=r,
                iso=iso,
                u=u,
                old=old,
                title=old,
                stats=[t.count("data-website-id=") for t in (h, i)],
                replace={},
                og="og:locale" not in h,
                short=lang == "id",
                local=False,
                edition=False,
            )
            if "data-slot-reading=" not in h:
                continue
            article = get(h, r'(<section data-slot-reading="1".+?</section>)')
            term = html.unescape(get(article, r"<h2[^>]*>(.*?)</h2>"))
            note = gloss[iso][topic(term)]
            assert note
            brand = html.unescape(old.rsplit(" | ", 1)[1])
            x.update(edition=True, term=term)
            if k == "new":
                if "<head>" in h:
                    pair = get(h, r'<div class="[^"]+-eyebrow">([^<>]+)</div>\s*<h1')
                    a, b = html.unescape(pair).split(" × ")
                    href = get(
                        h,
                        r'<div class="[^"]+-eyebrow">[^<>]+</div>\s*<h1.*?<a [^>]*href="([^"]+)"',
                    )
                    x["lead"] = "/" + href
                else:
                    games = re.findall(
                        r'<a [^>]*href="(/(?:jogos|permainan)/[^/]+/)"[^>]*>(?:(?!</a>).)*?<h[23]>([^<>]+)</h',
                        h,
                        re.S,
                    )[:2]
                    a, b = [html.unescape(y[1]) for y in games]
                    x["lead"] = games[0][0]
                assert re.fullmatch("/[a-z0-9./-]+", x["lead"]), x["lead"]
                phrase = {
                    "BR": f"{a} e {b}",
                    "ID": f"{a} dan {b}",
                    "BD": f"{a} ও {b}",
                    "PH": f"{a} and {b}",
                }[r]
                title = {
                    "BR": f"{a} e {b} | Guia de slots · {brand}",
                    "ID": f"{a} dan {b} | Panduan slot · {brand}",
                    "BD": f"{phrase} | স্লট গাইড · {brand}",
                    "PH": f"{a} vs {b} | Slot guide · {brand}",
                }[r]
                description = {
                    "BR": f"Compare {phrase} em português do Brasil. Veja a disposição dos símbolos e a leitura da tela. Nesta edição, {term.lower()}.",
                    "ID": f"Bandingkan tampilan {phrase} dalam bahasa Indonesia. Lihat susunan simbol dan baca panduan “{term}”.",
                    "BD": f"বাংলাদেশের পাঠকদের জন্য বাংলায় {phrase} গেমের পর্দা ও প্রতীকের তুলনা। আরও পড়ুন “{term}”।",
                    "PH": f"Compare {phrase} in this guide for readers in the Philippines. Check the symbols on each screen, then explore “{term}”.",
                }[r]
                x.update(
                    title=esc(title),
                    desc=esc(description),
                    lead_changed=not all(g in html.unescape(old) for g in [a, b]),
                )
                for pattern, txt in [
                    (r"<title>[^<>]+</title>", "<title>" + x["title"] + "</title>"),
                    (
                        r'<meta name="description" content="[^"]+">',
                        '<meta name="description" content="' + x["desc"] + '">',
                    ),
                    (
                        r'<meta property="og:title" content="[^"]+">',
                        '<meta property="og:title" content="' + x["title"] + '">',
                    ),
                    (
                        r'<meta property="og:description" content="[^"]+">',
                        '<meta property="og:description" content="' + x["desc"] + '">',
                    ),
                ]:
                    m = re.search(pattern, h)
                    if m:
                        x["replace"][m[0]] = txt
                assert len(x["replace"]) == (4 if "<head>" in h else 2)
            if x["short"]:
                subject = (
                    html.unescape(old.split(" | ")[0])
                    .removeprefix("Arsip slot ")
                    .removeprefix("Panduan slot — ")
                )
                if "Arsip terjemahan ·" in h:
                    orig = next(
                        t
                        for t in re.findall(r"<p[^>]*>[^<>]{38,}</p>", h)
                        if "Arsip terjemahan" not in t and "Koleksi permainan" not in t
                    )
                    intro = f"Panduan {subject} untuk pembaca Indonesia. Keterangan pembayaran dari arsip Brasil tidak menunjukkan layanan yang tersedia di Indonesia."
                else:
                    orig = get(h, "(<p>Jelajahi panduan dan penjelasan[^<]+</p>)")
                    intro = f"Baca ulasan {subject} dalam bahasa Indonesia. Cocokkan nama edisi pada gambar dengan keterangan simbol. Contoh dari Brasil merujuk pada sumber aslinya."
                assert h.count(orig) == 1
                x["intro"] = [
                    orig,
                    orig.split(">")[0]
                    + ' data-local-intro="ID">'
                    + esc(intro)
                    + "</p>",
                ]
            p = (
                '<p style="font:inherit;line-height:1.6;margin:0 0 .9em;color:inherit" data-local-edition="'
                + iso
                + '"><strong>'
                + labels[iso]
                + "</strong> · "
                + esc(note)
                + "</p>"
            )
            assert article.count("</p>") == 1
            x["replace"][article] = article.replace("</p>", "</p>" + p)
            x["local"] = True
    assert set(registry) - set(rows) == {"telamundo.com.br"}
    assert len({x["title"] for x in rows.values()}) == len(rows)
    save("plan.json", rows)
    print(collections.Counter((x["k"], x["r"], x["local"]) for x in rows.values()))
    print(
        "og,short,lead changed",
        *[
            sum(bool(x.get(key)) for x in rows.values())
            for key in ["og", "short", "lead_changed"]
        ],
    )


if __name__ == "__main__":
    plan()
