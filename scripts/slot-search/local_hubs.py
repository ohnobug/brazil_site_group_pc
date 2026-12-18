"""Local reader guides for seven landing pages with measured Google referrals."""

import html
import re

from market_plan import read

GUIDES = {
    "jhilikbet.com": (
        "Baccarat Deluxe ও Chocolate Deluxe কীভাবে আলাদা?",
        "দুটির নামেই Deluxe আছে। তবে প্রথমটি তাসের খেলা আর দ্বিতীয়টি ভিডিও স্লট। বাংলায় নিয়ম পড়ার সময় প্রথমেই খেলার ধরন মিলিয়ে নিন।",
        [
            (
                "baccarat-deluxe",
                "Baccarat Deluxe",
                "তাসের মান ও হাতের ফল কীভাবে পড়তে হয়, তা দেখুন। এখানে রিলের সারি খোঁজার দরকার নেই।",
            ),
            (
                "chocolate-deluxe",
                "Chocolate Deluxe",
                "রিলের প্রতীক আর তাসের মান আলাদা বিষয়। আরটিপি উল্লেখ থাকলে সেটিকে দীর্ঘমেয়াদি গড় হিসেবে পড়ুন।",
            ),
            (
                "chicky-run",
                "Chicky Run",
                "পর্দার চলমান দৃশ্য আর নিয়মে লেখা ফলের শর্ত পাশাপাশি মিলিয়ে দেখুন।",
            ),
        ],
    ),
    "shonarbet.com": (
        "প্রতীক বদল, গুণক আর নতুন ঘূর্ণন চিনবেন কীভাবে?",
        "Candy Superwin, Speed Winner ও Wild Fireworks-এর বাংলা নির্দেশিকায় পর্দার পরিবর্তন, গুণক ও প্রতীকের ভূমিকা আলাদা করে দেখুন।",
        [
            (
                "candy-superwin",
                "Candy Superwin",
                "কয়েকটি ঘর খালি হয়ে আবার পূর্ণ হলে ঘূর্ণনের সংখ্যাও বদলেছে কি না দেখুন। পর্দা বদল আর নতুন ঘূর্ণন এক বিষয় নয়।",
            ),
            (
                "speed-winner",
                "Speed Winner",
                "গুণক দেখলে আগে দেখুন সেটি কোন সংখ্যার পাশে আছে। একটি প্রতীকের মান আর পুরো ফলের হিসাব আলাদা রাখুন।",
            ),
            (
                "wild-fireworks",
                "Wild Fireworks",
                "নামের Wild আর নিয়মের Wild প্রতীকের অর্থ মিলিয়ে নিন। কোন প্রতীকের বিকল্প হিসেবে এটি কাজ করে, তা তালিকায় খুঁজুন।",
            ),
        ],
    ),
    "shonaslots.com": (
        "রিলের আকার বদল আর প্রতীক বদলের পার্থক্য",
        "বাংলায় Buffalo Win, Caishen Wins ও Big Bass Bonanza পড়ার সময় তিনটি প্রশ্ন করুন। কোন ঘর বদলেছে, কখন বদলেছে আর কোন শর্তে ফল গণনা হয়েছে?",
        [
            (
                "buffalo-win",
                "Buffalo Win",
                "Infinity Reels অংশে পুরোনো ঘরে নতুন ছবি এসেছে নাকি নতুন রিল যোগ হয়েছে, তা মিলিয়ে দেখুন।",
            ),
            (
                "caishen-wins",
                "Caishen Wins",
                "ক্যাসকেডের আগে ও পরে একই ঘর অনুসরণ করুন। এতে প্রতীক সরে যাওয়া আর রিল বেড়ে যাওয়ার পার্থক্য বোঝা যায়।",
            ),
            (
                "big-bass-bonanza",
                "Big Bass Bonanza",
                "মূল খেলা ও বোনাসের নিয়ম আলাদা করে পড়ুন। মাছের গায়ে লেখা সংখ্যা কখন মোট ফলে যোগ হয়, সেটাই এখানে মূল প্রশ্ন।",
            ),
        ],
    ),
    "pinasslots.com": (
        "How to read a slot screen, one rule at a time",
        "Compare the grid, winning patterns and symbol changes in three game guides. Start with one question in Filipino, “Ano ang nagbago sa screen?”",
        [
            (
                "fortune-tiger",
                "Fortune Tiger",
                "Count positions across and down before tracing the lines. A row of matching pictures and a listed payline can be different things.",
            ),
            (
                "buffalo-win",
                "Buffalo Win",
                "Check the meaning of “ways” against the rules. A change in reel count is a separate question from how matching symbols are counted.",
            ),
            (
                "mahjong-ways-2",
                "Mahjong Ways 2",
                "Note the original tile, what triggers its change and which symbol appears in the next frame.",
            ),
        ],
    ),
    "sinagslots.com": (
        "What counts toward the total in a bonus round?",
        "Read three examples of a value on the screen, a running total and a spin counter. In Filipino, “ilang ikot pa?” asks how many spins remain.",
        [
            (
                "big-bass-bonanza",
                "Big Bass Bonanza",
                "A number printed on a fish is easy to mistake for a credited amount. Read the fisherman rule to find the step that connects the two.",
            ),
            (
                "caishen-wins",
                "Caishen Wins",
                "Compare the initial free-spin award with a retrigger. Both can appear in the same counter, so note the total just before a symbol lands.",
            ),
            (
                "chaos-crew",
                "Chaos Crew",
                "Separate the symbol labels from the values they modify. Check the edition in the archived description before comparing it with another screen.",
            ),
        ],
    ),
    "talaslots.com": (
        "Which symbol changed the result?",
        "Use these English guides to distinguish symbol roles, wheel results and game editions. “Aling simbolo?” is a useful first question before reading a crowded paytable.",
        [
            (
                "leprechaun-riches",
                "Leprechaun Riches",
                "Compare an ordinary icon with a feature symbol. Start with what each one does, then check whether that role changes in a different round.",
            ),
            (
                "mayan-destiny",
                "Mayan Destiny",
                "Read the wheel in sequence. Mark the selected segment first, then follow how its value appears in the result.",
            ),
            (
                "gates-of-olympus-2500",
                "Gates of Olympus 2500",
                "Check the full edition name. Similar artwork alone does not establish that two versions have the same feature rules.",
            ),
        ],
    ),
    "koinseroja.com": (
        "Cara membaca aturan permainan di layar ponsel",
        "Panduan berbahasa Indonesia untuk membedakan jenis permainan, membaca istilah di layar, dan menemukan aturan yang sesuai dengan versi yang dibuka.",
        [
            (
                "/panduan/mengenal-jenis-permainan",
                "Kenali jenis permainan",
                "Mulai dari cara hasil ditampilkan. Istilah kartu, gulungan, dan putaran merujuk pada bagian yang berbeda. Catat istilah yang muncul di layar sebelum membuka panduan.",
            ),
            (
                "/panduan/pengantar-permainan",
                "Baca urutan aturan",
                "Pisahkan syarat pemicu dari hasilnya. Kata “jika” menunjukkan kondisi yang diperlukan. Bagian setelahnya menjelaskan apa yang terjadi ketika kondisi itu terpenuhi.",
            ),
            (
                "/ponsel/akses-melalui-ponsel",
                "Periksa tampilan di ponsel",
                "Perbesar teks atau ubah orientasi layar jika kolom terakhir terpotong. Cocokkan nama versi di bagian informasi dengan judul panduan.",
            ),
        ],
    ),
}


