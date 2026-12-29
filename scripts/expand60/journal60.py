import json, re, os, sys, html, shutil

SITE_DIR = '/opt/brazil-site-group/releases/telamundo-journal-35590804772f/site'
BUNDLE = '/tmp/kwstatic-telamundo.json'
MARK = 'journal60'
BAK = '.bak-kw26-20261226'
SAMPLE = 'newgrf-o-que-sao.html'
DOM = 'telamundo.com.br'
META_CAT = 'Estratégia'
META_GAME = 'TelaMundo'

def esc(s): return html.escape(s, quote=False)
def attr(s): return html.escape(s, quote=True)

def build_story(sample, art, sib):
    t = sample
    t = t.replace('newgrf-o-que-sao', art['slug'])          # canonical + data-save
    subs = 0
    t, n = re.subn(r'<title>.*?</title>', '<title>%s — TelaMundo</title>' % esc(art['title']), t, count=1, flags=re.S); subs += n
    t, n = re.subn(r'(<meta name="description" content=")[^"]*(")', r'\g<1>%s\g<2>' % attr(art['summary'][:155]), t, count=1); subs += n
    t, n = re.subn(r'(<meta property="og:title" content=")[^"]*(")', r'\g<1>%s\g<2>' % attr(art['title']), t, count=1); subs += n
    t, n = re.subn(r'(<meta property="og:description" content=")[^"]*(")', r'\g<1>%s\g<2>' % attr(art['summary'][:200]), t, count=1); subs += n
    t, n = re.subn(r'<div class="meta">[^<]*<i></i>[^<]*</div>', '<div class="meta">%s<i></i>%s</div>' % (META_CAT, META_GAME), t, count=1); subs += n
    t, n = re.subn(r'<h1>.*?</h1>', '<h1>%s</h1>' % esc(art['title']), t, count=1, flags=re.S); subs += n
    t, n = re.subn(r'<p class="deck">.*?</p>', '<p class="deck">%s</p>' % esc(art['summary']), t, count=1, flags=re.S); subs += n
    t, n = re.subn(r'(<figure><img src="/neve\.webp" alt=")[^"]*(")', r'\g<1>%s\g<2>' % attr('Ilustração do guia: ' + art['title']), t, count=1); subs += n
    t, n = re.subn(r'<figcaption>[^<]*</figcaption>', '<figcaption>TelaMundo · Guias</figcaption>', t, count=1); subs += n
    nxt = '<a class="next" href="/%s.html">%s</a>' % (sib['slug'], esc(sib['title'])) if sib else ''
    t, n = re.subn(r'<div class="prose">.*?</div>', '<div class="prose">%s%s</div>' % (art['body'], nxt), t, count=1, flags=re.S); subs += n
    t = t.replace('<body>', '<body>\n<!-- MARK %s %s -->' % (MARK, art['id']), 1)
    if subs < 9:
        return None, 'subs=%d' % subs
    if t.count('<h1>') != 1 or t.count('class="deck"') != 1:
        return None, 'structure'
    if t.count(art['slug']) < 2:
        return None, 'slug-missing'
    return t, None

def build_card(sample_card, art):
    c = sample_card
    for pat, rep in (
        (r'data-game="[^"]*"', 'data-game="%s"' % META_GAME),
        (r'data-cat="[^"]*"', 'data-cat="%s"' % META_CAT),
        (r'data-key="[^"]*"', 'data-key="%s"' % art['slug']),
        (r'href="/[^"]*\.html"', 'href="/%s.html"' % art['slug']),
        (r'<img src="/[^"]*" alt="[^"]*"', '<img src="/neve.webp" alt="%s"' % attr(art['title'])),
        (r'<div class="meta">[^<]*<i></i>[^<]*</div>', '<div class="meta">%s <i></i> %s</div>' % (META_CAT, META_GAME)),
        (r'<h3>.*?</h3>', '<h3>%s</h3>' % esc(art['title'])),
        (r'<h1>.*?</h1>', '<h1>%s</h1>' % esc(art['title'])),
    ):
        c = re.sub(pat, rep, c, count=1, flags=re.S)
    return c

