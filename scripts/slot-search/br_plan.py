from br_sources import refs
from sample import SKIP,read
from pathlib import Path
import json,collections,re
from unicodedata import normalize
def slug(s):return re.sub('[^a-z0-9]+','-',normalize('NFKD',s.lower()).encode('ascii','ignore').decode()).strip('-')
# One distinct editorial question for each missing guide. Routed only on regional publications.
fresh={
 'reelcambara.com':('o que é provedor de jogos','Quem assina o jogo e quem atende sua conta?', 'Distinguir a ficha do estúdio, o canal de suporte da plataforma e uma página que apenas comenta o jogo. Simular uma falha de acesso sem expor dados.', 'sweet-bonanza gates-of-olympus'),
 'reelcopaiba.com':('o que é jogo responsável','O que é jogo responsável quando o dinheiro já saiu da conta?', 'Um extrato bancário não mede o tempo de uma sessão. Explicar pausas e limites sem tratar aposta como renda. Mostrar quando interromper e buscar ajuda sem indicar serviços privados.', 'care rtp'),
 'reelburiti.com':('o que é volatilidade no jogo do tigrinho','Fortune Tiger e a volatilidade que um vídeo não mostra', 'Examinar um vídeo recortado e um relato isolado. Explicar por que o recurso visual não mede a dispersão, sem atribuir classe de risco ao título.', 'tiger vol'),
 'pginga.com':('como jogar sweet bonanza','Como jogar Sweet Bonanza sem confundir queda e giro grátis', 'Mostrar como distinguir uma nova composição da mesma jogada de um giro do recurso. Descrever uma tela hipotética com frutas espalhadas e a contagem separada de pirulitos.', 'sweet-bonanza'),
 'reelmurici.com':('o que é volatilidade em slots','O que é volatilidade em slots com o mesmo retorno médio?', 'Comparar duas séries fictícias de quatro observações com mesma soma, uma constante e outra dispersa. Conferir a aritmética e explicar por que não é uma medição real nem uma classificação de jogos.', 'vol rtp'),
 'pgjatoba.com':('como funciona o jogo do tigrinho','Como funciona o jogo do Tigrinho na tela do celular?', 'Ler a grade da versão da PG Soft em uma captura de celular. Distinguir uma imagem estática de uma sequência gravada. Explicar que o ícone do aplicativo não identifica a regra.', 'tiger'),
 'girobacaba.com':('o que é scatter no jogo','O que é scatter no jogo e por que a contagem muda?', 'Colocar lado a lado as regras de Big Bass Bonanza e Gates of Olympus. Usar o exemplo de três scatters em cada título e verificar a diferença de gatilhos.', 'big-bass-bonanza gates-of-olympus'),
 'reelinga.com':('sugar rush 1000','Sugar Rush 1000 e o tempo de uma marca na grade', 'Seguir uma única casa da grade antes e depois de uma queda. Distinguir duração da marca, início de multiplicador e término do recurso.', 'sugar-rush-1000 sugar-rush'),
 'pgmurici.com':('gates of olympus 1000','Gates of Olympus 1000 e o significado do número na capa', 'Comparar o número no título com os valores mostrados durante uma queda. Usar um exemplo de uma captura antes de a sequência terminar. Distinguir teto, frequência e retorno.', 'gates-of-olympus-1000 rtp'),
 'giromurici.com':('como jogar big bass splash','Como jogar Big Bass Splash e ler a coleta dos peixes', 'Explicar por que o valor de um peixe não se confunde com um ganho creditado e como conferir o papel do wild na rodada de bônus. Comparar tela anterior e posterior à coleta.', 'big-bass-splash'),
 'girocopaiba.com':('como jogar sugar rush','Como jogar Sugar Rush e reconhecer um grupo válido', 'Explicar a diferença entre contar cores soltas em Sweet Bonanza e identificar peças conectadas em Sugar Rush. Usar dois desenhos imaginários com símbolos em lugares distintos.', 'sugar-rush sweet-bonanza'),
 'girocambara.com':('como jogar gates of olympus','Como jogar Gates of Olympus e conferir o total da cascata', 'Explicar a sequência de uma combinação espalhada, a reposição e o saldo da cascata. Mostrar o que fica fora do quadro quando uma gravação é cortada na primeira queda.', 'gates-of-olympus'),
}
specific={
 'vivapg777.com.br':('/termo-volatilidade.html','o que é volatilidade baixa no jogo','vol'),
 'slotsdecores.com':('/comparar-golden-bank-2-vs-lucky-piggy.html','o que é volatilidade em slots','vol'),
 'slotsdofrevo.com':('/comparar-big-bass-amazon-xtreme-vs-buffalo-king-megaways.html','buffalo king megaways rtp','rtp'),
 'ciposlots.com':('/comparar-dragon-hatch-vs-mahjong-ways-2.html','volatilidade nos slots','vol'),
 'slotsdailha.com':('/comparar-big-bass-amazon-xtreme-vs-ganesha-gold.html','o que é rtp no jogo','rtp'),
 'faroldoslots.com.br':('/jogo-responsavel','o que é jogo responsável','care'),
 'jogopixelbr.com.br':('/guia','o que é rtp no jogo','rtp'),
 'brisa777.com.br':('/articles/editorial-8bf2bae0d853','o que é scatter no jogo','sweet-bonanza big-bass-bonanza'),
 'velapg.com.br':('/articles/editorial-a162e4eee4ab','o que é provedor de jogos','gates-of-olympus tiger'),
 'pulsopg.com.br':('/articles/editorial-c98ddb4ed256','o que é scatter no jogo','fruit-party sweet-bonanza'),
 'giroburiti.com':('aviator','aviator jogo de avião','rtp'),
 'giropitanga.com':('aviator','como jogar no aviator','rtp'),
 'pgcambara.com':('plinko no celular','como jogar plinko no celular','vol'),
 'reelmangaba.com':('símbolo curinga','o que é scatter no jogo','big-bass-bonanza'),
 'giroinga.com':('fortune rabbit pelo navegador','fortune rabbit app','rabbit'),
 'giroguatambu.com':('fortune rabbit','fortune rabbit jogo do coelho','rabbit'),
 'pgmangaba.com':('fortune rabbit','fortune rabbit brasil','rabbit'),
 'giromangaba.com':('fortune rabbit','o que é rtp no jogo','rabbit rtp'),
}
def bank():
 return {
 'gates of olympus 1000':('gates-of-olympus-1000','gates of olympus 1000|gates of olympus 1000 rtp'),
 'sweet bonanza 1000':('sweet-bonanza-1000','como jogar sweet bonanza 1000|sweet bonanza 1000'),
 'starlight princess 1000':('starlight-princess-1000','starlight princess 1000|jogar starlight princess 1000'),
 'sugar rush 1000':('sugar-rush-1000','como jogar sugar rush 1000|sugar rush 1000 rtp'),
 'sweet bonanza':('sweet-bonanza','como jogar sweet bonanza|sweet bonanza rtp|o que é scatter no jogo'),
 'gates of olympus':('gates-of-olympus','como jogar gates of olympus|gates of olympus rtp|jogos pragmatic play'),
 'big bass bonanza':('big-bass-bonanza','como jogar big bass bonanza|big bass bonanza rtp|pragmatic play big bass'),
 'big bass splash':('big-bass-splash','como jogar big bass splash|big bass splash rtp|o que é scatter no jogo'),
 'sugar rush':('sugar-rush','como jogar sugar rush|sugar rush rtp'),
 'starlight princess':('starlight-princess','starlight princess jogo|o que é scatter no jogo|jogos pragmatic play'),
 'fruit party':('fruit-party','fruit party rtp|fruit party pragmatic'),
 'fortune tiger':('tiger','como funciona o jogo do tigrinho|como funciona o multiplicador do tigrinho|o que é rtp no jogo do tigrinho|como jogar fortune tiger passo a passo|o que é volatilidade no jogo do tigrinho'),
 'fortune rabbit':('rabbit','fortune rabbit jogo do coelho|o que é volatilidade no jogo'),
 'scatter':('sweet-bonanza','o que é scatter no jogo'),
 'volatilidade':('vol','o que é volatilidade em slots|volatilidade nos slots|o que significa volatilidade nos slots|o que é volatilidade no jogo de cassino'),
 'rtp':('rtp','o que é rtp no jogo'),
 'pg soft':('tiger rabbit','o que é provedor de jogos'),
 'plinko':('vol','como jogar plinko'),
 'pragmatic play':('sweet-bonanza gates-of-olympus','jogos pragmatic play'),
 'slot':('vol rtp','o que é volatilidade em slots|o que é volatilidade no jogo|como funciona caça níqueis|o que significa volatilidade nos slots')}
