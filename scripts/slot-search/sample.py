"""Collect only public article pages linked by each target publication."""
import json,re,concurrent.futures,base64,gzip,sys
from pathlib import Path
from lxml import html
from access import HOSTS,remote
from urllib.parse import urljoin,urlsplit
SKIP=set('brasilgiro.com centraldogiro.com cinejogora.com cinetelaviva.com.br exploraslots.com jogonova.com.br jogosradar.com mapadosslots.com.br pixeltelabr.com rotadosjogos.com.br telaflixbrasil.com.br universogiro.com.br telamundo.com.br'.split())
def read(path):return json.loads(Path(path).read_text('utf8'))
def candidates(d,h,s):
    o=html.fromstring(h)
    links=list(dict.fromkeys([x for x in re.findall(r'<loc>https://[^/]+(/.*?)</loc>',s)]+o.xpath('//main//a/@href')))
    ranked={}
    for i,url in enumerate(links):
        q=urlsplit(urljoin('https://'+d+'/',url))
        u=q.path
        if q.netloc!=d or q.query or q.fragment or not re.fullmatch(r'/[a-zA-Z0-9/_%-]+(?:\.html)?',u) or '//' in u:continue
        if re.search(r'aviator|plinko|crash|baccarat|blackjack|dice|roulette|mines|roleta|roda-da-fortuna|poker|poker|hi-lo|/login|/cadastro|/contato|/download|cassinos/',u):continue
        if re.search(r'^/(?:compare|comparar|bandingkan|tulona)-.*-vs-.*\.html$',u):score=9
        elif re.match(r'^/(?:games|permainan|jogo|jogos)/[^/]',u):score=8
        elif re.search(r'fortune|mahjong|aztec|ganesha-gold|pinata-wins|gates-of|free-spins|rodadas-gratis|slots?|sweet-bonanza',u):score=7
        elif re.match('/read/|/articles/editorial|/temas/|/topik/',u):score=6
        elif re.search('^/guides/(rules|versions|rtp|studios|sessions)|/panduan/(pengantar|mengenal|ketentuan)|^/koleksi/pustaka|^/(?:jogos?|casino|bonus|app)\\.html|/category/(jogos|permainan|games|fichas-de-jogos)',u):score=3
        else:continue
        ranked[u]=score
    n=4 if max(ranked.values(),default=0)>=8 else 10
    return sorted(ranked,key=lambda u:-ranked[u])[:n]
def sample(name):
    items=read(name+'-homes.json')
    tasks=[(d,u) for d,(a,_,h,_,s) in items.items() if d not in SKIP for u in candidates(d,h,s)]
    print(name,len(tasks),flush=True)
    obj=remote(name,'tasks='+repr(tasks)+'\n'+r'''
import concurrent.futures,subprocess,base64,json,gzip
def fetch(t):
 d,path=t
 r=subprocess.run(['curl','-ksS','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','15','-w','\n%{http_code}','https://'+d+path],capture_output=True)
 h,_,code=r.stdout.decode('utf8','replace').rpartition('\n')
 if code=='200' and '<title>' in h and '</main>' in h:return [d,path,h]
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 rows=[r for r in pool.map(fetch,tasks) if r]
print(base64.b64encode(gzip.compress(json.dumps(rows,ensure_ascii=False).encode(),3)).decode())
''')
    raw=gzip.decompress(base64.b64decode(obj))
    Path(name+'-pages.json').write_bytes(raw)
    print(name,len(json.loads(raw)),flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(sample,HOSTS))
