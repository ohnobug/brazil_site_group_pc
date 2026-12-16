"""Choose a subject from the headline before consulting its section. Vary only
the composition and colours, never the subject, to avoid neighboring duplicates."""
import hashlib
import html
import re
import unicodedata
from pathlib import Path
import illustrations

PREFIX = '/_reading-art/'
CURRENT = PREFIX+'20261217b/'
# Continue serving old cached pages during the rollout.
FILES = {PREFIX+'20261217/'+p.name:p for p in Path(__file__).with_name('assets').iterdir()
         if p.suffix in {'.webp','.png','.jpg','.jpeg'}}
THEMES = {
    'wolf':'wolf gold', 'qilin':'ways of the qilin', 'dragon':'fortune dragon|dragon hatch|dragon legend',
    'snake':'fortune snake|medusa','mouse':'fortune mouse|ratinho sortudo','tiger':'fortune tiger|lucky tiger',
    'cat':'lucky neko', 'rabbit':'fortune rabbit','ox':'fortune ox|touro sortudo','elephant':'ganesha gold',
    'mahjong':'mahjong ways|mahjong', 'pig':'lucky piggy|piggy gold','dog':'the dog house',
    'panda':'hip hop panda','lion':'prosperity lion','buffalo':'buffalo king|buffalo win|charge buffalo',
    'candy':'sweet bonanza|chocolate deluxe|candy superwin|sugar rush|fruity candy','fruit':'fruit party|jungle delight',
    'fish':'big bass|bigger bass','crown':'starlight princess|madame destiny',
    'cowboy':'wild bandito|wild bounty showdown|wild west gold|le bandit','tale':'book of dead|flirting scholar|grimms bounty',
    'temple':'treasures of aztec|golden empire|mayan destiny|azteca legacy|raider jane|anubis wrath',
    'gems':'aztec gems|fortune gems|gem saviour|gemstones gold|jokers jewels|joker jewels|ali baba|alibaba|forbidden alchemy|alchemy gold|mr treasure|jewels of prosperity',
    'thunder':'gates of olympus|zeus|power of thor|legend of perseus',
    'cards':'super ace|mega ace|wild ace|fire joker|baccarat deluxe|dragon tiger luck','flower':'butterfly blossom|prosperity fortune tree|farmstead fortune',
    'soccer':'shaolin soccer|goal','plane':'aviator|aviamasters|jogo do aviaozinho','plinko':'plinko','mines':'mines',
    'gold':'money coming|cash mania|double fortune|caishen wins|3 coin treasures|golden bank|midas fortune|journey to the wealth|fortune gods|leprechaun riches|wild heist cashout',
    'pinata':'pinata wins','pirate':'queen of bounty|captain bounty','splash':'songkran splash|wings of iguazu',
    'boxing':'boxing king|muay thai champion','cocktail':'cocktail nights','race':'speed winner',
    'fireworks':'wild fireworks|hot fiesta|mask carnival','reels':'crazy777|crazy 777|chaos crew|funky fortunez',
}
NAMES = {name:theme for theme,names in THEMES.items() for name in names.split('|')}
GAMES = re.compile(r'\b(?:'+'|'.join(sorted(NAMES,key=len,reverse=True))+r')\b')
MONTHS = 'janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'.split()
TOPICS = [
    ('payment',r'\bpix\b|payment|withdraw|deposit|penarikan|pembayaran|cartao|pagamento|transac|saque|পেমেন্ট|লেনদেন'),
    ('cashback',r'cashback|ক্যাশব্যাক'),
    ('vip',r'\bvip\b|loyalty|loyalitas|fidelidade|ভিআইপি'),
    ('offers',r'promo|oferta|offer|bonus|hadiah|অফার|বোনাস|বিজ্ঞাপন'),
    ('privacy',r'privac|privasi|data pribadi|dados pessoais|গোপনীয়|গোপনীয়'),
    ('feedback',r'feedback|report a content|opini pengguna|umpan balik|মতামত'),
    ('contact',r'contact|kontak|contato|যোগাযোগ'),
    ('help',r'support|help channel|dukungan|সাপোর্ট|bantuan|ajuda|suporte|সহায়তা|সহায়তা'),
    ('faq',r'\bfaq\b|questions|pertanyaan|perguntas|প্রশ্ন'),
    ('install',r'instal|download|ডাউনলোড'),
    ('mobile',r'mobile|android|\bios\b|\bapp\b|aplic|aplikasi|celular|ponsel|মোবাইল'),
    ('join',r'registra|cadastro|pendaftaran|নিবন্ধন'),
    ('account',r'login|account|security|keamanan|akses|akun|senha|password|protecao|seguran|নিরাপত্তা|অ্যাকাউন্ট'),
    ('safer',r'safer play|limit|respons|bijak|risiko|সচেতন|সীমা'),
    ('glossary',r'gloss|glos|istilah|পরিভাষা'),
    ('archive',r'archiv|arsip|arquiv|আর্কাইভ|captured'),
    ('compare',r'compar|diferenc|membanding|পার্থক্য|perbedaan|edicoes|parecid|তুলনা'),
    ('library',r'colecao|koleksi|biblioteca|collection|সংগ্রহ'),
    ('review',r'game card|game info|game rule|game mechanic|game description|slot|game profile|ficha|simbolo|mecanic|wild|reel|স্লট|ফিচার'),
    ('contract',r'kontrak|contrato|terms|termos|ketentuan|klausul|ব্যবহার'),
    ('rules',r'rules|regras|regul|চেকলিস্ট|check|verif|শর্ত|নিয়ম|যাচাই'),
    ('stats',r'rtp|volatil|chance|risco|probab|ranking|estatist|angka|পরিসংখ্যান'),
]
SECTIONS={'Games':'reels','গেম':'reels','Jogos':'reels','Permainan':'reels','No celular':'mobile',
          'Comparativos':'compare','Glossário':'glossary','Coleções':'library','Condições e ofertas':'offers',
          'Ajuda e navegação':'help','Dokumen dan aturan':'contract','Estúdios':'library'}