def main():
 terms={x[0]for x in read('../google-longtail-20261217/data.json')[1][5]}
 used=collections.Counter();plan=[]
 for k in ['asia','new']:
  inv=read(k+'-inventory.json')
  for d in sorted({d for d,u,t in read(k+'-home.json') if d not in SKIP}):
   assert 'telamundo' not in d
   rows=[x for x in inv if x[0]==d and not x[5] and not x[6] and x[2]=='200' and len(x[4])>120 and re.fullmatch('/[a-z0-9/.-]+',x[1])]
   def add(u,w,refs,title,context,new=False):
    assert w in terms,w
    if 'rtp' in w and 'rtp' not in refs:refs+=' rtp'
    if 'volatilidade' in w and 'vol' not in refs:refs+=' vol'
    plan.append(dict(host=k,d=d,u=u,w=w,refs=refs.split(),title=title,context=context,new=new));used[w]+=1
   if d in fresh:
    w,title,focus,s=fresh[d]
    assert not any(slug(w) in slug(x[3]) for x in rows),(d,w)
    add('/leituras/'+slug(w)+'.html',w,s,title,focus,True);continue
   if d in specific:
    f,w,s=specific[d];x=next((x for x in rows if x[1]==f or f in x[3].lower()),None)
    if x:add(x[1],w,s,x[3],x[4]);continue
   options=[]
   for x in rows:
    if not re.match('/(jogos/[^/]+|comparar-.+|read/|articles/|guides/|temas/|[a-z0-9-]+\\.html)',x[1]):continue
    title=x[3].lower().split(' · ')[0].split(' | ')[0]
    for j,(t,(s,ws))in enumerate(bank().items()):
     if not re.search(r'\b'+t+r's?\b',title) and not (t=='slot' and re.search(r'\bslots?\b',x[4][:320].lower())):continue
     if j<13 and re.search(t+r' (?:[0-9]+|super|xmas|dice|splash|megaways)',title):continue
     if 'amazon' in title and 'big bass' in t:continue
     score=(0 if j<13 else 1 if j<18 else 2)+(0.2 if x[1].startswith('/comparar-') else 0)
     options.append((score,x,t,s,ws.split('|')))
     break
   chosen=set()
   for score,x,t,s,ws in sorted(options,key=lambda y:(y[0],min(used[a]for a in y[4]),y[1][1])):
    if t in chosen or (chosen and score>=1):continue
    w=min(ws,key=lambda a:used[a])
    if any(v['d']==d and v['w']==w for v in plan):continue
    add(x[1],w,s,x[3],x[4]);chosen.add(t)
    if len(chosen)>=2:break
   if not chosen:print('missing',d,[x[1]for x in rows][:4])
 print(len(plan),len(set(v['d']for v in plan)),used)
 Path('plan.json').write_text(json.dumps(plan,ensure_ascii=False),'utf8')
if __name__=='__main__':main()
