"""Read-only measurements of each archived WebP, kept independent of model claims."""

from inventory import *
from PIL import Image
from functools import lru_cache
from html import escape


@lru_cache(None)
def details(k):
    with Image.open(WORK / "art" / (k + ".webp")) as im:
        w, h = im.size
        sample = im.convert("RGB").resize((100, 100), Image.Resampling.BOX)
        palette = sample.quantize(
            5, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
        )
        colors = palette.getpalette()
        bands = sorted(
            [
                (count, "#%02X%02X%02X" % tuple(colors[n * 3 : n * 3 + 3]))
                for count, n in palette.getcolors()
            ],
            reverse=True,
        )
        hist = sample.convert("L").histogram()
        return w, h, bands, sum(hist[128:]) / 100


copy = [
    (
        "As cores das capas",
        "Tons claros",
        "Dividimos cada capa em cinco grupos de cor. A faixa mostra a proporção de cada grupo. Para medir os tons claros, contamos os pixels com luminosidade de 128 ou mais numa escala de 0 a 255. A medida inclui o logotipo e o fundo.",
        "Ver a capa em tamanho original",
        "Tons de cinza",
        "Em cores",
    ),
    (
        "Warna sampul",
        "Piksel terang",
        "Setiap sampul dibagi menjadi lima kelompok warna. Lebar setiap bidang menunjukkan porsinya. Piksel dengan tingkat keabuan minimal 128 pada skala 0 sampai 255 dihitung sebagai piksel terang. Logo dan latar ikut dihitung.",
        "Buka sampul asli",
        "Skala abu-abu",
        "Berwarna",
    ),
    (
        "Cover colors",
        "Light pixels",
        "Each strip groups the cover into five colors. The width of each band shows its share. We count pixels at or above 128 on a grayscale from 0 to 255 as light. This includes the logo and background.",
        "Open original cover",
        "Grayscale",
        "Full color",
    ),
    (
        "প্রচ্ছদের রং",
        "উজ্জ্বল পিক্সেল",
        "প্রতিটি প্রচ্ছদের রং পাঁচটি দলে ভাগ করা হয়েছে। রঙের অংশ যত বড়, ফিতায় তার জায়গা তত বেশি। ধূসর মাত্রায় ০ থেকে ২৫৫ এর মধ্যে ১২৮ বা তার বেশি হলে পিক্সেলটিকে উজ্জ্বল ধরা হয়েছে। লোগো ও পটভূমিও এতে অন্তর্ভুক্ত।",
        "মূল প্রচ্ছদ দেখুন",
        "সাদাকালো",
        "রঙিন",
    ),
]


def spectrum(p, games, lang):
    title, key, note, original, gray, color = copy[langs.index(lang)]

    def panel(k):
        w, h, bands, bright = details(k)
        label = escape(games[k]["title"])
        bars = "".join(
            f'<i style="flex:{count};background:{hexcode}" title="{hexcode}"></i>'
            for count, hexcode in bands
        )
        return f'<figure><a href="media/{k}.webp" aria-label="{original} · {label}"><img loading="lazy" src="media/{k}.webp" width="{w}" height="{h}" alt="{label}"></a><figcaption>{label}</figcaption><div class="bands">{bars}</div><span>{key} · {bright:.1f}%</span></figure>'

    return f'<section data-tones><h2>{title}</h2><div class="swatches">{panel(p[0])}{panel(p[1])}</div><button type="button" data-gray="{gray}" data-color="{color}" aria-pressed="false">{gray}</button><p class="caption">{note}</p></section>'
