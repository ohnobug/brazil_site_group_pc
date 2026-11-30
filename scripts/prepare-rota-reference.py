"""Offline importer for the Rota homepage. Production never contacts the reference host."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlparse
import hashlib
import json
import re
import sys
import requests
from bs4 import BeautifulSoup, Comment
from rota_home_cleanup import complete_home, strip_empty_ad_slots

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'reports/infomoney-reference/home.html'
ORIGIN = 'https://www.infomoney.com.br'
OUT = ROOT / 'public/rota'
VIEWS = ROOT / 'views/rota'
for p in [OUT / 'assets', VIEWS]: p.mkdir(parents=True, exist_ok=True)
soup = BeautifulSoup(SNAPSHOT.read_text(encoding='utf-8'), 'html.parser')
parts = {name: BeautifulSoup(str(soup.find(name)), 'html.parser') for name in ['header', 'main', 'footer']}

# Keep the reference geometry, fonts and responsive utility rules, without its SDKs.
css = '\n'.join(x.text for x in soup.select('style'))
css = re.sub(r'@font-face\s*\{[^}]*\}', '', css)
fonts = ['inter-latin.woff2', 'inter-latin-ext.woff2'] + ['SourceSerif4-' + w + '.woff2' for w in ['ExtraLight','Light','Regular','Medium','SemiBold','Bold','ExtraBold','Black']]
assets = {}
def register(url):
    url = urljoin(ORIGIN, url)
    if url.startswith('data:'): return url
    ext = Path(urlparse(url).path).suffix.lower()
    if ext not in ['.woff2','.png','.jpg','.jpeg','.webp','.svg','.gif','.avif']: ext = '.img'
    local = '/rota/assets/' + hashlib.sha256(url.encode()).hexdigest()[:18] + ext
    assets[url] = local
    return local
for font in fonts:
    local = register('/wp-content/themes/infomoney/v2/assets/fonts/' + font)
    family = 'Inter' if font.startswith('inter') else 'Source Serif 4'
    weight = '100 900' if family == 'Inter' else str(200 + (fonts.index(font)-2)*100)
    ranges = 'unicode-range:U+0100-02AF,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF;' if font == 'inter-latin-ext.woff2' else ''
    css += f'\n@font-face{{font-family:"{family}";font-style:normal;font-weight:{weight};font-display:swap;src:url({local}) format("woff2");{ranges}}}'
footer_css = requests.get(ORIGIN+'/wp-content/themes/infomoney/v2/css/footer/footer.css', timeout=40)
footer_css.raise_for_status()
css += '\n' + footer_css.text
(OUT/'reference.css').write_text(css, encoding='utf-8')

main = parts['main']
articles = {}
categories = {}
pages = {}
def clean_text(x): return ' '.join(x.get_text(' ', strip=True).split())
def original_path(url): return urlparse(urljoin(ORIGIN, url)).path.rstrip('/') or '/'

# Index all editorial calls before rewriting links; title anchors win over image labels.
for a in main.select('a[href]'):
    u = urlparse(urljoin(ORIGIN, a['href']))
    path = original_path(a['href'])
    text = clean_text(a)
    segments = path.strip('/').split('/')
    if u.hostname in ['www.infomoney.com.br','infomoney.com.br'] and len(segments) >= 2 and len(text) > 35:
        if segments[0] in ['conteudos','planilhas','ferramentas']: continue
        title = text
        container = a.find_parent(attrs={'data-ds-component': re.compile('card')})
        image = container.find('img') if container else None
        item = articles.setdefault(path, {'path':path,'title':title,'category':segments[0], 'source':ORIGIN+path+'/', 'image':'', 'capturedAt':'2026-11-30'})
        if a.find_parent(['h2','h3']) or len(item['title']) < 10: item['title'] = title
        if image: item['image'] = register(image.get('src') or image.get('data-src'))

for part in parts.values():
    for el in part.select('script,style,iframe,link, [data-ds-component="web-stories-overlay"]'):
        el.decompose()
    for el in part.find_all(string=lambda s:isinstance(s,Comment)): el.extract()
    for image in part.select('img'):
        src = image.get('src') or image.get('data-src')
        if src: image['src'] = register(src)
        for name in list(image.attrs):
            if name.startswith('data-') or name in ['srcset','sizes']: del image[name]
        image['loading'] = 'lazy'
        image['decoding'] = 'async'
        image['class'] = [c for c in image.get('class',[]) if c not in ['lazyload','lazyloaded']]
    for el in part.select('*'):
        for name in list(el.attrs):
            if name.startswith('on') or name in ['data-config','data-ads-unit','data-ads-refresh']: del el[name]
    for a in part.select('a[href]'):
        href = a['href']
        path = original_path(href)
        text = clean_text(a) or a.get('aria-label') or 'Saiba mais'
        parsed = urlparse(urljoin(ORIGIN, href))
        if path in articles: dest = path
        elif href.startswith('#'):
            dest = '/sobre' if href == '#' else href
        elif parsed.hostname in ['www.infomoney.com.br','infomoney.com.br']:
            if path == '/': dest = '/'
            elif any(x in path for x in ['authentication','quem-somos','fale-conosco']): dest='/sobre'
            elif any(x in path for x in ['privacidade','cookies']): dest='/privacidade'
            else:
                dest = path
                categories.setdefault(dest, {'path':dest, 'title':text, 'slug':path.strip('/').split('/')[0]})
        else:
            dest = '/conteudos/' + (path.strip('/').split('/')[-1] or parsed.hostname or 'guias')
            if parsed.hostname and ('youtube' in parsed.hostname or parsed.hostname=='youtu.be'):
                dest=href
                a['target']='_blank'
                a['rel']='noopener noreferrer'
            else: pages.setdefault(dest, {'path':dest,'title':text,'source':href})
        a['href'] = dest
        a.attrs.pop('onclick',None)
        if a.get('aria-label') == 'Fazer login': a['aria-label']='Sobre o portal'
        if text == 'Fazer login':
            span = a.find('span',class_='font-semibold')
            if span: span.string='Sobre o portal'
            elif not a.find('svg'): a.string='Sobre o portal'

# Replace marks and ownership text without changing the header's height/alignment.
header = parts['header']
logo = header.select_one('a[aria-label="Home"]')
if logo:
    logo['aria-label']='Rota dos Jogos — início'
    logo.clear()
    mark=BeautifulSoup('<span class="rota-wordmark">Rota<span>dos</span>Jogos</span>', 'html.parser')
    logo.append(mark)
drawer = header.select_one('[data-ds-element="menu-drawer"]')
if drawer:
    drawer['id']='rota-menu';drawer['aria-label']='Menu e busca';drawer['hidden']=''
    for x in drawer.select('[data-ds-element="menu-screens"] ~ *'): x.decompose()
    # Flatten submenu links: all categories remain reachable with no JS dependence.
    for x in drawer.select('[data-ds-element="menu-screens"]'):
        x['class']=['rota-menu-links']
    for x in drawer.select('[data-ds-element="submenu"]'): x['class']=['rota-submenu']
    for x in drawer.select('[data-ds-element="menu-sub-level"]'): x.decompose()
    form=BeautifulSoup('<form class="rota-search" action="/buscar" method="get"><label for="rota-menu-search">Buscar no portal</label><div><input id="rota-menu-search" name="q" type="search" maxlength="120" placeholder="Notícias, temas e mercados"><button type="submit">Buscar</button></div></form>', 'html.parser')
    drawer.insert(0,form)
for x in header.select('[data-ds-component="search-layout"]'): x.decompose()
for x in header.select('[data-ds-element="menu-toggle"]'):
    x['aria-controls']='rota-menu';x['aria-expanded']='false'

footer=parts['footer']
last = footer.select_one('footer > div > div:last-child')
if last:
    last.clear()
    last.append(BeautifulSoup('<p>© 2026 Rota dos Jogos. Informação, economia e mercados.</p><p>Portal independente. As chamadas editoriais de referência identificam a publicação de origem em suas páginas. O conteúdo é informativo e não constitui recomendação de investimento.</p><p><a href="/sobre">Sobre o portal</a> · <a href="/privacidade">Privacidade</a></p>', 'html.parser'))
for part in parts.values():
    for textnode in part.find_all(string=True):
        if 'InfoMoney' in textnode or 'infomoney' in textnode:
            textnode.replace_with(str(textnode).replace('InfoMoney','Rota dos Jogos').replace('infomoney','Rota dos Jogos'))
    for el in part.select('[aria-label]'):
        el['aria-label']=el['aria-label'].replace('InfoMoney','Rota dos Jogos')
    for el in part.select('a[href="/meu-infomoney/autores-seguidos"]'):
        el['href']='/ultimas-noticias'
        el['aria-label']='Meu portal'
        if not el.find('svg'): el.string='Meu portal'

for i, b in enumerate(main.select('.splide__arrow')): b['aria-label']='Stories anteriores' if i==0 else 'Próximos stories'
for item in main.select('[data-ds-component="web-stories-card"]'):
    link=item.find('a')
    if link: item['tabindex']='-1'
main.main['id']='main'
# Eager first image; all other assets remain native lazy images.
first_image=main.find('img')
if first_image: first_image['loading']='eager';first_image['fetchpriority']='high'
complete_home(main, list(articles.values()))
strip_empty_ad_slots(header)

def fetch_asset(row):
    url, local = row
    target=ROOT/'public'/local.lstrip('/')
    if not target.exists():
        response=requests.get(url,timeout=60);response.raise_for_status();target.write_bytes(response.content)
    return local
with ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(fetch_asset,assets.items()))

for name,part in parts.items():
    output = str(part)
    # Never allow imported syntax to become executable EJS.
    output = output.replace('<%','&lt;%')
    (VIEWS/('home.ejs' if name=='main' else name+'.ejs')).write_text(output,encoding='utf-8')
data={'reference':ORIGIN+'/', 'capturedAt':'2026-11-30', 'articles':list(articles.values()), 'categories':list(categories.values()), 'pages':list(pages.values())}
(ROOT/'src/generated/rota-home.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'sources.json').write_text(json.dumps({'reference':ORIGIN+'/', 'capturedAt':'2026-11-30','assets':assets},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'assets':len(assets),'articles':len(articles),'categories':len(categories),'pages':len(pages),'templates':[str(x) for x in VIEWS.glob('*.ejs')]}))
