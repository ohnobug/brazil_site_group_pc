"""Build editorial home selections against reviewed upstream HTML. No article storage writes."""
import hashlib,html,json,re,base64
from pathlib import Path
from lxml import html as H
from PIL import Image
base=Path(__file__).parent
out=Path.cwd()
read=lambda p:json.loads(Path(p).read_bytes())
clean=lambda s:' '.join(s.split())
esc=html.escape
sha=lambda b:hashlib.sha256(b).hexdigest()
theme=read('../market-20261218/plan.json')
original=read('original.json')
cache=out.parent/'homepage-editions-20261217'
urls=read(cache/'cache-urls.json')
art={Path(k).stem:k for k in urls if re.fullmatch('/art/[a-z0-9-]+[.](?:png|webp)',k)}
for path in urls:
    if '/dragon-legend.en-PH.cover.jpg' in path:art['dragon-legend']=path
catalog=read('catalog.json')
alias=dict(line.split()for line in """alibaba-s-cave-of-fortune alibaba-cave
battleground-royale battleground
chocolate-deluxe choc-deluxe
destiny-of-sun-moon dest-sun-moon
dragon-hatch-2 dragon-hatch2
farmstead-fortune farmstead-fort
forbidden-alchemy forbid-alchemy
genie-s-3-wishes genies-wishes
grimms-bounty-hansel-gretel grimm-bounty
jack-frost-s-winter jack-frosts
jewels-of-prosperity jewels-prosper
legend-of-perseus legend-perseus
mr-treasure-s-fortune mr-treas-fort
ninja-raccoon-frenzy ninja-raccoon
prosperity-fortune-tree prosper-ftree
queen-of-bounty queen-bounty
raider-jane-s-crypt-of-fortune crypt-fortune
the-dog-house-megaways the-dog-house-megaways-slot
tree-of-fortune fortune-tree
wild-heist-cashout wild-heist-co
tigre-sortudo-data-permainan lucky-tiger
ninja-raccoon-frenzy-data-permainan ninja-raccoon
prosperity-fortune-tree-data-game prosper-ftree
zeus-mitologi le-zeus""".splitlines())
titles=sorted(set(art)|set('sweet-bonanza-super-scatter fortune-gods money-coming book-of-dead zeus gems funky-fortunez midas-fortune anubis-wrath joker-s-jewels speed-winner wild-west-gold power-of-thor-megaways pinata-wins jungle-delight butterfly-blossom tigre-sortudo ninja-raccoon-frenzy prosperity-fortune-tree'.split()),key=lambda k:-len(k))
generated=set()
icons=out/'art'
icons.mkdir(exist_ok=True)
def image(name,href):
    slug=href.split('/')[2]
    key=alias.get(slug,slug)
    if key=='le-zeus':name=key
    if key in catalog:
        selected=next((s for s in catalog[key]if s.endswith('tile.webp')),catalog[key][0])
        file=out.parents[1]/'competitor-mirrors'/'2026-12-04'/selected
        name='tile-'+key
    elif name in art:file=cache/'cache'/sha(art[name].encode())
    else:return ''
    fn=icons/(name+'.webp')
    if name not in generated:
        with Image.open(file)as im:
            im.thumbnail((384,360),Image.Resampling.LANCZOS)
            im.save(fn,'WEBP',quality=86,method=5)
        generated.add(name)
    return '/_country-promotion/VERSION/'+fn.name
def name_for(path):
    word=re.sub(r'^\d+-','',path.split('/')[2])
    slug=next((x for x in titles if word==x or word.startswith(x+'-')),word)
    if slug=='jogo-do-aviaozinho-di':return 'Aviator'
    return slug.replace('-',' ').title().replace(' Of ',' of ').replace(' S ',"’s ").replace('Jokers Jewels','Joker’s Jewels')
def slugify(t):return re.sub('[^a-z0-9]+','-',t.lower().replace('’','').replace("'",'')).strip('-')
def main_block(text):
    (s,)=re.findall(r'<main\b.*?</main>',text,re.S)
    return s
lang_copy={
 'ID':('Pilihan permainan','Buka panduan','Bacaan terkait','Lihat koleksi','Panduan','Jelajahi permainan'),
 'PH':('Game guides','Read guide','Related guides','Full collection','Guides','Explore games'),
 'BD':('গেমের নির্দেশিকা','নির্দেশিকা পড়ুন','আরও পড়ুন','সব গেম','নির্দেশিকা','গেম খুঁজুন')}
