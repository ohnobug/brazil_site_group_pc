"""Choose local artwork for text-only articles without mutating publication data."""
import hashlib
import html
import re
import unicodedata
from collections import deque
from pathlib import Path

PREFIX = '/_reading-art/20261217/'
ASSETS = {p.stem:p for p in Path(__file__).with_name('assets').iterdir()
          if p.suffix in {'.webp','.png','.jpg','.jpeg'}}
FILES = {PREFIX+p.name:p for p in ASSETS.values()}
GAMES = sorted(((key[5:].replace('-', ' '),key) for key in ASSETS if key.startswith('game-')),
               key=lambda pair:-len(pair[0]))
CATEGORIES = [
    (r'login|account|security|akses|akun|senha|password|privac|data pengguna|proteção|seguran|নিরাপত্তা|অ্যাকাউন্ট', ['account','protection','mobile']),
    (r'mobile|android|ios\b|app\b|aplic|celular|ponsel|download|instal|মোবাইল|ডাউনলোড', ['mobile','account','monitor']),
    (r'pix|payment|withdraw|deposit|penarikan|pembayaran|cartão|pagamento|transa|saque|পেমেন্ট|লেনদেন', ['ledger','protection','figures','mobile']),
    (r'promo|cashback|oferta|offer|bonus|bônus|vip|hadiah|অফার|বোনাস', ['protection','ledger','figures','rules']),
    (r'limit|respons|aman|risiko|rule|termos|regras|safety|regul|policy|terms|ketentuan|document|contrato|শর্ত|সীমা', ['rules','account','ledger','reading']),
    (r'rtp|volatil|chance|riscos|probab|ranking|panorama|estatíst|dados|angka|গাণিতিক', ['figures','graph','monitor','reading']),
    (r'compar|diferen|edition|ed(i|í)ção|vs\b|check|verif|বৈশিষ্ট্য', ['reading','monitor','ledger','mobile']),
]
GENERAL = ['reading','mobile','ledger','monitor','figures','account','rules','protection','graph']


def normalize(text):
    return ' '+re.sub('[^a-z0-9]+',' ',unicodedata.normalize('NFKD',text.casefold()).encode('ascii','ignore').decode()).strip()+' '


def options(a, host):
    title = a['title']
    hint = title+' '+(a.get('summary') or '')[:260]
    if host == 'universogiro.com.br':
        return ['basketball-'+str(n) for n in range(4)], True
    for text in (title, hint):
        key = normalize(text)
        matches = []
        for label,art in GAMES:
            if ' '+label+' ' in key:
                matches.append(art)
                key = key.replace(' '+label+' ', ' ')
        if matches:
            return matches, True
    if host in ('cinetelaviva.com.br','rotadosjogos.com.br'):
        return ['ledger','mobile','monitor','rules','figures','account'], True
    for pattern, pool in CATEGORIES:
        if re.search(pattern, title.casefold()):
            return pool, False
    if re.search(r'jogo|slot|game|permainan|ফিচার|স্লট|símbolo|wild|reel|mecânica|fitur',title.casefold()):
        return ['reading','mobile','monitor','figures'], False
    return GENERAL, False


def assign(articles, host, original):
    recent = deque(maxlen=8)
    for article in articles:
        src = original(article)
        if src:
            continue
        options_for_page, specific = options(article,host)
        seed = hashlib.sha256((host+'/'+article['id']).encode()).digest()
        candidates = [k for k in options_for_page if k not in recent]
        if not candidates and not specific:
            candidates = [k for k in GENERAL if k not in recent]
        if not candidates:
            candidates = sorted(options_for_page,key=lambda k:list(recent).index(k))[:1]
        key = candidates[0] if not recent or specific else candidates[seed[0] % min(len(candidates), 2)]
        article['_cover'] = PREFIX + ASSETS[key].name
        recent.append(key)


def picture(a, original, role):
    src = a.get('_cover') or original(a)
    if not src:
        return ''
    safe = html.escape(src, quote=True)
    alt = html.escape(a['title'], quote=True) if role=='card' else ''
    priority = 'loading="lazy"' if role=='card' else 'fetchpriority="high"'
    framed = src.startswith(PREFIX) and src.endswith(('.jpg','.jpeg'))
    art = ' game' if src.startswith(PREFIX+'game-') else (' compact' if framed else '')
    backdrop = f' style="--art:url({safe})"' if art else ''
    return (f'<span class="editorial-image {role}{art}"{backdrop}>'
            f'<img src="{safe}" alt="{alt}" {priority} decoding="async" width="720" height="450"></span>')


def asset(path):
    f = FILES.get(path)
    if not f:
        return 404,'text/plain',b'Not found'
    mime = {'.webp':'image/webp','.png':'image/png'}.get(f.suffix,'image/jpeg')
    return 200,mime,f.read_bytes()
