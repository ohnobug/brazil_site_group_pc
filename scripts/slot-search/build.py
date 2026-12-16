"""Build the reviewed editorial profile for the exact, canonical URLs collected."""
import json,re,html,collections,hashlib,csv,openpyxl
from pathlib import Path
from lxml import html as H
from topics import TEXT
from sample import read,SKIP,HOSTS
from unicodedata import normalize
W=list(openpyxl.load_workbook('keywords.xlsx',read_only=True).active.iter_rows(min_row=6,min_col=2,max_col=6,values_only=True))
assert len(W)==len(set(k[0] for k in W))==500
keywords={a:W[i*125:i*125+125] for i,a in enumerate(['BR','ID','BD','PH'])}
lang={'pt-BR':0,'id':1,'id-ID':1,'bn-BD':2,'en-PH':3,'fil-PH':4}
names="""Fortune Tiger|Fortune Ox|Fortune Rabbit|Fortune Dragon|Fortune Mouse|Fortune Snake|Gates of Olympus 1000|Gates of Olympus 2500|Gates of Olympus|Mahjong Ways 2|Mahjong Ways|Sweet Bonanza Super Scatter|Sweet Bonanza Xmas|Sweet Bonanza|Starlight Princess 1000|Starlight Princess|Sugar Rush 1000|Sugar Rush|Wild Bandito|Wild Bounty Showdown|Crazy 777|Dragon Hatch 2|Dragon Hatch|Double Fortune|Big Bass Bonanza 1000|Big Bass Bonanza|Big Bass Splash|Big Bass Amazon Xtreme|Fruit Party 2|Fruit Party|Ganesha Gold|Joker’s Jewels|Jungle Delight|Cash Mania|The Dog House Megaways|The Dog House|Golden Empire|Golden Bank 2|Lucky Neko|Lucky Piggy|Leprechaun Riches|Treasures of Aztec|Fortune Gems 3|Fortune Gems|Super Ace|Mega Ace|Wild Ace|Piñata Wins|Touro Sortudo|Piggy Gold|Fortune Gods|Le Bandit|Chaos Crew|Fire Joker|Book of Dead|Buffalo King Megaways|Ways of the Qilin|Reels of Rio|Cavalo da Fortuna|Tigre Sortudo|Money Coming 2|Money Coming|Shaolin Soccer|Fortune Horse|Caishen Wins|Wild West Gold|Muay Thai Champion|Speed Winner|Bali Vacation|Big Bass|Jungle King|Zeus vs Hades""".split('|')
names+=['Sweet Bonanza 1000','Big Bass Christmas Bash','Big Bass Halloween','Big Bass Vegas Double Down Deluxe','Big Bass Hold & Spinner','Big Bass Secrets of the Golden Lake']
pattern=re.compile(r'\b(?:'+'|'.join(re.escape(x) for x in sorted(names,key=len,reverse=True))+r')\b',re.I)
terms=[
('resp',r're-?spin|রিস্পিন|giro extra|putaran ulang'),('cluster',r'cluster|agrupamento|grupos conectados|kelompok simbol|klaster|ক্লাস্টার'),
('cascade',r'cascat|cascad|tumble|berjatuhan|jatuh menggantikan|ক্যাসকেড|টাম্বল|se desfa|bag[s]?ak'),
('free',r'free[- ]?spins?|rodadas gr[áa]tis|giros gr[áa]tis|putaran gratis|ফ্রি স্পিন|libreng ikot'),
('scatter',r'\bscatter|স্ক্যাটার'),('wild',r'\bwilds?\b(?! bandito| ace| bounty| west| coaster| fireworks)|ওয়াইল্ড|curinga'),
('mult',r'multiplicador|multiplier|pengali|গুণক|মাল্টিপ্লায়ার|pengganda'),
('lines',r'pay ?line|linhas? (?:de pagamento|fixas?)|garis pembayaran|পে.?লাইন|পেমেন্ট লাইন'),
('rtp',r'\brtp\b|আরটিপি|retorno teórico'),('pay',r'pay ?table|tabela de pagamento|tabel pembayaran|পে.?টেবিল'),
('layout',r'rolo|gulungan|reel|grade |grid |ক্লাসিক|রিল|গ্রিড|kisi|kolom|kolum')]
TOP=[(k,re.compile(p,re.I)) for k,p in terms]
SLOT=re.compile(r'\bslots?\b|caça-níqueis|স্লট',re.I)
other=re.compile(r'\b(?:aviator|aviamasters|goal|crash|roleta|plinko|roulette|baccarat|spaceman|chicky run|mines|blackjack|sic bo|bac bo|black jack|andar bahar|poker)\b|প্লিঙ্কো|এভিয়েটর|প্লিনকো|মাইনস',re.I)
def flat(t):return ' '.join(t.split())
def txt(o):return flat(' '.join(o.xpath('.//text()[not(parent::style or parent::script)]')))
def title(h):return flat(html.unescape(re.search('<title>(.*?)</title>',h,re.S)[1]))
def slug(t):return re.sub('[^a-z0-9]+','-',normalize('NFKD',t.replace('’','').replace("'","")).encode('ascii','ignore').decode().lower()).strip('-')
def findgames(t):
    return list(dict.fromkeys(next(n for n in names if n.lower()==m[0].lower()) for m in pattern.finditer(t.replace("'",'’'))))
