from br_check import article,plan,read,Path,json,re,refs
from collections import Counter
from html import escape as e
from lxml import html
def finalize(i):
 v=plan[i];a=article(i)
 def polish(s):
  for old,new in read(f'review/{i}.json')['fixes']:
   if old and i not in [9,14,30,34,38] and old in s:s=s.replace(old,new)
  s=s.replace('nas notas do jogo','na ficha do jogo').replace('o que as notas revelam','o que as regras explicam')
  for old,new in [('fortune rabbit jogo do coelho','o jogo do coelho, Fortune Rabbit'),('fruit party rtp','o RTP de Fruit Party'),('sugar rush 1000 rtp','o RTP de Sugar Rush 1000'),('starlight princess jogo','o jogo Starlight Princess'),('antes de que','antes que')]:
   s=s.replace(old,new)
  return ' '.join(s.split()).strip()
 if not v['new']:
  a={k:polish(a[k]) for k in ['h','a','b']}
  if i==46:a['h']='Como ler os símbolos de dinheiro em Big Bass Bonanza'
  if i==133:a['h']='O que permanece entre as cascatas de Starlight Princess?'
  if i==20:a['h']='O que é RTP no jogo e por que o saldo no celular é diferente?'
  if i==61:a['h']='Como jogar Sugar Rush e acompanhar as posições marcadas'
  if i==99:a['h']='Como jogar Gates of Olympus e acompanhar as quedas'
  titles={93:'O que a grade de Fortune Rabbit revela sobre a volatilidade?',126:'Como ler o retorno teórico de Fortune Tiger',165:'Por que o formato da grade não mede a volatilidade?',189:'A diferença entre retorno médio e cascata em Sweet Bonanza',197:'Sweet Bonanza e o limite de uma comparação por RTP',203:'Por que um multiplicador não mede a volatilidade do Tigrinho?'}
  if i in titles:a['h']=titles[i]
  return a
 a['lead']=polish(a['lead'])
 z=a['sections']=[[polish(s)for s in t]for t in a['sections']]
 if i==9:
  a['lead']='Oito doces iguais aparecem na tela, mas há um espaço vazio entre dois blocos de quatro. A figura basta para uma combinação? Para responder, é preciso saber se a regra manda contar símbolos ou seguir um caminho entre eles.'
  z[0][1]='Em Sugar Rush, a regra começa com um grupo de pelo menos cinco símbolos iguais conectados. Para enxergar a diferença, desenhe cinco quadrados lado a lado em uma folha. Numere as casas e acompanhe o caminho da primeira à quinta, sem atravessar uma lacuna. É a continuidade do grupo que importa neste exemplo.'
  z[1]=['Dois desenhos para testar a regra','No primeiro desenho, pinte três casas vizinhas numa linha e mais duas imediatamente abaixo das primeiras. O bloco tem cinco casas conectadas. Se a última casa for deslocada para um canto distante, o bloco original ficará com quatro. O total pintado continua igual, mas o desenho já não satisfaz o requisito mínimo de Sugar Rush.','No segundo desenho, pinte dois blocos de quatro casas, separados por uma faixa inteira de outra cor. Em Sweet Bonanza, se as oito figuras forem do mesmo tipo comum, elas entram na mesma contagem. Em Sugar Rush, os blocos isolados ficam abaixo do mínimo. A comparação vale para esses símbolos comuns, não para os gatilhos dos giros grátis.']
 if i==14:
  z[0][1]='No recurso de Big Bass Splash, cada peixe com um valor impresso representa um símbolo de dinheiro. A ficha da Pragmatic Play descreve a coleta quando esses símbolos aparecem junto com o wild. Para analisar a gravação, separe o quadro em que o valor aparece do quadro que mostra a coleta. Uma foto do primeiro instante deixa a pergunta principal sem resposta.'
  z[0][2]='Se uma captura mostrasse três peixes marcados com cinco, dez e quinze unidades, a soma dos rótulos seria trinta. Esse cálculo descreve apenas o que estava visível. Sem a imagem do wild e sem o encerramento da jogada, seria precipitado registrar trinta como crédito no histórico. O exemplo usa unidades fictícias para separar leitura e liquidação.'
  z[2]=['O que conferir no histórico','Ao rever o registro, comece pela identificação da rodada. Duas imagens próximas na galeria do celular podem pertencer a giros diferentes. Veja se o contador de giros e a fase do recurso coincidem antes de juntar o quadro dos peixes ao quadro de coleta. Se a gravação pula um trecho, marque essa parte como desconhecida.','Por fim, compare o valor atribuído ao recurso com o total da rodada. Eles respondem a perguntas diferentes. O primeiro ajuda a entender a coleta, enquanto o segundo pode reunir mais de um evento. Se o registro não discriminar os componentes, anote o total sem atribuir toda a diferença aos peixes.']
 if i==28:
  a['lead']='O desenho de um tigre na tela inicial do celular identifica um atalho, mas não explica as regras de Fortune Tiger. Para conferir a edição da PG Soft, vale começar pela grade e separar as posições visíveis daquelas que de fato participam do resultado.'
  z[1][2]='É possível comparar um quadro anterior ao anúncio de um novo giro com o quadro seguinte. O primeiro mostra a disposição dos símbolos. O segundo ajuda a situar a mudança na sequência. Sem o intervalo entre eles, a troca de figuras não permite concluir se começou outra rodada ou se houve um novo giro dentro do recurso.'
 if i==30:
  z[1]=['O instante em que a gravação termina','Considere uma captura que mostra oito pedras idênticas espalhadas e um símbolo multiplicador. A quantidade de pedras permite conferir o mínimo da combinação. O valor no multiplicador responde a outra pergunta. Ele indica o fator exibido naquele instante, sem informar se haverá outro durante a sequência.','Se a gravação fosse interrompida nessa imagem, faltaria acompanhar o desaparecimento das figuras, a reposição dos espaços e a atualização final. Na ficha de Gates of Olympus 1000, os valores dos multiplicadores são combinados ao fim da sequência. Para conferir uma rodada específica, o quadro final é mais útil que uma imagem da capa ou uma captura tirada no meio da queda.']
 if i==38:
  a['lead']='Há dois momentos diferentes na história de uma casa em Sugar Rush 1000. Primeiro ela fica marcada. Depois, se outra explosão acontecer naquele ponto, surge um multiplicador. Acompanhar uma única posição é uma forma de separar esses eventos, mesmo quando várias peças desaparecem ao mesmo tempo.'
  z[1]=['A segunda explosão na mesma posição','Escolha uma casa do centro em uma gravação já concluída. No quadro em que um doce explode ali pela primeira vez, anote apenas a marca. Depois observe o que acontece com a casa, sem seguir o doce que caiu de cima. A peça pode mudar de lugar, mas o endereço na grade permanece o mesmo.','Se uma nova combinação explodir naquela casa marcada, o primeiro multiplicador é de duas vezes. Se a explosão ocorrer apenas na casa vizinha, são dois históricos distintos. Não basta ver um doce igual ao anterior nem acompanhar a cor que se repete no canto oposto. O ponto em comum é a posição ocupada na hora da explosão.']
 return a