PALETTES={'#154d67':(3,0,1),'#225868':(0,3,4),'#494579':(1,5,3),
          '#79512b':(2,4,0),'#87324c':(5,1,2),'#1f523f':(4,0,2)}

def subject(title,host,section):
    text=html.unescape(title.split(' · ')[0]).casefold()
    clean=''.join(ch for ch in unicodedata.normalize('NFD',text) if not unicodedata.combining(ch))
    clean=re.sub(r"['’]s\b","",clean)
    clean=re.sub('[^a-z0-9]+',' ',clean.replace('’','').replace("'","")).strip()
    if host=='universogiro.com.br':
        return 'ranking' if re.search('premio|ranking|all star',clean) else 'sport' if 'temporada' in clean else 'basket'
    if host in ('cinetelaviva.com.br','rotadosjogos.com.br'):
        if 'literaria' in clean:return 'glossary'
        if 'manchete' in clean or 'autoria' in clean:return 'source' if 'datas' in clean else 'press'
        if re.search('invest|tesouro|juro|iof|imposto|fiscal|econom|mercado|bolsa|banco|financ|dolar',clean):return 'finance'
        return 'report'
    month=re.match(r'resumo de (\w+) (20\d{2})',clean)
    if month and month[1] in MONTHS:
        return 'm%02d%s'%(MONTHS.index(month[1])+1,month[2])
    matches=list(dict.fromkeys(NAMES[x] for x in GAMES.findall(clean)))
    if 'মাহজং' in text:matches.insert(0,'mahjong')
    if 'লে জিউস' in text:matches.insert(0,'thunder')
    if matches:
        return '_'.join(matches[:3])
    if 'স্লট' in text and ('নিয়ম' in text or 'ইন্টারফেস' in text):return 'review'
    if 'information guide' in clean or 'তথ্যভিত্তিক নির্দেশিকা' in text:return 'guide'
    for key,pattern in TOPICS:
        if re.search(pattern,clean+' '+text):return key
    return SECTIONS.get(section,'guide')

def assign(articles, profile, categories):
    sections={c['id']:c['name'] for c in categories}
    host=profile['domain']
    palettes=PALETTES.get(profile['accent'],(0,3,1))
    recent=[]
    for a in articles:
        if host=='cinetelaviva.com.br' and 'src="https://imagens.ebc.com.br/' in a['body']:
            continue  # Keep the credited photograph on news reports.
        section=sections.get(a.get('categoryId'),'')
        key=subject(a['title'],host,section)
        seed=hashlib.sha256((host+'/'+a['id']).encode()).digest()
        for i in range(36):
            tone=palettes[(seed[0]+i)%3]
            variant=(seed[1]+i//3)%12
            src=f'{CURRENT}{key}-{tone}-{variant}.svg'
            if src not in recent and (not recent or f'-{tone}-' not in recent[-1]):break
        a['_cover']=src
        recent=recent[-17:]+[src]

def picture(a, original, role):
    src=a.get('_cover') or html.escape(original(a),quote=True)
    if role=='lead' and src.startswith(CURRENT):
        base,n=src[:-4].rsplit('-',1)
        src=f'{base}-{(int(n)+5)%12}.svg'
    alt=html.escape(a['title'],quote=True) if role=='card' else ''
    priority='loading="lazy"' if role=='card' else 'fetchpriority="high"'
    return (f'<span class="editorial-image {role}">'
            f'<img src="{src}" alt="{alt}" {priority} decoding="async" width="720" height="450"></span>')

def asset(path):
    if path.startswith(CURRENT):
        svg=illustrations.render(path[len(CURRENT):])
        if svg:return 200,'image/svg+xml',svg
    f=FILES.get(path)
    if not f:return 404,'text/plain',b'Not found'
    mime={'.webp':'image/webp','.png':'image/png'}.get(f.suffix,'image/jpeg')
    return 200,mime,f.read_bytes()