def brand(h):
    t=title(h)
    if ' | ' in t:return t.split(' | ')[-1]
    if t.count(' · ')==2 and '×' in t:return t.split(' · ')[-1]
    return re.split(' · | — ',t)[0]
def short_game(u,o,h):
    part=u.split('/')[2]
    if not part or part in ['aviamasters','goal','chicky-run']:return ''
    label=flat(o.xpath('string(//h1)'))
    head=re.split(r' · | — |:|\sby\s|\sথেকে\s',label)[0].lstrip('#0123456789. ') if not label.startswith('3 Coin') else '3 Coin Treasures'
    if slug(head)==part and len(head)<38:return head
    if u.startswith('/jogo/') and len(label)<36:return label
    for n in sorted(names,key=len,reverse=True):
        if (slug(n)==part or re.sub('^[0-9]+-','',part).startswith(slug(n)+'-')) and n.lower() in (label+' '+title(h)).lower():return n
    if len(head)<32 and slug(head) in part and len(slug(head))>4:return head
    alt=part.replace('-s-','’s-').replace('-',' ').title().replace('’S','’s').replace(' Of ',' of ').replace(' Vs ',' vs ')
    if len(alt)<38 and re.sub('[-]+','',slug(alt)) in re.sub('[-]+','',slug(label+' '+txt(o)[:420])):return alt
    return ''
def variants(i):
    return [t[i] for t in [
    ['Guia de slots','Panduan slot','স্লট গেমের গাইড','Slot guide','Gabay sa slot'],
    ['Comparação de slots','Perbandingan slot','স্লট গেমের তুলনা','Slot comparison','Paghahambing ng mga slot'],
    ['Como ler as regras','Cara membaca aturan','নিয়ম কীভাবে পড়বেন','Reading the rules','Pagbasa ng mga tuntunin'],
    ['Leia também','Bacaan terkait','আরও পড়ুন','Related reading','Basahin din'],
    ['e','dan','ও','and','at']]]
def analyse(d,u,h,i):
    if 'noindex' in h[:2200] or '/category/' in u or 'href="https://'+d+u+'"' not in h[:4500] or '$' in h.split('</head>')[0][:1250]:return
    o=H.fromstring(h)
    arts=o.xpath('//main//article')
    if not arts:return
    t=flat(' '.join(txt(p) for p in arts[0].xpath('.//p')))[:4600]
    head=flat(o.xpath('string(//h1)'))
    if not t or (other.search(head+' '+t[:200]) and not (u.startswith('/koleksi/') or u.startswith('/panduan/') or head.startswith('Slot,'))):return
    pair=bool(re.match('/(comparar|tulona|bandingkan|compare)-',u)) and ' × ' in title(h)
    game=bool(re.match('/(jogos?|games|permainan)/',u))
    names0=findgames(head+' '+t[:230])
    if u.startswith(('/koleksi/','/panduan/','/guides/','/articles/')):names0=findgames(head)
    if pair:
        name=title(h).split(' · ')[0]
        if name.count(' × ')!=1:return
    elif game:
        name=short_game(u,o,h)
        if not name:return
    elif names0:name=names0[0]
    elif 'ফরচুন টাইগার' in head:name='Fortune Tiger'
    elif d in ['girobacaba.com','reelparamita.com','spincandrika.com'] and re.search('rolos|scatter|[sS]lot',t):name=''
    elif re.search('rodadas-gratis|free-spins',u) and d=='faroldoslots.com.br':name=''
    elif SLOT.search(head+' '+t[:480]) and (u.startswith('/panduan/') or u.startswith('/koleksi/') or SLOT.search(head)):name=''
    else:return
    body=head+' '+t
    if not pair and not game and other.search(head) and not head.startswith('Slot,'):return
    score={k:min(6,len(p.findall(body)))+8*bool(p.search(head))+4*bool(p.search(t[:220])) for k,p in TOP}
    if score['layout']:score['layout']=max(1,score['layout']-4)
    if d=='faroldoslots.com.br':score['free']+=5
    if not max(score.values()) and not (pair or game or name or SLOT.search(t)):return
    best=sorted([k for k in score if score[k]],key=lambda k:-score[k]) or ['layout']
    if pair and 'rtp' in best and len(best)>1:best.remove('rtp')
    if not name and best[0]=='layout' and not SLOT.search(head) and not re.search('rolos|gulungan',t):return
    sections=[txt(v) for v in arts[0].xpath('.//h2') if 6<=len(txt(v))<=84 and not re.search(r'\$|https|bet\d|\d+bet|\d+%|\d+vip|deposit|cadastro|registro',txt(v),re.I)]
    return dict(url=u,h=h,name=name,pair=pair,head=head,topics=best,body=t,sections=sections,rank=10*int(pair or game)+4*bool(name)+3*bool(name and name in head)+min(max(score.values()),9))
