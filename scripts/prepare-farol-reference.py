"""Offline, explicit source import. Runtime never requests the reference website.

Usage: python scripts/prepare-farol-reference.py <reference.html> <output-directory>
Requires BeautifulSoup; curl handles the site's HTTP negotiation on Windows.
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.parse import urljoin, urlparse
import json
import re
import subprocess
import sys
from bs4 import BeautifulSoup

SOURCE = 'https://zamsino.com/br/brazil/'
source = Path(sys.argv[1]).resolve()
target = Path(sys.argv[2]).resolve()
target.mkdir(parents=True, exist_ok=True)
(target / 'assets').mkdir(exist_ok=True)
soup = BeautifulSoup(source.read_text(encoding='utf-8'), 'html.parser')
records = []

def download(url, path):
    if path.exists() and path.stat().st_size:
        return
    subprocess.run(['curl.exe' if sys.platform == 'win32' else 'curl', '-fLsS', '--retry', '2', '--max-time', '45', url, '-o', str(path)], check=True, capture_output=True)

# Preserve the actual cascade, including styles interleaved between linked files.
css = []
for tag in soup.head.find_all(['link', 'style']):
    if tag.name == 'style':
        css.append(tag.get_text())
    elif 'stylesheet' in tag.get('rel', []):
        url = urljoin(SOURCE, tag['href'])
        cache = source.parent / ('css-' + sha256(url.encode()).hexdigest()[:12] + '.css')
        download(url, cache)
        css.append(cache.read_text(encoding='utf-8'))
        records.append({'kind': 'stylesheet', 'source': url})
(target / 'reference.css').write_text('\n'.join(css), encoding='utf-8')

# One local resource per picture, using the webp version the reference displays.
root = soup.body
for picture in root.select('picture'):
    image = picture.select_one('img')
    webp = picture.select_one('source[type="image/webp"]')
    if image and webp:
        image['src'] = webp.get('srcset', '').split(',')[0].split()[0]
    for item in picture.select('source'):
        item.decompose()
for image in root.select('img'):
    image.attrs.pop('srcset', None)
    image.attrs.pop('sizes', None)

urls = list(dict.fromkeys(urljoin(SOURCE, image['src']) for image in root.select('img[src]') if not image['src'].startswith('data:')))
def asset(url):
    ext = Path(urlparse(url).path).suffix.lower()
    name = sha256(url.encode()).hexdigest()[:16] + (ext if ext in ['.png','.jpg','.jpeg','.webp','.svg','.gif'] else '.img')
    download(url, target / 'assets' / name)
    return url, '/farol/assets/' + name
assets = dict(ThreadPoolExecutor(max_workers=8).map(asset, urls))
for image in root.select('img[src]'):
    url = urljoin(SOURCE, image['src'])
    if url in assets:
        image['src'] = assets[url]
for url, local in assets.items():
    records.append({'kind':'image','source':url,'local':local})

# Factual offer attributes are data, separate from the reference's editorial prose.
offers = []
for index, row in enumerate(root.select('.zms-sctablerow2')):
    button = row.select_one('[data-urid]')
    slug = (button.get('data-urid','') if button else '').split('/')[-1] or f'casino-{index+1}'
    image = row.select_one('img')
    review = row.select_one('.zms-bonus-col a')
    name = review.get_text(' ',strip=True) if review else (image.get('alt','') if image else '')
    name = re.sub(r'\s+logo$', '', name, flags=re.I).strip() or slug.replace('-',' ').title() + ' Casino'
    bonus = row.select_one('.zmsbonus_text')
    facts = [x.get_text(' ',strip=True).lstrip('✓ ').strip() for x in row.select('.zms-rate-col li')]
    label = row.select_one('.zms-ribbon span, .zms-ribbon-new span')
    offers.append({'slug':slug,'name':name,'image':image['src'] if image else '', 'bonus':bonus.get_text(' ',strip=True) if bonus else '', 'facts':facts,'badge':label.get_text(strip=True) if label else '', 'hasTerms':row.select_one('.zms-desc') is not None})
    row['id'] = 'casino-' + slug
    for anchor in row.select('a'):
        anchor['href'] = '/cassinos/' + slug
    if button:
        button.name = 'a'
        button['href'] = '/cassinos/' + slug
        button['aria-label'] = 'Ver oferta de ' + name
        button.attrs.pop('data-urid',None)
    desc = row.select_one('.zms-desc')
    if desc:
        desc.clear()
        p = soup.new_tag('p')
        p.string = f'18+. Oferta de {name}: {offers[-1]["bonus"]}. ' + ' • '.join(facts) + '. Condições, elegibilidade, jogos participantes, prazo de validade e requisitos de apostas são definidos pelo operador. Confirme os termos na origem antes de tomar uma decisão. Esta comparação é informativa; o Farol dos Slots não recebe depósitos nem realiza apostas.'
        desc.append(p)

# Strip third-party execution, tracking attributes and reference links.
for script in root.select('script'):
    script.decompose()
for el in root.find_all(True):
    for attr in list(el.attrs):
        if attr.startswith('on') or attr.startswith('data-urid'):
            del el.attrs[attr]
for el in root.select('#slotsl-fullscreen-placeholder, #sl-single-game-popup'):
    el.decompose()

(target / 'offers.json').write_text(json.dumps(offers, ensure_ascii=False, indent=2),encoding='utf-8')
(source.parent / 'localized-body.html').write_text(str(root),encoding='utf-8')
(target / 'sources.json').write_text(json.dumps({'reference':SOURCE,'retrieved':'2026-11-30','assets':records},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'offers':len(offers),'images':len(assets),'cssBytes':(target/'reference.css').stat().st_size}))
