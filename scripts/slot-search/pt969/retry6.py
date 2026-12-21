from edit6 import *
def redo(i):
 if (base/'edited'/f'{i}.json').exists():return
 j=jobs[i];title,angle=angles[i]
 x=dict(titulo=title,resumo='',secoes=[])
 a=[art[str(q)]for q in j['art']]
 sub=base/'work2'/str(i);sub.mkdir(exist_ok=True,parents=True)
 for n in range(3):
  if not (sub/f'{n}.json').exists():
   names=', '.join(g[0]for g in j['games'])
   opening=['Abra pela resposta ao tema e um problema concreto ligado ao cotidiano de uma pessoa no Brasil. Escreva literalmente Brasil e todos estes nomes na abertura: '+names+'.','Um segundo exemplo detalhado ou uma mudança que segue a cena anterior. Traga uma ideia nova. Sem nomes ou descrições de obras auxiliares.','Esclareça um limite da primeira explicação. Conclua a questão do título com o desfecho do caso e um detalhe prático novo.'][n]
   if n!=1:
    b=a[n//2];opening+=' Cite apenas uma vez o nome exato '+b['title']+' ao comparar a dúvida com um detalhe da ilustração de outra obra. Descrição para consulta, não copie nem invente mais nada: '+b['desc']
   earlier=' '.join(['['+s['h']+'] '+s['p'][0][:170]+' '+s['p'][-1][-120:] for s in x['secoes']])
   prompt=f"""Escreva em português brasileiro uma matéria de cultura visual para adultos, em três partes. Título {title}. Assunto: {angle}
Parte {n+1}. Só redija esta parte, dois capítulos de quatro blocos de 65 palavras cada. {opening}
Trechos anteriores para manter continuidade: {earlier}
Pessoas, lugares e acontecimentos devem ser exemplos imaginados e identificáveis como ficção. Frases naturais, claras, concretas. Sem metalinguagem, clichês, estatísticas, regras, alegações sobre versões específicas, propaganda, aposta, instruções de jogo, termos em inglês além dos nomes próprios, dois pontos ou ponto e vírgula.
Formato exato JSON com as chaves "resumo" (frase de 100 a 150 caracteres), "secoes" (lista de dois objetos com chaves "h" (subtítulo curto) e "p" (lista de quatro blocos com 60 a 75 palavras cada)). Apenas JSON. Total obrigatório de 510 a 585 palavras por parte."""
   fb=''
   for trial in range(3):
    try:
     c=llm(prompt+fb,1660,.36+trial*.04)
     if not isinstance(c,dict)or not isinstance(c.get('secoes'),list)or len(c['secoes'])!=2:raise ValueError('Use duas seções no formato exato pedido.')
     r=dict(resumo=canonical_titles(c['resumo'],j),secoes=[dict(h=z['h'],p=[canonical_titles(cleanpt(p),j)for p in z['p']])for z in c['secoes']])
     ps=body(r);t=' '.join(ps)
     if not 425<=words(t)<=740 or not all(20<words(p)<165 for p in ps):raise ValueError('Escreva oito blocos de 65 palavras. Total de 520 palavras.')
     if not n and ('brasil' not in t.lower()or not all(g[0] in t for g in j['games'])):raise ValueError('Use Brasil e os títulos '+names+' no início.')
     if not gate(t):raise ValueError('Escreva em bom português. Sem links, ponto e vírgula ou metalinguagem.')
     if n!=1 and b['title'] not in t:raise ValueError('Use literalmente '+b['title']+' no texto.')
     save(sub/f'{n}.json',r);break
    except Exception as ex:fb='\n'+(str(ex)[:100] if type(ex)==ValueError else 'Use o formato JSON solicitado.')
   else:raise ValueError(str(n)+fb)
  r=load(sub/f'{n}.json')
  if not n:x['resumo']=r['resumo']
  x['secoes'].extend(r['secoes'])
 e=issue(x,j)
 if e:raise ValueError(e)
 save(base/'edited'/f'{i}.json',x)
 log.info('ready %d %d',i,words(' '.join(body(x))))
 run(i)
def safe(i):
 try:redo(i)
 except Exception as ex:log.info('held %d %s',i,str(ex)[:135] if type(ex)==ValueError else type(ex).__name__)
if __name__=='__main__':
 targets=[i for i in angles if (base/'failed'/f'{i}.json').exists() and not (base/'edited'/f'{i}.json').exists()]
 print(len(targets),flush=True)
 with ThreadPoolExecutor(9)as pool:list(pool.map(safe,targets))