def meta(h,t,s):
    out={}
    for pat,val in [(r'<title>.*?</title>',t),(r'<meta name="description" content="[^"]*"[^>]*>',s),(r'<meta property="og:title" content="[^"]*"[^>]*>',t),(r'<meta property="og:description" content="[^"]*"[^>]*>',s)]:
        m=re.search(pat,h)
        if not m:continue
        src=m[0];esc=html.escape(val)
        dst='<title>'+esc+'</title>' if src.startswith('<title>') else re.sub('content="[^"]*"',lambda m:'content="'+esc+'"',src)
        if dst!=src:out[src]=dst
    return out
def line(g,i,key):
    m=g['name']
    if not m:return ''
    if g['pair']:
        a,b=m.split(' × ')
        return [f'Compare {a} e {b}.',f'Bandingkan {a} dan {b}.',f'{a} ও {b} পাশাপাশি দেখুন।',f'Compare {a} and {b}.',f'Ihambing ang {a} at {b}.'][i]
    return [f'Na leitura de {m},',f'Saat membaca ulasan {m},',f'{m} নিয়ে পড়ার সময়',f'When reviewing {m},',f'Sa pagbasa tungkol sa {m},'][i]
def focus(g,i,key):
    intro=line(g,i,key)
    if not intro:return ''
    if g['pair']:return intro
    return intro+' '+['observe a diferença entre o símbolo e o efeito descrito nas regras.','bedakan tampilan simbol dari fungsi yang tertulis di aturan.','প্রতীকের ছবি ও নিয়মে লেখা কাজ আলাদা করে দেখুন।','distinguish the symbol on the screen from the action described in the rules.','ihiwalay ang hitsura ng simbolo sa gamit nito ayon sa mga tuntunin.'][i]
def link(u,label):return '<a style="color:inherit;text-decoration:underline;text-underline-offset:.19em" href="'+html.escape(u)+'">'+html.escape(label)+'</a>'
def panel(head,p,links):
    return ('<section data-slot-reading="1" style="display:block;grid-column:1/-1;box-sizing:border-box;width:100%;max-width:68ch;margin:2em auto;padding:1.1em 1em;border-top:1px solid currentColor;text-align:start;overflow-wrap:anywhere">'
        '<h2 style="font:inherit;font-size:1.15em;font-weight:700;line-height:1.45;margin:0 0 .55em;color:inherit">'+html.escape(head)+'</h2>'
        '<p style="font:inherit;line-height:1.65;margin:0 0 .8em;color:inherit">'+html.escape(p)+'</p><div style="font-size:.95em;line-height:1.6;display:flex;flex-wrap:wrap;gap:.5em 1.3em">'+' '.join(links)+'</div></section>')
def row(d,u,h,word,heading,desc,box):
    target='</article>' if u!='/' else '</main>'
    assert target in h and 'noindex' not in h[:1700] and d not in SKIP
    tags=meta(h,heading,desc)
    if not any(k.startswith('<title>') for k in tags) or len(tags)<2:raise ValueError((d,u,heading,desc))
    return dict(domain=d,path=u,title=heading,desc=desc,keyword=word,old=title(h),replace=tags,where=target,add=box)
