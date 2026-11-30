"""Resolve imported ad placeholders without depending on the reference ad network."""
from html import escape
from pathlib import Path
import json
from bs4 import BeautifulSoup


def complete_home(main, articles):
    replacements = [
        ('card-skeleton-xs', '/mercados/axia-'),
        ('card-horizontal-skeleton', '/mercados/gpa-'),
    ]
    for component, prefix in replacements:
        skeleton = main.select_one(f'[data-ds-component="{component}"]')
        if not skeleton:
            continue
        item = next(a for a in articles if a['path'].startswith(prefix) and a.get('image'))
        href, image, title = (escape(item[k], quote=True) for k in ['path', 'image', 'title'])
        if component == 'card-skeleton-xs':
            markup = f'''<article class="w-full" data-rota-component="editorial-fill">
<div class="flex flex-col gap-4 pb-6 md:pb-0"><div class="flex gap-4 md:flex-col">
<div class="relative size-28 md:size-auto md:h-33.5 flex-shrink-0"><div class="w-full h-full rounded-lg overflow-hidden"><a href="{href}"><img src="{image}" alt="{title}" class="img-fluid object-cover !w-full !h-full" loading="lazy" decoding="async"></a></div></div>
<div class="flex flex-col gap-1"><a href="/mercados" class="text-sm text-wl-neutral-600 hover:underline">Mercados</a><a href="{href}" class="hover:underline"><h2 class="font-im-sans text-wl-neutral-950 text-base md:text-lg font-semibold tracking-wide md:tracking-normal">{title}</h2></a></div>
</div></div></article>'''
        else:
            markup = f'''<article class="flex gap-4 pb-4 border-b border-wl-neutral-200" data-rota-component="editorial-fill">
<div class="size-28 shrink-0"><a href="{href}"><img src="{image}" alt="{title}" class="img-fluid object-cover w-full h-full rounded-lg" loading="lazy" decoding="async"></a></div>
<div class="flex flex-col gap-1"><a href="/mercados" class="im-mob-core-description lg:im-web-core-description text-wl-neutral-600 hover:underline">Mercados</a><a href="{href}" class="hover:underline"><h3 class="im-mob-core-bold-paragraph md:im-web-core-bold-paragraph-2">{title}</h3></a></div></article>'''
        slot = skeleton.find_parent(attrs={'data-ads-type': 'Native'})
        (slot if slot is not None else skeleton).replace_with(BeautifulSoup(markup, 'html.parser'))

    strip_empty_ad_slots(main)


def strip_empty_ad_slots(main):
    # Only actual ads configured in our own CMS are rendered by layout.ejs.
    # Imported empty banners cannot be filled after the reference SDK is removed.
    for ad in list(main.select('[data-ds-component="ad"]')):
        section = ad if ad.name == 'section' else ad.find_parent('section')
        if section is not None and not section.select('[role="article"]'):
            section.decompose()
        else:
            ad.decompose()
    for widget in main.select('[data-ds-component="ibovespa-widget"]'):
        if not widget.get_text(strip=True) and not widget.select('img'):
            widget.decompose()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    template = root / 'views/rota/home.ejs'
    main = BeautifulSoup(template.read_text(encoding='utf-8'), 'html.parser')
    articles = json.loads((root / 'src/generated/rota-home.json').read_text(encoding='utf-8'))['articles']
    complete_home(main, articles)
    template.write_text(str(main), encoding='utf-8')
    header_path = root / 'views/rota/header.ejs'
    header = BeautifulSoup(header_path.read_text(encoding='utf-8'), 'html.parser')
    strip_empty_ad_slots(header)
    header_path.write_text(str(header), encoding='utf-8')
    print(json.dumps({'editorialCards': len(main.select('[data-rota-component="editorial-fill"]')), 'remainingAdSkeletons': len(main.select('[data-ds-component*="skeleton"], [data-ds-component="ad"]'))}))