bad=re.compile(r'(?i)\bpix\b|\bcpf\b|R\$|brazil|brasil|\.com\.br|ব্রাজিল|(?:sss|bet|pk|win|jzjz)\d+|cashback')
def compose(d,h):
    r=theme[d]['r']
    src=H.fromstring(h);doc=H.fromstring((out/'raw'/(d+'.html')).read_bytes().decode())
    region,go,related,more,guides,explore=lang_copy[r]
    main=src.xpath('//main')[0];kind=main.get('class','')
    games={}
    for e in doc.xpath('//*[@data-slot-reading]//a[@href]'):
        games[e.get('href')]=clean(e.text_content()).split(' — ')[0]
    for href in main.xpath('.//a[starts-with(@href,"/games/") or starts-with(@href,"/permainan/")]/@href'):
        if href not in games:games[href]=name_for(href)
    if d=='slotseruni.com':
        games={'/koleksi/tigre-sortudo-data-permainan':'Tigre Sortudo','/koleksi/jungle-delight-data-game':'Jungle Delight',
               '/koleksi/ninja-raccoon-frenzy-data-permainan':'Ninja Raccoon Frenzy','/koleksi/prosperity-fortune-tree-data-game':'Prosperity Fortune Tree'}
    assert len(games)>=2,d
    heading=doc.xpath('//title/text()')[0].split(' | ')[0]
    featured=heading.split(' — ')[-1].removeprefix('Arsip slot ').split(' dan ')[0]
    ordered=sorted(games,key=lambda u:0 if games[u].casefold()==featured.casefold() else 1)
    first=ordered[0];h1=games[first]
    desc=doc.xpath('//meta[@name="description"]/@content')[0]
    if bad.search(desc) or 'Arsip slot' in heading:
        assert r=='ID'
        desc='Bandingkan tampilan '+h1+' dan '+games[ordered[1]]+'. Buka panduan untuk melihat simbol dan susunan gulungan.'
    direct=('/kategori/koleksi' if d=='slotseruni.com' else '/permainan') if kind=='i-main' else ('/games' if kind=='x-main' else '/category/'+('permainan'if r=='ID'else 'games'))
    nav='/panduan' if kind=='i-main' else ('/guides' if kind=='x-main' else '/library')
    s=re.match('<main[^>]*>',main_block(h))[0][:-1]+' data-mk-selection="'+r+'">'
    s+=f'<section class="hero mk-title"><span>{region}</span><h1>{esc(h1)}</h1><p>{esc(desc)}</p><a href="{first}">{go}</a></section>'
    s+=f'<section class="mk-guide"><div class="mk-line"><h2>{explore}</h2><a href="{direct}">{more} ↗</a></div><div class="mk-list">'
    for i,u in enumerate(ordered):
        assert re.fullmatch(r'/[a-z0-9/-]+',u),u
        name=games[u]
        assert len(name)<54 and not bad.search(name),(d,name)
        slug=slugify(name)
        url=image(slug,u)
        if not url:
            local=main.xpath('.//a[@href=$link]//img/@src',link=u)
            url=next((x for x in local if re.fullmatch(r'/indonesia/source/[a-z0-9]+/[a-z0-9]+\.webp',x)),'')
        pic=f'<img src="{url}" alt="{esc(name)}" loading="{"eager" if i<2 else "lazy"}" decoding="async">' if url else ''
        s+=f'<a href="{u}">{pic}<strong>{esc(name)}</strong></a>'
    s+='</div></section>'
    links={}
    for e in main.xpath('.//article//h3/a|.//h2/a|.//h3/a|.//a[strong]'):
        path=e.get('href','')
        if not re.fullmatch(r'/(articles|guides|panduan|mobile|ponsel|accounts|akun|policies|dokumen)/[a-z0-9-]+',path):continue
        box=e.xpath('ancestor::article[1]')
        if bad.search((box[0]if box else e).text_content()+' '+path):continue
        title=clean((e.xpath('./strong')or[e])[0].text_content()).split(' · ')[0].strip('↗ ')
        if 10<=len(title)<=118 and not re.search('(?i)10game|deposit|withdraw|pendaftaran|bonus|register|payment|ফেরত|পেমেন্ট',title):
            links.setdefault(path,title)
    if links or d=='embunspin.com':
        s+=f'<section class="mk-more"><div class="mk-line"><h2>{related}</h2><a href="{nav}">{guides} ↗</a></div>'
        for u,t in list(links.items())[:8]:s+=f'<a href="{u}">{esc(t)}</a>'
        if d=='embunspin.com':s+=H.tostring(main.xpath('.//form')[0],encoding='unicode')
        s+='</section>'
    s+='</main>'
    assert not bad.search(H.fromstring(s).text_content()),d
    return s

def maps(pairs):
    # A changed upstream will not match. Splitting long nginx literals keeps each token under 4 KiB.
    def literal(v):
        assert '\\' not in v and '\r' not in v and '\x00' not in v
        return "'"+v.replace("'","\\'").replace('\n','\\n').replace('$','$'+'{loc18_dollar}')+"'"
    output=[]
    for i,name in enumerate(['src','dst']):
        chunks={}
        for d,t in pairs.items():
            s=t[i];piece=[]
            while s:
                part=s[:1100];s=s[1100:]
                assert len(literal(part).encode())<3950
                piece.append(part)
            chunks[d]=piece
        for j in range(max(map(len,chunks.values()))):
            output.append('map "$host:$uri" $mk_'+name+str(j)+' {\n default "";')
            for d,parts in chunks.items():
                if len(parts)>j:output.append(" '"+d+":/' "+literal(parts[j])+";")
            output.append('}')
        joined=''.join('$'+'{mk_'+name+str(j)+'}' for j in range(max(map(len,chunks.values()))))
        output.append('map "$host:$uri" $mk_'+name+' {\n default "__mk_no_match_1812__";')
        for d in chunks:output.append(" '"+d+":/' "+'"'+joined+'";')
        output.append('}')
    return ('\n'.join(output)+'\n').encode()

if __name__=='__main__':
    assert len(original)==90
    pages={d:compose(d,h)for d,h in original.items()}
    Path('selected.json').write_text(json.dumps(pages,ensure_ascii=False),encoding='utf8')
    print('Selected',len(pages),'covers',len(list(icons.glob('*.webp'))))
