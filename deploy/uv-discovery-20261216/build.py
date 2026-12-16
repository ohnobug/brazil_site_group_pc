"""Build local reading links and two Indonesian archive reference pages."""
import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GUIDES = json.loads((ROOT / 'guides.json').read_text(encoding='utf8'))
ARUNA = 'slotaruna.id'
PREFIX = '/etc/nginx/conf.d/uv-discovery-20261216'
TRACKER = '7e1a81f8-7deb-562e-ac2a-8515ddc84ee7'


def navigation(host):
    label = 'Leituras complementares' if host.endswith('.br') else 'Bacaan terkait'
    links = ''.join(f'<li style="margin:6px 0"><a style="color:#115650;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere" href="{escape(path)}">{escape(title)}</a></li>'
                    for path, title in GUIDES[host].items())
    return (f'<aside data-archive-reading aria-label="{label}" style="box-sizing:border-box;display:block;grid-column:1/-1;position:static;max-width:760px;width:94%;margin:28px auto;padding:16px 20px;text-align:left;color:#143d3a;background:#f3f8f6;border-left:3px solid #39766b;font:16px/1.55 system-ui,sans-serif">'
            f'<strong>{label}</strong><ul style="display:block;list-style:disc;padding-left:20px;margin:8px 0 0">{links}</ul></aside>')


def pattern(host):
    if host == 'faroldoslots.com.br':
        return '(?:guias|cassinos)/[^/]+/?'
    if host == 'universogiro.com.br':
        return '(?:articles/col-[a-z0-9-]+|jogadores|equipes|noticias|videos)/?'
    if host.endswith('.br'):
        return '(?:[a-z0-9-]+[.]html|jogos/[^/]+/?|bet/[^/]+/?|category/[^/]+/?)'
    paths = '(?:permainan|koleksi|promosi|panduan|aplikasi)/[^/]+/?'
    return '(?:' + paths + '|peta-situs)?' if host == ARUNA else paths


def build(output):
    output.mkdir(exist_ok=True)
    assert len(GUIDES) == 19
    lines = ['map "$host:$uri" $archive_reading_20261216 {', '    default "";']
    for host in GUIDES:
        assert re.fullmatch(r'[a-z0-9.-]+', host) and len(GUIDES[host]) == 2
        block = navigation(host)
        assert "'" not in block and '$' not in block
        domain = host.replace('.', '[.]')
        lines.append(f"    ~^{domain}:/{pattern(host)}$ '{block}';")
    lines += ['}', 'map "$host:$uri" $aruna_map_20261216 {', '    default "";']
    urls = ''.join(f'<url><loc>https://{ARUNA}{p}</loc></url>' for p in GUIDES[ARUNA])
    lines += [f"    {ARUNA}:/sitemap.xml '{urls}';", '}']
    (output / 'maps.inc').write_text('\n'.join(lines)+'\n', encoding='utf8')
    (output / 'links.inc').write_text("sub_filter '</main>' '$archive_reading_20261216</main>';\n")
    (output / 'xml.inc').write_text("sub_filter_types application/xml text/xml;\nsub_filter '</urlset>' '$aruna_map_20261216</urlset>';\n")
    locations = []
    for path, title in GUIDES[ARUNA].items():
        name = path[1:] + '.html'
        body = (ROOT / name).read_text(encoding='utf8')
        other = next(p for p in GUIDES[ARUNA] if p != path)
        desc = re.search(r'<p>(.*?)</p>', body)[1]
        html = f"""<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} · Slot Aruna</title><meta name="description" content="{escape(desc)}">
<link rel="canonical" href="https://{ARUNA}{path}"><meta name="robots" content="index,follow">
<script defer src="https://stats.brasilgiro.com/script.js" data-website-id="{TRACKER}" data-domains="{ARUNA}" data-do-not-track="true"></script>
<style>body{{margin:auto;max-width:720px;padding:24px clamp(18px,4vw,48px) 72px;color:#192e3a;font:18px/1.7 system-ui,sans-serif}}a{{color:#0b625b;text-underline-offset:4px}}nav,footer{{padding:14px 0;border-block:1px solid #d6e3df;font-size:16px}}h1,h2{{font-family:Georgia,serif;line-height:1.17}}h1{{font-size:clamp(34px,5vw,50px)}}h2{{margin:1.5em 0 .5em;font-size:28px}}dt{{font-weight:700;color:#114941}}dd{{margin:4px 0 22px}}li{{margin:10px 0}}aside:not(.cp-banner,.cp-float){{padding:16px;background:#eef5f1}}footer{{margin-top:40px}}</style></head>
<body><nav><a href="/">Slot Aruna</a>　/　Panduan arsip</nav><main><article><h1>{escape(title)}</h1>{body}</article></main>
<footer>Baca juga　<a href="{other}">{escape(GUIDES[ARUNA][other])}</a><br><a href="/tentang">Tentang arsip</a> · <a href="/privasi-situs">Privasi</a></footer></body></html>"""
        (output / name).write_text(html, encoding='utf8')
        locations.append(f'location = {path} {{ alias {PREFIX}/{name}; default_type text/html; charset utf-8; }}')
    (output / 'aruna.inc').write_text('\n'.join(locations)+'\n')


if __name__ == '__main__':
    import sys
    build(Path(sys.argv[1]))