def choosekey(a,i,key,g):
    bank=keywords[a]
    ids={'resp':45,'rtp':54,'pay':53,'cluster':36,'lines':61,'layout':52,'free':38,'scatter':62,'wild':62,'mult':39,'cascade':35}
    idx=ids[key]
    if key=='wild' and i in (0,2):idx=43
    if key=='scatter' and i in (0,2):idx=44
    if key=='mult' and i in (1,3,4):idx=52
    if g['name']:
        game=re.sub('[^a-z0-9]','',slug(g['name'].split(' × ')[0]))
        for term in bank[90:]:
            t=slug(term[0]).replace('-','')
            if game and game in t and not re.search(r'gratis|grat(is|is$)|free|demo|celular|mobile|tanpa|unduh|download|no celular|free spins|como jogar|cara main|how to play|no hp|di hp|grátis|sem baixar|ডেমো|ফ্রি|মোবাইল|বিনামূল্যে|খেলার|ফিচার|পে টেবিল|paytable|multipliers|features|symbols|bonus|rules|payout|pengali|fitur|rodadas|cascata|^.*vs .*',term[0],re.I) and not re.search(re.escape(game)+r'\d',t):
                return term[0]
    return bank[idx-1][0]
def build(name):
    sites=read(name+'-homes.json')
    pool=collections.defaultdict(list)
    for d,u,h in read(name+'-pages.json'):
        i=lang[re.search('<html[^>]+lang="(.*?)"',h)[1]]
        item=analyse(d,u,h,i)
        if item:pool[d].append(item)
    out=[];skip={}
    for d,(a,_,h,_,s) in sites.items():
        if d in SKIP:skip[d]='非老虎机站';continue
        i=lang[re.search('<html[^>]+lang="(.*?)"',h)[1]]
        site=brand(h)
        guide,compare,rules,more,join=variants(i)
        options=sorted(pool[d],key=lambda g:-g['rank'])
        selected=[];used=set()
        for g in options:
            key=next((k for k in g['topics'] if k not in used),None)
            if not key or any(g['name']==p['name'] for p in selected):continue
            g['key']=key;selected.append(g);used.add(key)
            if len(selected)==2:break
        if not selected:
            o=H.fromstring(h); t=txt(o.xpath('//main')[0])
            games=findgames(t)
            if i==1 and 'lang="id"' in h[:300] and games:
                games=games[:2]
                m=' dan '.join(games)
                desc=f'Arsip {site} membahas {m}. Periksa judul lengkap dan edisi sebelum membaca keterangan simbol dari katalog lama.'
                box=panel('Membaca arsip permainan slot',desc+' Angka pada gambar lama hanya berlaku untuk versi yang ditampilkan. Lihat tanggal arsip sebelum membandingkan dua sumber.',[])
                out.append(row(d,'/',h,'permainan slot',f'Arsip slot {m} | {site}',desc,box))
            else:skip[d]='未找到匹配的可索引内容'
            continue
        g=selected[0]
        idx,label,note=TEXT[g['key']][i]
        topic=g['name'] or label
        word=choosekey(a,i,g['key'],g)
        heading=((compare if g['pair'] else guide)+' — '+topic if g['name'] else guide+' — '+rules)+' | '+site
        if not g['name']:heading=guide+' — '+site if 'slot' not in label.lower() and 'স্লট' not in label else heading
        subject=topic.replace(' × ',' '+join+' ')
        hook=[f'Conheça {subject} no {site}.',f'Baca ulasan {subject} di {site}.',f'{site} প্রকাশিত এই লেখায় {subject} নিয়ে আলোচনা করা হয়েছে।',f'Explore {subject} with {site}.',f'Basahin sa {site} ang tungkol sa {subject}.'][i] if g['name'] else site+' — '+label.rstrip('?')+'.'
        intro=hook+' '+re.split(r'(?<=[.।?!]) ',note)[0]
        links=[link(z['url'],z['name'] or TEXT[z['key']][i][1]) for z in selected]
        local=' '.join(re.split(r'(?<=[.।?!]) ',note)[:1])
        if g['pair']:
            hook=line(g,i,g['key'])
            heading=heading.replace(' × ',' '+join+' ')
        other_label=TEXT[selected[1]['key']][i][1] if len(selected)>1 else ''
        summary=hook+' '+local
        if g['pair'] and len(g['head'])<96:
            summary=hook+' '+g['head'].rstrip('.।?!')+('। ' if i==2 else '. ')+local
        if other_label:links[1]=link(selected[1]['url'],(selected[1]['name']+' — ' if selected[1]['name'] else '')+other_label)
        if g['name']:links[0]=link(g['url'],g['name']+' — '+label)
        if g['pair']:intro=site+' — '+hook+' '+local
        out.append(row(d,'/',h,word,heading,intro,panel(label,summary,links)))
        for j,z in enumerate(selected):
            key=z['key'];idx,lab,para=TEXT[key][i];m=z['name']
            tw=(m+' — '+lab if m else lab)+' | '+site
            if not m:tw=lab+' | '+site
            if z['url'].startswith('/read/') and len(z['head'])<86 and SLOT.search(z['head']) and not other.search(z['head']):
                tw=z['head']+' | '+site
                if tw==title(z['h']):tw=lab+' | '+site
            ex=flat(z['body'])
            sentences=re.split(r'(?<=[.!?।])\s+',ex)
            specific=next((v for v in sentences if 45<=len(v)<=150 and not re.search('https?://|<|>|\\$|[0-9]+%|…|(?:aposte|cadastre|mainkan|daftar sekarang|deposit|bonus code)',v,re.I) and m and any(x in v for x in m.split(' × ')) and v[-1:] in '.!?।'),None)
            if specific and (not z['pair'] or not all(x in specific for x in m.split(' × ')) or re.search(r'\d+%|supplied|source|archive|[!]|[0-9]bet|,?\s+[,.]|https|nonstop|nagih|\bpromo',specific,re.I)):specific=None
            detail=re.split(r'(?<=[.।?!]) ',para)
            desc=specific or (site+' — '+(m+' — ' if m else '')+lab.rstrip('?')+'. '+detail[0])
            if z['pair'] and len(z['head'])<=85:
                desc=m+' — '+z['head'].rstrip('.।?!')+('। ' if i==2 else '. ')+detail[0]
            if len(desc)>180 or desc==intro or html.escape(desc) in z['h'][:1150]:desc=site+' — '+(m+' — ' if m else '')+lab.rstrip('?')+'. '+detail[0]
            if desc==intro:desc=site+' — '+para[:para.find(detail[-1])].strip()
            if desc==intro or len(desc)>185:desc=site+' — '+(m+' — ' if m else '')+lab.rstrip('?')+'. '+detail[0]
            otherlinks=[link(c['url'],c['name'] or TEXT[c['key']][i][1]) for c in selected if c!=z]
            otherlinks.append(link('/',site))
            anchors=[s for s in z['sections'] if dict(TOP)[key].search(s)]
            if z['pair']:
                a1,a2=m.split(' × ')
                extra=[f'Em {a1} e {a2}, qual detalhe da tela permite distinguir as duas regras?',f'Saat membandingkan {a1} dan {a2}, bagian layar mana yang memperlihatkan perbedaan aturan?',f'{a1} ও {a2} পাশাপাশি দেখলে পর্দার কোন অংশে নিয়মের পার্থক্য বোঝা যায়?',f'Which part of the screen shows the difference between {a1} and {a2}?',''][i]
                para=extra+' '+para
            elif anchors:
                section=anchors[0]
                para=[f'Volte à seção “{section}” e confira o exemplo a seguir.',f'Baca kembali bagian “{section}” sambil memeriksa contoh ini.',f'“{section}” অংশটি পড়ে এই উদাহরণটি মিলিয়ে দেখুন।',f'Revisit “{section}” with this example in mind.',f'Balikan ang “{section}” habang sinusuri ang halimbawang ito.'][i]+' '+para
            elif m:
                para=[f'Ao ler sobre {m}, experimente este exercício.',f'Saat membaca ulasan {m}, coba langkah berikut.',f'{m} নিয়ে পড়ার সময় এই ধাপটি মিলিয়ে দেখুন।',f'Try this check as you read about {m}.',f'Subukan ito habang binabasa ang gabay sa {m}.'][i]+' '+para
            if i==2:desc=desc.replace('. ','। ')
            page=panel(lab,para,otherlinks)
            out.append(row(d,z['url'],z['h'],choosekey(a,i,key,z),tw,desc,page))
    Path(name+'-plan.json').write_text(json.dumps(out,ensure_ascii=False),'utf8')
    Path(name+'-skip.json').write_text(json.dumps(skip,ensure_ascii=False),'utf8')
    print(name,len(sites)-len(skip),len(out),len(skip),collections.Counter(x['keyword'] for x in out).most_common(3))
    return out
if __name__=='__main__':
    out=sum([build(n) for n in HOSTS],[])
    with open('mapping.csv','w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(['页面','匹配词（按意图）','原题','新题','摘要'])
        for r in out:w.writerow(['https://'+r['domain']+r['path'],r['keyword'],r['old'],r['title'],r['desc']])
    print('unique',len(set(x['title'] for x in out)),len(out),len(set(x['keyword'] for x in out)))
