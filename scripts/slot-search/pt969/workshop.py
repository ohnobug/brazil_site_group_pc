"""Generate and review private editorial candidates. This stage has no publishing privileges."""
from long import *
from review import examine
from plan import load,P
import unicodedata,logging
angles={int(k):v for k,v in load(P/'angles2.json').items()}
base=Path('workshop');base.mkdir(exist_ok=True)
def paras(x):
 return ' '.join(body(x))
def section_prompt(j,i,plan,first,attempt):
 a=art[str(j['art'][i])]
 obs=a['title']+'. '+a['desc']
 terms=' / '.join(g[0] for g in j['games'])
 past='\n'.join(q['h']+' · '+q['p'][0][:105] for q in first)
 orient='Abra com a cena indicada, sem introdução geral. Termine com uma observação aberta.' if not i else 'Continue a matéria. Termine com uma situação concreta sem lição de moral. Não repita as seções anteriores '+past
 return f"""Escreva a metade de uma reportagem de revista brasileira de cultura visual para quem procura {terms}. Nome da matéria: {plan[0]}. {plan[1]}
Escreva exatamente três seções nesta ordem, cada uma com um subtítulo simples e quatro parágrafos desenvolvidos de cerca de 70 palavras. Meta de 820 palavras somadas, em português brasileiro natural. {orient}
Roteiro (seções separadas por /): {plan[2+i]}
Dados visuais da ilustração independente para a SEGUNDA seção desta metade: {obs}
Use o nome exato {a['title']} logo no primeiro parágrafo da segunda seção. Só descreva o que está nos dados. Não confunda as capas de obras diferentes. Mencione {terms} no corpo logo na primeira seção. Trate exemplos inventados como hipóteses. Não afirme fatos externos ou mecânicas. Nenhum conselho, promessa, propaganda ou convite para apostar. Nenhum link.
Converse com o leitor. Use verbos simples e concretos, humor leve, frases curtas e detalhes do cotidiano no Brasil. {'Inclua naturalmente Brasil ou português do Brasil UMA vez no exemplo sem falar de redação.' if not i else 'Não explique as escolhas de idioma.'} Evite fórmulas como 'a semelhança verificável', 'um exercício hipotético', 'a obra gráfica', 'a diferença fundamental', 'fornecido', 'aqui entra', 'esse tipo de', comparações forçadas, oposições repetitivas, teoria abstrata, repetições e clichês. Confirme que cada parágrafo avance a história. Não explique nem mencione o roteiro, a tarefa ou o processo de redação.
Comece por ## seguido do primeiro subtítulo. Use apenas ## no início de cada subtítulo e parágrafos em linhas separadas. Nada de travessões de lista, notas, markdown adicional, dois-pontos ou ponto e vírgula. {'Alongue as cenas com detalhes cotidianos. Cada seção precisa de quatro parágrafos completos.' if attempt else ''}"""
def scrub(s):
 return re.sub(r';\s+([a-zà-ú])',lambda m:'. '+m[1].upper(),s.replace('**','').strip())
def produce(i):
 j=jobs[i];plan=angles[i]
 out=base/(str(i)+'.json')
 if out.exists():return
 x=dict(titulo=plan[0],resumo=plan[1],secoes=[])
 for h in [0,1]:
  half=base/(str(i)+'-'+str(h)+'.json')
  if not half.exists():
   for n in range(4):
    try:
     t=textcall(section_prompt(j,h,plan,x['secoes'],n))
     sec=parse(scrub(t));z={'secoes':sec}
     ps=body(z);txt=paras(z)
     ok=(len(sec)==3 and all(2<=len(s['p'])<=6 for s in sec)
         and all(15<=words(p)<175 for p in ps)
         and clean(txt) and 510<=words(txt)<=1140 and (not h or words(txt)+words(paras(x))>=1250)
         and art[str(j['art'][h])]['title'] in txt and (h or ('brasil' in txt.lower() and all(norm(g[0]) in norm(txt) for g in j['games']))))
     print(i,h,n,words(txt),bool(ok),flush=True)
     if ok:save(half,sec);break
     save(base/(f'trial-{i}-{h}-{n}.json'),sec)
    except ValueError:continue
  if not half.exists():return
  x['secoes']+=load(half)
 save(out,x)
 print('draft',i,issue(x,j),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(6)as pool:list(pool.map(produce,angles))
