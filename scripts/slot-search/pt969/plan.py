"""Create deterministic briefs from the owner's 969-item checklist and inspected media."""
from pathlib import Path
import json,re,hashlib,collections
P=Path(__file__).parent
load=lambda f:json.loads(Path(f).read_bytes())
pin=load(P/'before.json')['sites']
art=load(P/'art.json')
for identifier,updates in load(P/'verified_art.json').items():art[identifier].update(updates)
pool={
'aviamasters':[522,702,85,948,510,934,669],'money-coming':[756,806,217,969,980,878,928,709],
'super-ace':[794,909,426,554,837,784,834],'wild-bandito':[665,239,6,794,513,831,380,182,259],
'mahjong-ways-2':[620,95,316,868,131,426,909],'sugar-rush':[422,554,122,116,549,331,436,938],
'sweet-bonanza':[281,422,554,116,798,835,936,837],'gates-of-olympus':[120,560,146,102,420,635],
'fortune-rabbit':[35,980,302,469,210],'fortune-tiger':[410,357,709,221,479],
'ganesha-gold':[868,381,67,975,645,110,830,99],'plinko':[863,95,522,922,414,436,669,522],
'crazy-777':[439,878,909,794,934,711,837,922],'buffalo-king-megaways':[316,282,658,687,892,951],
'mega-ace':[794,909,837,426,834,554,116,95],'fruit-party':[837,281,835,798,936,439,554,422],
'cash-mania':[217,980,969,756,806,709,928,878,516],'mines':[335,860,217,924,284,316,95,909,422],
'starlight-princess':[351,115,181,948,310,453,853],'big-bass-bonanza':[89,646,669,540,262,534],
'boxing-king':[951,914,510,663,892,155,85,941],'charge-buffalo':[282,316,687,658,357,410],
'fortune-gems':[121,335,924,479,221,909,504,878],'lucky-neko':[709,479,221,947,302,131,868],
'treasures-of-aztec':[232,297,645,110,975,438,404],'fortune-dragon':[451,620,181,868,540,393],
'wild-ace':[794,834,784,909,837,426],'golden-empire':[381,110,67,975,806,830,868,217],
'goal':[510,951,85,522,663,469,702],'ali-baba':[577,602,975,562,644,186,381,830],
'ratinho-sortudo':[35,210,980,302,469,319,709,317],'double-fortune':[948,644,186,317,455,161,834,955],
'jokers-jewels':[784,834,955,170,307,598,121,82],'mahjong-ways':[620,95,316,909,426,868,131,95]}
profiles={}
for s in (P/'games.txt').read_text('utf8').splitlines():
 if s.startswith('['): d=s[1:-1]+'.com.br';profiles[d]={}
 else:
  k,*bits=s.split('|');profiles[d][k]=bits
def identify(d,t):
 original=t
 keys=[]
 for k in sorted(profiles[d],key=len,reverse=True):
  if k in t:
   keys.append(k);t=t.replace(k,'@')
 return keys[::-1] if len(keys)==2 and original.find(keys[1])<original.find(keys[0]) else keys
def choose(seed,options,avoid):
 eligible=[i for i in set(options) if str(i) in art and i not in avoid]
 return min(eligible,key=lambda i:(count[i],hashlib.sha256((seed+str(i)).encode()).digest()))
def general(t):
 groups=[
 ('pix|tempo-do-saque|deposito|saldo|saque|recarga|fundo|aposta|valor|cpf|identidade|verificacao',[806,702,756,928,217,980,969,516]),
 ('jogos-com|termo-|o-que|glossario|3x3|linha|cascata|wild|teto|rtp|volatilidade|formas|simbolos|jackpot',[909,422,316,620,426,837,489,554,922,878,938]),
 ('notific|mensag|canal|conta|entrar|registrar|celular|app|iphone|atalho|computador|busca|limite|dados|tempo|historico|responsavel',[702,829,922,516,909,502,348]),
 ('oferta|roleta|vip|promo|caixa|ganhe|amigos|premio|beneficio|rollover|tarefas|missoes|nov[o]|bonus|clube|pacote|colecao|surpresa|check-in',[502,516,125,806,217,969,878,794,928,936,846,711,455,980])]
 for pattern,ids in groups:
  if re.search(pattern,t):return ids
 return [int(n) for n in art]
def brief(d,t,title,cat):
 keys=identify(d,t)
 games=[profiles[d][k] for k in keys]
 if cat=='Jogos':rank=1
 elif len(keys)==2:rank=2
 elif len(keys)==1:rank=3
 else:rank=4
 seed=d+t
 a=choose(seed,pool[keys[0]] if keys else general(t),[])
 b=choose(seed+'b',pool[keys[1]] if len(keys)==2 else (general(t) if re.search("ranking|demo|check|banca|celular|rtp|bonus|ofertas|ganho|sorte|limite|mobile|iphone|horario|volatilidade|premios|gratis|numeros",t) or not keys else pool[keys[0]]),[a])
 count.update([a,b])
 return dict(site=d,path=t,topic=title,category=cat,rank=rank,games=games,art=[a,b],id=hashlib.sha256(seed.encode()).hexdigest()[:12])
count=collections.Counter()
if __name__=='__main__':
 live=load('snapshot.json')
 out=[]
 for k,v in pin.items():
  d=v['domain']
  for t in sorted(v['targets']):
   a=live[k]['pages'][t]
   out.append(brief(d,t,a[0],a[4]))
 out.sort(key=lambda i:(i['rank'],i['id']))
 assert len(out)==len(set(z['id']for z in out))==969
 Path('jobs.json').write_text(json.dumps(out,ensure_ascii=False),'utf8')
 print(collections.Counter(a['rank']for a in out),len(count),count.most_common(3))
