from review6 import *
from outline import canonical_titles
from rewrite import text
angles={int(a):(b,c)for a in (base/'angles.txt').read_text('utf8').splitlines()if a for a,b,c in [a.split('|')]}
def build(i):
 j=jobs[i];title,angle=angles[i]
 if (base/'edited'/f'{i}.json').exists():return
 a=[art[str(q)] for q in j['art']]
 names=', '.join(g[0] for g in j['games'])
 part=base/'work'/str(i);part.mkdir(exist_ok=True,parents=True)
 x=dict(titulo=title,resumo='',secoes=[])
 note=base/'reviews'/f'{i}.json'
 defects=' / '.join(m[1]for m in load(note)['falhas'])[:440] if note.exists() else ''
 summary='';prev=[]
 for b in (0,1,2):
  fp=part/f'{b}.json'
  if fp.exists():r=load(fp)
  else:
   picture='' if b==1 else a[0 if b==0 else 1]
   fig=('No 2º trecho de quatro blocos' if not b else 'No 1º trecho de quatro blocos')+f""" faça uma comparação breve e original com uma ilustração de OUTRA obra de nome EXATO “{picture['title']}”. Cite esse título uma única vez. Use só o que está visível na descrição: {picture['desc']} Não copie literalmente. Explique por que esse detalhe importa para a pergunta da matéria. Não atribua à ilustração nenhuma função ou regra.""" if picture else 'Desenvolva o argumento com um novo exemplo. Não cite nomes de outras obras ou imagens de comparação.'
   focus=['Responda à pergunta do título já no começo e comece um caso imaginário com uma dúvida concreta. Escreva literalmente Brasil uma vez em uma frase natural ligada à experiência cotidiana. '+('Mencione todos os nomes '+names+' na abertura e explique a ligação entre eles.' if names else ''),'Continue o caso apresentado com uma descoberta e uma interpretação alternativa. Desenvolva dois pontos novos que se relacionam diretamente com o título.','Ponha à prova a interpretação anterior com outro detalhe e encerre o caso com uma observação útil e específica. Não repita a explicação nem resuma.'][b]
   prompt=f"""Escreva como jornalista cultural brasileiro para adultos. Reescrita integral de uma matéria sobre "{j['topic']}". Título escolhido: "{title}". Pauta individual: {angle}
Erros no texto anterior a evitar (não mencionar nem reproduzir): {defects}
Etapa {b+1} de 3, dois capítulos por etapa. {focus}
{'Contexto já escrito: '+summary+' '+' '.join(prev[-6:])+' Continue, sem reapresentar nem repetir cenas ou argumentos.' if b else ''}
{fig}
Escreva só em português brasileiro fluente, com frases claras e substantivos concretos. Use exemplos explicitamente imaginados, não declare que ocorreram de verdade. Não invente dados, fatos sobre marcas, condições, estatísticas, eventos, regras de produtos ou origem de símbolos. Não aconselhe a jogar, apostar ou movimentar dinheiro. Sem publicidade, fontes, endereços, instruções de trabalho, palavra parágrafo, clichês, expressões como "no contexto brasileiro", "situação brasileira específica", "um caso concreto", "comparação breve", "ilustração de outra obra", "não é X, mas Y". Não use dois pontos ou ponto e vírgula. Corte generalizações. Não use estrangeirismos soltos. Nomes de obras exatamente como escritos.
A resposta deve ter APENAS as seguintes 10 linhas em texto simples{' precedidas de uma linha inicial de resumo em 120 a 175 caracteres sem rótulos' if not b else ''}. Uma linha com ## e subtítulo curto específico, quatro blocos de prosa de 60 a 70 palavras cada separados por quebras de linha, uma linha com ## e outro subtítulo e mais quatro blocos de 60 a 70 palavras. Total de 490 a 550 palavras. Sem listas, sem aspas envolvendo a resposta."""
   fb=''
   for attempt in range(3):
    try:
     raw=text(prompt+fb,1520,.38+attempt*.065)
     lines=[canonical_titles(l.strip().replace('**',''),j)for l in raw.splitlines()if l.strip()]
     summ=''
     if not b:
      if lines[0].startswith('#'):raise ValueError('Comece com o resumo sem rótulo antes do primeiro ##.')
      summ=re.sub('(?i)^(resumo|síntese)[: ]+','',lines.pop(0))
      if not 55<=len(summ)<241:raise ValueError('Resumo de 120 a 160 caracteres na linha inicial.')
     sec=[]
     for l in lines:
      if l.startswith('#'):sec.append(dict(h=l.strip('# '),p=[]))
      elif sec:sec[-1]['p'].append(l)
     if len(sec)!=2 or any(not 3<len(s['h'])<110 for s in sec):raise ValueError('Somente dois subtítulos, cada um iniciando por ##.')
     r=dict(resumo=summ,secoes=sec);ps=body(r);t=' '.join(ps)
     if not 426<=words(t)<740 or not all(20<=words(p)<=150 and p.endswith(('.','?','!','”','"'))for p in ps):raise ValueError('Preciso de oito blocos de 64 palavras em frases completas, total de 515 palavras.')
     if not b and ('brasil'not in t.lower() or not all(g[0]in t for g in j['games'])):raise ValueError('Use literalmente Brasil e os nomes '+names+' na abertura.')
     if not gate(t)or re.search(r'\b(?:parágrafo|capítulo anterior|trecho seguinte|segundo trecho|texto anterior|de quatro blocos)\b',t,re.I):raise ValueError('Use apenas prosa em português, sem ponto e vírgula ou metalinguagem.')
     if not all(t.count(z['title'])==int(z==picture)for z in a):raise ValueError(fig)
     save(fp,r);break
    except Exception as e:fb='\nCorreção indispensável: '+(str(e)[:250] if type(e)==ValueError else 'respeite o formato')
   else:raise ValueError(str(b)+' '+fb[:90])
  if not b:summary=x['resumo']=r['resumo']
  x['secoes']+=r['secoes']
  prev.extend(p[:110]for p in body(r))
 err=issue(x,j)
 if err:raise ValueError(err)
 save(base/'edited'/f'{i}.json',x)
 log.info('ready %s %d',i,words(' '.join(body(x))))
def run(i):
 try:
  build(i)
  x=load(base/'edited'/f'{i}.json')
  f=base/'qa'/f'{i}.json'
  if not f.exists():
   for n in range(2):
    try:save(f,inspect(i,x,True));break
    except Exception:pass
 except Exception as ex:
  err=str(ex)[:150] if type(ex)==ValueError else type(ex).__name__;log.info('hold %d %s',i,err)
  save(base/'failed'/f'{i}.json',dict(reason=err))
if __name__=='__main__':
 (base/'work').mkdir(exist_ok=True)
 with ThreadPoolExecutor(14)as pool:list(pool.map(run,angles))
