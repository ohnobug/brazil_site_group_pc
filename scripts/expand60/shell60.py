import json, os, re, sys, glob, html, zlib, tarfile
from datetime import datetime, timezone

MX_ROOT = '/opt/slots200/release-mxes-20261223/web'
BRID_ROOT = '/opt/slots200/release-6e46ab55/web'
BUNDLE_DIR = '/tmp/kwstatic'
MARK = 'exercise60'
TODAY = '2026-12-29'

DIRPAGE = {'es-MX': 'comparar.html', 'pt-BR': 'comparar.html', 'id-ID': 'bandingkan.html'}
ARTPFX = {'es-MX': 'comparar-', 'pt-BR': 'comparar-', 'id-ID': 'bandingkan-'}
CRUMB = {'es-MX': 'Inicio', 'pt-BR': 'Início', 'id-ID': 'Beranda'}
DIRLABEL = {'es-MX': 'Comparar fichas', 'pt-BR': 'Comparar fichas', 'id-ID': 'Bandingkan game'}
MOREH2 = {'es-MX': 'Sigue leyendo', 'pt-BR': 'Seguir lendo', 'id-ID': 'Baca juga'}
FAQH2 = {'es-MX': 'Preguntas frecuentes', 'pt-BR': 'Perguntas frequentes', 'id-ID': 'Pertanyaan yang sering diajukan'}  # unused, kept for parity

def unesc(s): return html.unescape(s).strip()
def hesc(s): return html.escape(s, quote=True)

def harvest(d, lang, prefix):
    info = {'prefix': prefix, 'dirpage': DIRPAGE[lang]}
    arts = sorted(glob.glob(os.path.join(d, ARTPFX[lang] + '*.html')))
    sample = arts[0] if arts else os.path.join(d, 'index.html')
    if not os.path.exists(sample):
        return None
    a = open(sample, encoding='utf-8', errors='replace').read()
    bm = re.search(r'<body([^>]*)>', a)
    info['body_attrs'] = bm.group(1) if bm else ''
    hm = re.search(r'(<a class="[a-z0-9-]+-skip".*?</header>)', a, re.S)
    info['header'] = hm.group(1) if hm else ''
    fm = re.search(r'(<footer.*?</footer>)', a, re.S)
    info['footer'] = fm.group(1) if fm else ''
    um = re.search(r'<script[^>]*data-website-id[^>]*></script>', a) or re.search(r'<script[^>]*stats[^>]*></script>', a)
    info['umami'] = um.group(0) if um else ''
    om = re.search(r'<html lang="([^"]+)"', a)
    info['lang_attr'] = om.group(1) if om else lang
    pm = re.search(r'"publisher":\s*\{[^}]*"name":\s*"([^"]+)"', a)
    info['org'] = unesc(pm.group(1)) if pm else ''
    info['variant'] = 'A' if re.search(r'<aside[\s>]', a) else 'B'
    tm = re.search(r'<div class="' + re.escape(prefix) + r'-trail"><a href="([^"]+)">([^<]+)</a>', a)
    info['trail_href'] = tm.group(1) if tm else 'index.html'
    info['trail_text'] = unesc(tm.group(2)) if tm else ''
    am = re.search(r'<aside[^>]*>\s*<h2>([^<]+)</h2>', a)
    if not am:
        am = re.search(r'<section class="' + re.escape(prefix) + r'-block"><div class="' + re.escape(prefix) + r'-section"><h2>([^<]+)</h2>', a)
    info['more_h2'] = unesc(am.group(1)) if am else MOREH2[lang]
    ip = os.path.join(d, 'index.html')
    if os.path.exists(ip):
        it = open(ip, encoding='utf-8', errors='replace').read()
        bm2 = re.search(r'</svg>([^<]+)</a>', it)
        info['brand'] = unesc(bm2.group(1)) if bm2 else prefix.title()
        info['index_has_main'] = '</main>' in it
    else:
        info['brand'] = prefix.title()
        info['index_has_main'] = False
    if not info['header'] or not info['footer']:
        return None
    return info

