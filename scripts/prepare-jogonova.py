"""Download attributed catalog thumbnails; game code remains with its publisher."""
import concurrent.futures,json,re,hashlib
from pathlib import Path
import requests
from bs4 import BeautifulSoup
from PIL import Image
from io import BytesIO
root=Path(__file__).resolve().parents[1]
source=requests.get('https://poki.com/br',headers={'User-Agent':'Mozilla/5.0'},timeout=35).text
soup=BeautifulSoup(source,'html.parser');games={}
for a in soup.select('a[href]'):
 img=a.find('img');url=a['href']
 if not img or '/br/g/' not in url:continue
 slug=url.rstrip('/').split('/')[-1]
 if slug in games:continue
 games[slug]={'id':slug,'title':img.get('alt',slug),'source':'https://poki.com/br/g/'+slug,'sourceImage':img['src'],'category':'habilidade','local':False}
selected=list(games.values())[:48]
cats={'carros':['car','drift','drive','racer','truck','track','motor','racing'],'esportes':['soccer','football','basket','bowl','penalty','ping-pong'],'puzzle':['puzzle','chess','tic-tac','blocky','needle','longcat','goods','merge','captcha'],'aventura':['surfers','devil','temple','minefun','obby','dino','sky'],'casuais':['dress','salon','style','hotel','mart','pizza','beauty','love','decor','fashion'],'acao':['cryzen','theft','buddy','blast','war','shoot','stickman-battle','destruction']}
descriptions={'carros':'Acelere, encare curvas e teste sua habilidade ao volante.','esportes':'Entre em campo e capriche em cada jogada.','puzzle':'Observe os detalhes e encontre a solução do próximo desafio.','aventura':'Explore cenários e supere obstáculos no seu ritmo.','casuais':'Relaxe e descubra um novo jeito de se divertir.','acao':'Reaja rápido e enfrente um desafio cheio de ação.','habilidade':'Acerte o tempo de cada movimento e tente ir mais longe.'}
folder=root/'public/jogonova/thumbs';folder.mkdir(parents=True,exist_ok=True)
def prepare(g):
 for c,keywords in cats.items():
  if any(k in g['id'] for k in keywords):g['category']=c;break
 g['description']=descriptions[g['category']]
 url=re.sub(r'width=\d+,height=\d+','width=360,height=360',g['sourceImage'])
 r=requests.get(url,headers={'User-Agent':'Mozilla/5.0'},timeout=35);r.raise_for_status()
 im=Image.open(BytesIO(r.content)).convert('RGB');im.save(folder/(g['id']+'.webp'),'WEBP',quality=85)
 g['image']='/jogonova/thumbs/'+g['id']+'.webp';g['sha256']=hashlib.sha256((folder/(g['id']+'.webp')).read_bytes()).hexdigest()
 return g
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:prepared=list(pool.map(prepare,selected))
(root/'src/generated/jogonova-games.json').write_text(json.dumps(prepared,ensure_ascii=False,indent=2),encoding='utf8')
(root/'public/jogonova/sources.json').write_text(json.dumps({'date':'2026-12-02','reference':'https://poki.com/zh','catalogSource':'https://poki.com/br','note':'Game names and thumbnails belong to their respective publishers. External games launch on Poki; no third-party game code is hosted.','games':prepared},ensure_ascii=False,indent=2),encoding='utf8')
print('Prepared',len(prepared),'real game thumbnails')