def hubs(rows):
    pages = {(t[0], t[1]): t for k in ["asia", "br"] for t in read(k + "-pages.json")}
    for d, h in read("hubs.json").items():
        heading, desc, posts = GUIDES[d]
        x = rows[d]
        links = []
        for path, name, body in posts:
            u = path if path.startswith("/") else "/games/" + path
            assert (
                (d, u) in pages
                and not pages[d, u][8]
                and pages[d, u][7] == "https://" + d + u
            )
            links.append([u, html.escape(name), html.escape(body)])
        old = re.search("<title>(.*?)</title>", h)[1]
        brand = old.split(" · ")[1]
        header = re.search(r'<header class="library-heading">.*?</header>', h, re.S)[0]
        assert h.count(header) == 1
        oldmeta = re.search('<meta name="description" content="([^"]+)', h)[1]
        x["pages"]["/games"] = dict(
            og=True,
            old=old,
            title=html.escape(heading + " | " + brand),
            oldcount=0,
            stats=1,
            tags=["本土搜索落地页"],
            links=[],
            hub=[header, html.escape(heading), oldmeta, html.escape(desc), links],
        )
        p = x["pages"]["/library"]
        p["links"].insert(0, ["/games", html.escape(heading)])
        p["heading"] = {
            "PH": "Reading paths and site information",
            "BD": "পড়ার নির্দেশিকা ও সাইটের তথ্য",
            "ID": "Panduan dan informasi situs",
        }[x["r"]]
        x["pages"]["/sitemap.xml"] = dict(
            xml=True, add=True, oldcount=0, tags=["新增目录网址"], links=[]
        )