def sources(v):
 return '<p style="font:inherit;font-size:.91em;line-height:1.6;overflow-wrap:anywhere">Fontes consultadas — '+' e '.join('<a style="color:inherit;text-decoration:underline" href="'+e(refs[k][0])+'">'+e(refs[k][1])+'</a>'for k in v['refs'])+'.</p>'
def summary(text):
 s=re.split(r'(?<=[.!?]) ',text)[0]
 return s if len(s)<=170 else s[:158].rsplit(' ',1)[0]+'…'
def build():
 result=[];bodies=set()
 for k in ['asia','new']:
  homes={d:h for d,u,h in read(k+'-home.json') if u=='/'}
  original={(d,u):(c,h)for d,u,c,h in read(k+'-originals.json')}
  for i,v in enumerate(plan):
   if v['host']!=k:continue
   d,u=v['d'],v['u'];c,h=original[d,u]
   a=finalize(i)
   assert not re.search(r'[<>{}$%\\]|[\u4e00-\u9fff]|https?:|n[oó]s recebemos|nos escreveu|notas confirmadas',str(a).replace('{','').replace('}','')),(i,str(a)[:60])
   if v['new']:
    assert c=='404' and v['host']=='asia'
    home=homes[d];url='https://'+d+u
    head=home.split('</head>')[0]+'</head>'
    title=e(v['title']);desc=e(summary(a['lead']))
    head=re.sub(r'<title>.*?</title>','<title>'+title+'</title>',head)
    for field,value in [('name="description" content=',desc),('property="og:description" content=',desc),('property="og:title" content=',title),('property="og:url" content=',url),('rel="canonical" href=',url)]:
     head=re.sub(re.escape(field)+'"[^"]*"',lambda m:field+'"'+value+'"',head)
    ld={'@context':'https://schema.org','@type':'Article','headline':v['title'],'url':url,'inLanguage':'pt-BR','citation':[refs[s][0] for s in v['refs']]}
    head=re.sub('<script type="application/ld\\+json">.*?</script>','<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>',head,flags=re.S)
    nav=h[h.index('<body'):h.index('<main')]
    foot=h[h.index('</main>')+7:h.index('</body>')]
    body='<main id="main" class="main"><nav class="breadcrumb"><a href="/">Início</a> / Leitura das regras</nav><article data-guia-br="novo" style="max-width:72ch;margin:2em auto;line-height:1.72;overflow-wrap:anywhere"><header class="article-head"><p class="topic">Guia de leitura</p><h1 style="font-size:clamp(1.85rem,4vw,3.2rem);line-height:1.12">'+title+'</h1><p>'+e(a['lead'])+'</p></header>'
    for t,b,z in a['sections']:body+='<h2 style="margin-top:1.6em;line-height:1.25">'+e(t)+'</h2><p>'+e(b)+'</p><p>'+e(z)+'</p>'
    out=head+nav+body+sources(v)+'<p><a href="/">Outras leituras</a></p></article></main>'+foot+'</body></html>'
    assert out.count('data-website-id=')==1 and 'noindex' not in out and 'Página não encontrada' not in out and out.count('<h1')==1
    item=dict(content=out,anchor=v['title'])
   else:
    assert c=='200' and 'noindex' not in h[:2000]and 'data-slot-reading=' not in h
    where='</article>' if '</article>'in h else '</main>'
    body='<section data-guia-br="ampliado" style="display:block;text-align:left;line-height:1.65;margin:2rem 0;max-width:70ch;overflow-wrap:anywhere"><h2 style="line-height:1.26;font-size:1.35em">'+e(a['h'])+'</h2><p>'+e(a['a'])+'</p><p>'+e(a['b'])+'</p>'+sources(v)+'</section>'
    assert len(body.encode())<2800 and body not in bodies,i
    bodies.add(body)
    item=dict(where=where,content=body,anchor=a['h'])
   item.update(i=i,d=d,u=u,w=v['w'],new=v['new'],refs=v['refs'],host=k,original=h.count('data-website-id='),words=len(' '.join(html.fromstring(body).itertext()).split()),title=v['title'])
   result.append(item)
 assert len(result)==len(plan)==209 and len({r['d']for r in result})==142
 print('content',sum(x['words']for x in result),Counter(x['new']for x in result),len({x['w']for x in result}),len(set(x['anchor']for x in result)))
 Path('final.json').write_text(json.dumps(result,ensure_ascii=False),'utf8')
if __name__=='__main__':build()
