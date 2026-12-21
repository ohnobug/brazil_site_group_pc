"""Site-local art. Match by explicit title or subject, never route visitors out of site."""
import re,html,json
from pathlib import Path
from lxml import html as H
base='/_country-promotion/low-uv-repair-20261221/'
pin=json.loads(Path(__file__).with_name('low21-before-media.json').read_bytes())
catalog=pin['assets']
games={n[5:].split('.')[0]:n for n in catalog if n.startswith('game-')}
def match(text):
    s='-'+re.sub('[^a-z0-9]+','-',html.unescape(text).lower().replace('’','').replace("'","")).strip('-')+'-'
    for game in sorted(games,key=len,reverse=True):
        if '-'+game+'-'in s:return games[game]
    if re.search('account|akun|pendaftaran|registration|login|sign-in|password|daftar',s):return 'account.webp'
    if re.search('privacy|security|privasi|keamanan|responsible|safer|perlindungan|safety|penipuan',s):return 'protection.jpg'
    if re.search('deposit|payment|withdraw|pembayaran|transaksi|penarikan',s):return 'ledger.jpg'
    if re.search('mobile|android|iphone|app-|ponsel|download|unduh|aplikasi|apk-',s):return 'mobile.webp'
    if re.search('rule|terms|policy|limit|syarat|aturan|ketentuan|batas-',s):return 'rules.jpg'
    if re.search('rtp|persentase|probabilit|volatil',s):return 'graph.jpeg'
    if re.search('app-|browser|support|kontak|contact|layanan|beranda|home-|portal|platform',s):return 'monitor.jpg'
    return 'reading.webp'
def path(key):
    assert key in catalog
    return base+key
def fallback(s):return re.sub(r'(<img src=")/(?:editorial|indonesia)/[^"]+"',r'\1/images/editorial-fallback.svg"',s)
def article(u,s,b):
    d,slug=u.split('/articles/')
    title=H.fromstring(b).xpath('string(//h1)')
    key=match(slug+' '+title)
    good=re.search('src="(/images/feature-[0-9]+.webp)"',s)
    art=good[1] if good else path(key)
    edits=[('/images/editorial-fallback.svg',art)]
    # Match the entire bad element first in both cold and warm HTML variants.
    # Never attach an archive attribution to a replacement illustration.
    for m in re.finditer(r'<figure>.*?</figure>|<img src="[^"]+"[^>]*>',s,re.S):
        old=m[0]
        t=re.search('src="(/(?:editorial|indonesia)/[^"]+)"',old)
        if not t:continue
        if d+t[1]not in pin['bad']:assert u in pin['extras']
        desc=re.search('alt="([^"]*)"',old)
        before=s[max(0,m.start()-145):m.start()]
        after=s[m.end():m.end()+110]
        prev=re.search(r'<strong>([^<]+)</strong>\s*$',before)
        nxt=re.match(r'</span><strong>([^<]+)</strong>',after)
        hint=(prev or nxt)[1] if prev or nxt else (desc[1] if desc else '')
        related=match(hint)
        if related.startswith('game-')and (related!=key or prev or nxt):
            alt=related[5:].split('.')[0].replace('-',' ').title()
            new='<img src="'+path(related)+'" alt="'+alt+'" style="max-width:100%;height:auto;object-fit:contain" loading="lazy">'
        else:new='<!-- unavailable archive image -->'
        edits.extend([(old,new),(fallback(old),new if not (prev or nxt) else '<!-- unavailable archive image -->')])
    out={}
    for old,new in edits:
        if old in out and out[old]!=new:out[old]='<!-- unavailable archive image -->'
        else:out[old]=new
    return sorted(out.items(),key=lambda x:-len(x[0]))
def cards(d,s,b):
    items={}
    for m in re.finditer(r'<a class="generic-article-image" href="(/articles/[^"]+)"><img src="/images/editorial-fallback.svg"',b):
        old=m[0]
        if old not in s:continue
        name=match(m[1])
        if name.startswith('game-') or name!='reading.webp':
            items[old]=old.replace('/images/editorial-fallback.svg',path(name))
    return list(items.items())
