"""Offline Ali213 layout/media importer. The running site has no reference SDKs."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urljoin, urlparse
import hashlib
import json
import re
import time
import requests
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT.parent / 'reports/ali213-reference'
OUT = ROOT / 'public/mapa'
VIEWS = ROOT / 'views/mapa'
for directory in [OUT / 'assets', VIEWS]: directory.mkdir(parents=True, exist_ok=True)
ORIGIN = 'https://www.ali213.net/'
HEADERS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'Referer': ORIGIN}
soup = BeautifulSoup((SNAPSHOT / 'reference.html').read_text(encoding='utf-8'), 'html.parser')
translations = json.loads((ROOT / 'scripts/mapa/translations.json').read_text(encoding='utf-8'))
translations.update(json.loads((ROOT / 'scripts/mapa/editorial-overrides.json').read_text(encoding='utf-8')))
for key, value in translations.items():
    for old, new in {'Chamada do dever':'Call of Duty','Lâmina Fantasma Zero':'Phantom Blade Zero','Amanhecer da Guerra':'Dawn of War','Forza Horizonte':'Forza Horizon','Colina Silenciosa':'Silent Hill','Inferno Verde':'Green Hell','Morto à luz do dia':'Dead by Daylight','Palmundo':'Palworld','Contra-ataques':'Counter-Strike','Metrô 2039':'Metro 2039','Fábulas 4':'Fable 4','Trindade 6':'Trine 6','Sangue do Crepúsculo':'The Duskbloods','Guerra Total: Três Reinos':'Total War: Three Kingdoms','Mito Negro':'Black Myth','Corpo Mortal':'Mortal Shell'}.items(): value=value.replace(old,new)
    translations[key]=value
root = soup.select_one('.index-container')
assets, entries, categories = {}, {}, {}

def register(value, base=ORIGIN):
    if not value or value.startswith('data:'): return value
    url = urljoin(base, value)
    # Source avatar service times out; keep its circle geometry with a local fallback.
    if urlparse(url).hostname == 'uc.ali213.net': return '/mapa/avatar.svg'
    ext = Path(urlparse(url).path).suffix.lower()
    if ext not in ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.woff', '.woff2']: ext = '.img'
    local = '/mapa/assets/' + hashlib.sha256(url.encode()).hexdigest()[:20] + ext
    assets[url] = local
    return local

def local_css(css, base):
    return re.sub(r'url\([\s\'"]*([^\)\'"\s]+)[\s\'"]*\)', lambda m: 'url(' + register(m[1], base) + ')', css)

css = local_css((SNAPSHOT / 'reference.css').read_text(encoding='utf-8'), urljoin(ORIGIN, 'css/index_gray.css'))
(OUT / 'reference.css').write_text(css, encoding='utf-8')

# Public reference copy is cached offline in Brazilian Portuguese.
for node in soup.find_all(string=True):
    if node.parent.name in ['script','style'] or isinstance(node, Comment): continue
    original = ' '.join(str(node).split())
    if original in translations: node.replace_with(translations[original])
for node in soup.select('*'):
    for attr in ['alt','title','aria-label','placeholder']:
        original = ' '.join(node.get(attr,'').split())
        if original in translations: node[attr] = translations[original]
# Replace missing remote advertising regions with real editorial recommendations.
for script in list(root.select('script')):
    match = re.search(r'getsite\((\d+)', script.text)
    if match and match[1] in ['528','529','530','531','532','533','534','527']:
        slot = soup.new_tag('div', attrs={'class':'mapa-editorial-slot', 'data-slot':match[1]})
        script.replace_with(slot)
# Remove source executable code and source account/QR interfaces before indexing.
for node in soup.select('script,iframe,object,embed,link, .ali213app,.ali-header-weixin-body, #ali213SSO'):
    node.decompose()
for node in soup.find_all(string=lambda v: isinstance(v, Comment)): node.extract()
for node in soup.select('style'):
    node.string = local_css(node.text, ORIGIN)
for node in soup.select('*'):
    for name in list(node.attrs):
        if name.startswith('on') or re.search(r'[\u4e00-\u9fff]', name): del node[name]
    if node.get('style'): node['style'] = local_css(node['style'], ORIGIN)

def kind_of(url):
    host, path = urlparse(url).hostname or '', urlparse(url).path
    if host.startswith('v.'): return 'videos'
    if host.startswith('gl.'): return 'guias'
    if host.startswith('patch.'): return 'mods'
    if host.startswith(('down.', '0day.')) or path.startswith(('/zt/', '/zhuanti/')): return 'jogos'
    if host.startswith('in.'): return 'hardware'
    if host.startswith('m.'): return 'mobile'
    if '/pingce' in path: return 'reviews'
    return 'noticias'

labels = {'noticias': 'Notícias', 'jogos': 'Jogos', 'guias': 'Guias', 'videos': 'Vídeos', 'mods': 'Mods e patches', 'hardware': 'Hardware', 'mobile': 'Jogos mobile', 'reviews': 'Análises'}
for key, label in labels.items(): categories[key] = {'slug': key, 'title': label, 'path': '/category/' + key}

for image in root.select('img'):
    src = image.get('data-original') or image.get('data-tb-original') or image.get('src')
    image['src'] = register(src)
    image['loading'] = 'lazy'
    image['decoding'] = 'async'
    if not image.get('alt'): image['alt'] = ''
    for name in list(image.attrs):
        if name.startswith('data-') or name == 'srcset': del image[name]

for anchor in root.select('a'):
    href = anchor.get('href')
    if not href: continue
    url = urljoin(ORIGIN, href)
    parsed = urlparse(url)
    title = anchor.get('title') or anchor.get_text(' ', strip=True) or (anchor.img.get('alt') if anchor.img else '') or 'Notícias de games'
    title = ' '.join(title.split())
    if len(title)>160 and anchor.img and anchor.img.get('alt'): title=anchor.img['alt']
    category = kind_of(url)
    if href.startswith(('javascript:', '#')):
        anchor['href'] = '/category/' + category
    elif parsed.hostname in ['www.ali213.net', 'ali213.net'] and parsed.path in ['', '/']:
        anchor['href'] = '/'
    elif parsed.path.startswith('/app') or parsed.hostname in ['weibo.com', 'game.ali213.net', 'shop.ali213.net']:
        anchor['href'] = '/sobre'
    elif parsed.hostname and (parsed.hostname.startswith(('click.', 'yeyou.', 'web.'))):
        anchor['href'] = '/category/jogos'
    elif parsed.path in ['', '/', '/news/', '/zt/', '/pc/', '/new/', '/game/'] or (not re.search(r'\.html|/zt/[^/]+|/zhuanti/[^/]+', parsed.path) and len(title) < 8):
        anchor['href'] = '/category/' + category
    elif parsed.scheme in ['http', 'https']:
        key = hashlib.sha256(url.encode()).hexdigest()[:16]
        path = '/conteudo/' + key
        image = anchor.find('img')
        item = entries.setdefault(path, {'path': path, 'title': title, 'category': category, 'image': '', 'source': url, 'capturedAt': '2026-11-30'})
        if len(title)<160 and (len(title)>len(item['title']) or len(item['title'])>160): item['title'] = title
        if image: item['image'] = image['src']
        anchor['href'] = path
    else: anchor['href'] = '/sobre'
    for name in ['target', 'rel', 'data-href']: anchor.attrs.pop(name, None)
    if not anchor.get_text(strip=True) and not anchor.get('aria-label'): anchor['aria-label'] = title

# Use the requested domain's identity; preserve source layout and all editorial calls.
logo = root.select_one('.to-index')
logo['title'] = 'Mapa dos Slots'
logo['aria-label'] = 'Mapa dos Slots — início'
logo['href'] = '/'
for node in root.select('.header-left .left-icon1 span'): node.string = 'Página inicial'
for node in root.select('.header-left .left-icon2 span'): node.string = 'Sobre o portal'
for node in root.select('.right-icon4 span'): node.string = 'Conheça o Mapa'
form = root.select_one('#cse-search-box')
form['action'] = '/buscar'
form.attrs.pop('target', None)
form['role'] = 'search'
input_el = form.select_one('#soinput')
input_el['name'] = 'q'
input_el['value'] = ''
input_el['placeholder'] = 'Black Myth: Wukong'
input_el['aria-label'] = 'Buscar jogos e notícias'
input_el['maxlength'] = '120'
form.select_one('#msobutton')['value'] = 'Buscar'
for node in form.select('input[type=hidden]'): node.decompose()
submit = form.select_one('#sobutton')
submit['type'] = 'submit'
submit['aria-label'] = 'Buscar'

# Add keyboard equivalents to the original click/hover controls.
controls = '.toggle-li:not(.link-li), .s1-toggle span, .s1-left, .s1-right, .s1-bottom-left, .s1-bottom-right, .s1-bottom-li, .s1-4-left, .s1-4-right, .s1-4-toggle span, .go-top'
for index, node in enumerate(root.select(controls)):
    node['role'] = 'button'
    node['tabindex'] = '0'
    node['aria-label'] = node.get_text(strip=True) or ('Anterior' if any('left' in c for c in node.get('class', [])) else 'Próximo' if any('right' in c for c in node.get('class', [])) else 'Voltar ao topo' if 'go-top' in node.get('class', []) else 'Selecionar conteúdo ' + str(index+1))
for node in root.select('.index-header > div, .left-icon5'):
    node['tabindex'] = '0'
first = root.select_one('.s1-l-con img')
first['loading'] = 'eager'
first['fetchpriority'] = 'high'

featured = [e for e in entries.values() if e['image'] and e['category'] in ['noticias','jogos','hardware']]
slot_titles = ['Descubra seu próximo jogo','Mais histórias para explorar','Jogos que merecem sua atenção','Continue descobrindo','Para quem vive os games','Encontre uma nova aventura','Em destaque no Mapa','Sua próxima leitura']
for i, slot in enumerate(root.select('.mapa-editorial-slot')):
    side = slot['data-slot']=='534'
    slot['class'].append('mapa-slot-side' if side else 'mapa-slot-wide')
    section=soup.new_tag('section')
    h=soup.new_tag('h2');h.string=slot_titles[i%len(slot_titles)];section.append(h)
    cards=soup.new_tag('div',attrs={'class':'mapa-slot-cards'})
    for entry in featured[i*3:i*3+(5 if side else 3)]:
        a=soup.new_tag('a',href=entry['path'])
        a.append(soup.new_tag('img',src=entry['image'],alt='',loading='lazy',decoding='async'))
        span=soup.new_tag('span');span.string=entry['title'];a.append(span);cards.append(a)
    section.append(cards);slot.append(section)

# The source's live server list is empty. Offer useful indexed game pages instead.
for empty in root.select('.gifts-ul'):
    if empty.get_text(strip=True): continue
    for entry in [e for e in entries.values() if e['category']=='jogos' and e['image']][:11]:
        li=soup.new_tag('li');a=soup.new_tag('a',href=entry['path']);a.string=entry['title'];li.append(a);empty.append(li)
for empty in root.select('.h3-a'):
    if not empty.get_text(strip=True): empty.decompose()
for empty in root.select('.deadline'): empty.string='Seleção editorial'
for banner in root.select('.s3-to-buy1'):
    banner.clear()
    banner.append(BeautifulSoup('<a class="mapa-game-cta" href="/category/jogos"><span>Encontre seu próximo jogo</span><strong>Explorar catálogo →</strong></a>', 'html.parser'))
promo=root.select_one('.s4-con-r-img > a:first-child')
if promo:
    promo.clear();promo['href']='/category/mobile';promo['title']='Descubra os destaques mobile'
    promo.append(BeautifulSoup('<div class="mapa-mobile-promo"><strong>Seu próximo favorito</strong><small>Descubra os destaques mobile</small><b>Explorar jogos →</b></div>', 'html.parser'))
for heading in root.select('.s6-r .gifts-head'): heading.decompose()
for caption in root.select('.ranking-r p'): caption['title']=caption.get_text(strip=True)

# Compact, idiomatic labels fit the source's narrow mobile-app directory header.
mobile_tabs = root.select('.s4-con-l > .toggle-style2-ul > .toggle-li')
for tab, label in zip(mobile_tabs, ['Da semana','Novos']):
    tab.string=label;tab['aria-label']=label
for link in root.select('.s4-con-l > .toggle-style2-ul > a'):
    if link.get_text(strip=True)=='Aplicativos':link.string='Apps'

# Replace regional ad-server labels in the compact directory with useful local links.
directory_rows=root.select('.channel-con > .toggle-con-li:first-child > ul > li')
for row in directory_rows:
    for a in row.select('a'):
        if a.get('href','').startswith('/category/'):
            choices=['Ação','Aventura','RPG','Estratégia','Mundo aberto','Cooperativo','Simulação','Clássicos','Online','Novidades']
            a.string=choices[list(row.select('a')).index(a)%len(choices)]
            a['title']='Explorar jogos de '+a.string.lower()
for el in root.select('.channel-con p'):
    text=el.get_text(strip=True)
    if text=='Jogos mobile':el.string='Mobile'
    if text=='No navegador':el.string='Online'

# Fill the remaining short esports column using actual indexed articles.
extra=root.select_one('.s5-l')
if extra:
    box=soup.new_tag('div',attrs={'class':'mapa-extra-links'})
    h=soup.new_tag('h3');h.string='Continue no Mapa';box.append(h)
    for entry in [e for e in entries.values() if e['category']=='noticias' and len(e['title'])<130][5:8]:
        a=soup.new_tag('a',href=entry['path']);a.string=entry['title'];box.append(a)
    extra.append(box)

header = BeautifulSoup('<div></div>', 'html.parser')
for node in list(root.find_all(recursive=False)):
    if 'section' in node.get('class', []): break
    header.div.append(node.extract())
header.div.unwrap()
for node in root.select('.go-top'): node['aria-label'] = 'Voltar ao topo'
for node in root.select('.header'): node.decompose()

for name, fragment in [('header', header), ('home', root)]:
    output = ''.join(str(n) for n in fragment.contents) if name == 'header' else ''.join(str(n) for n in root.contents)
    (VIEWS / (name + '.ejs')).write_text(output.replace('<%', '&lt;%'), encoding='utf-8')

def download(row):
    url, local = row
    path = ROOT / 'public' / local.lstrip('/')
    if path.exists() and path.stat().st_size > 0: return
    for attempt in range(3):
        try:
            response = requests.get(url, headers=HEADERS, timeout=40)
            response.raise_for_status()
            if response.headers.get('Content-Type', '').startswith('text/html'): raise ValueError('Asset returned HTML: ' + url)
            path.write_bytes(response.content)
            return
        except Exception:
            if attempt == 2: raise
            time.sleep(attempt+1)

failures = []
with ThreadPoolExecutor(max_workers=10) as pool:
    jobs = {pool.submit(download, row): row[0] for row in assets.items()}
    for future in as_completed(jobs):
        try: future.result()
        except Exception as error: failures.append({'url': jobs[future], 'error': str(error)})
if failures:
    (SNAPSHOT / 'asset-failures.json').write_text(json.dumps(failures, ensure_ascii=False, indent=2), encoding='utf-8')
    raise RuntimeError(f'{len(failures)} assets failed; see asset-failures.json')

data = {'reference': ORIGIN, 'capturedAt': '2026-11-30', 'articles': list(entries.values()), 'categories': list(categories.values())}
(ROOT / 'src/generated/mapa-home.json').write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
(OUT / 'sources.json').write_text(json.dumps({'reference': ORIGIN, 'capturedAt': '2026-11-30', 'assets': assets}, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'assets': len(assets), 'entries': len(entries), 'categories': len(categories)}))