def ld(d):
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False, separators=(', ', ': ')) + '</script>'

def build_page(dom, lang, info, art, sibs):
    p = info['prefix']
    slug, title, summary, body = art['slug'], art['title'], art['summary'], art['body']
    brand = info['brand']
    url = 'https://' + dom + '/' + slug + '.html'
    meta_desc = summary[:152].rstrip()
    page_title = title + ' · ' + brand
    more_h2 = info.get('more_h2') or MOREH2[lang]
    trail = ('<div class="' + p + '-trail"><a href="index.html">' + hesc(CRUMB[lang]) +
             '</a> / ' + hesc(title[:70]) + '</div>')
    hero = ('<div class="' + p + '-hero"><h1>' + hesc(title) + '</h1>'
            '<p class="' + p + '-intro">' + hesc(summary) + '</p></div>')
    if info['variant'] == 'A':
        hero = '<div class="' + p + '-split ' + p + '-storyhead">' + hero + '</div>'
    sib_links = ' · '.join('<a href="' + s['slug'] + '.html">' + hesc(s['title'][:48]) + '</a>' for s in sibs[:3])
    meta_row = ('<p class="' + p + '-meta">' +
                (hesc(more_h2) + ': ' + sib_links + ' · ' if sib_links else '') +
                '<a href="' + info['dirpage'] + '">' + hesc(DIRLABEL[lang]) + '</a>'
                ' · <a href="index.html">' + hesc(CRUMB[lang]) + '</a></p>')
    if info['variant'] == 'A':
        main_inner = (trail + hero +
                      '<div class="' + p + '-reading"><article class="' + p + '-prose">' + body + '</article></div>' +
                      meta_row)
    else:
        main_inner = (trail +
                      '<article class="' + p + '-focus">' + hero +
                      '<div class="' + p + '-prose">' + body + '</div>' + meta_row + '</article>')
    schemas = [
        {'@context': 'https://schema.org', '@type': 'Article', 'name': page_title, 'url': url,
         'inLanguage': info['lang_attr'], 'description': meta_desc, 'headline': title,
         'publisher': {'@type': 'Organization', 'name': info['org'] or brand},
         'datePublished': TODAY, 'dateModified': TODAY},
        {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': CRUMB[lang], 'item': 'https://' + dom + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': title, 'item': url}]},
    ]
    head = ('<!doctype html><html lang="' + info['lang_attr'] + '"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>' + hesc(page_title) + '</title>\n'
            '<!-- MARK ' + MARK + ' ' + art['id'] + ' -->\n'
            '<meta name="robots" content="index,follow"><meta name="description" content="' + hesc(meta_desc) + '">'
            '<link rel="canonical" href="' + url + '">\n'
            '<meta property="og:title" content="' + hesc(page_title) + '">'
            '<meta property="og:description" content="' + hesc(meta_desc) + '">\n'
            '<link rel="stylesheet" href="' + p + '.css"><link rel="icon" href="mark.svg">'
            + ''.join(ld(s) for s in schemas) +
            '<script src="app.js" defer></script>' + info['umami'] +
            '</head>')
    page = (head + '<body' + info['body_attrs'] + '>' + info['header'] +
            '\n<main id="main" class="' + p + '-wrap">' + main_inner + '\n</main>\n' +
            info['footer'] + '</body></html>')
    return page

def validate(page, dom, slug):
    issues = []
    for sm in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', page, re.S):
        try: json.loads(sm.group(1))
        except Exception as e: issues.append('ldjson: %s' % e)
    if page.count('<a ') != page.count('</a>'): issues.append('anchor balance')
    if page.count('<div') != page.count('</div>'): issues.append('div balance')
    if '<h1>' not in page: issues.append('no h1')
    if 'Article' not in page: issues.append('no Article schema')
    if re.search(r'\.(?:html|webp|css|svg|js) (?:alt|width|height|loading|class|defer|src|href|id)=', page):
        issues.append('attr quote')
    if MARK not in page: issues.append('no MARK')
    return issues

