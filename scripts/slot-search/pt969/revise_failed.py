"""Bounded final edit for incomplete or rejected private drafts. Does not deploy."""
from scale import *
import psutil
redo=R/'reruns';redo.mkdir(exist_ok=True)
def next_edit(j):
 k=j['id'];status=redo/(k+'.json')
 if status.exists() or k in live:return
 try:
  f=path(k,'review')
  fail=path(k+'-write','failed')
  if not f.exists() and not fail.exists():return
  if f.exists() and not load(f)['flags']:return
  why=' / '.join(load(f)['flags'])[:550]if f.exists()else 'Texto incompleto. Desenvolver o tema em seis partes distintas.'
  title=j['topic'].split(': ficha de leitura')[0]
  artinfo=[art[str(n)]['title']+'. '+art[str(n)]['desc']for n in j['art']]
  names=' e '.join(g[0]for g in j['games'])
  note=' / '.join(g[2]for g in j['games'])
  summary=f"""Redija uma pauta de revista brasileira sobre {title}. {context(j)}. A versão anterior foi rejeitada. Problemas que não podem voltar: {why}. Não repita exemplos ou ideias. Os dados de apoio que você pode usar se forem pertinentes são {note}. A segunda e a quinta partes podem incluir uma ilustração de outra obra para comparação (respectivamente {artinfo}). Essas obras não são capturas do assunto do artigo. Não obrigue o texto a virar uma aula de análise visual se o tema é outro. Não invente pesquisas, valores, instruções de aposta, promoções ou assinaturas. Sem citações de documentos. Se não há dados, aborde as lacunas com honestidade. Dê um título específico com estes nomes {names}, uma descrição de 120 caracteres e seis subtítulos com instruções editoriais muito concretas. A primeira parte deve responder à pergunta que o título levanta. A quarta parte deve mostrar um exemplo prático novo. A última parte resolve uma situação específica. Formato obrigatório de OITO LINHAS: título na primeira linha, resumo na segunda e as seis linhas seguintes no formato subtítulo|pergunta e dados concretos. Sem listas, numeração, rótulos ou markdown."""
  for attempt in range(2):
   try:z=[s.strip().replace('**','')for s in text(summary,1100,.28+attempt*.05).splitlines() if s.strip()]
   except ValueError:continue
   if len(z)==8 and all('|'in t for t in z[2:]):break
  else:raise ValueError('brief')
  if not z:raise ValueError('brief')
  x=dict(titulo=z[0],resumo=z[1],secoes=[])
  save(redo/(k+'-brief.json'),z)
  for n,line in enumerate(z[2:]):
   h,_,task=line.partition('|')
   label=art[str(j['art'][int(n==4)])]['title']
   example='Mencione '+label+' no corpo para uma comparação breve baseada nestes dados. '+artinfo[int(n==4)]+' É uma obra diferente. Não transfira objetos ou regras entre obras.' if n in (1,4)else 'Mantenha o assunto no centro. Não mencione nenhum outro produto.'
   msg=f"""Escreva quatro parágrafos de 65 a 75 palavras em português brasileiro natural para a reportagem “{x['titulo']}”. Resumo {x['resumo']}. Desenvolva exclusivamente o seguinte ponto: {h}. {task} {example} {context(j)}
{'Comece pelo caso concreto. Use Brasil em uma situação realista e cite estes títulos por extenso: '+names if n==0 else 'Não recomece a matéria. Evite repetir os exemplos já abordados '+str([s['h'] for s in x['secoes']])}
Sem publicidade, links, conselhos de apostas, afirmações estatísticas, regras não documentadas, valores ou transações, datas, depoimentos inventados ou alusões a quem escreve. Trate hipóteses como exemplos imaginados. Não cite instruções. Não fale sobre o idioma ou a escrita. Evite frases de efeito, comparações forçadas, metalinguagem, jargão, “exercício hipotético”, “obra gráfica independente”, “leitor brasileiro”, “português brasileiro”, “enunciado”. Devolva só os quatro parágrafos de prosa simples separados por linhas em branco. Nada de títulos, subtítulos ou de encerramento genérico. Sem ponto e vírgula."""
   ps=[]
   for attempt in range(2):
    try:t=text(msg,674,.4+attempt*.1)
    except ValueError:continue
    ps=[cleanpt(p)for p in t.splitlines()if p.strip()and not p.startswith('#')]
    if not 3<=len(ps)<=6 or not 195<=words(t)<=360 or not all(gate(p) and 18<=words(p)<=140 for p in ps):continue
    if n in (1,4) and label not in t:continue
    if not n and ('brasil'not in t.lower() or not all(norm(g[0])in norm(t) for g in j['games'])):continue
    break
   else:raise ValueError('section '+str(n+1))
   x['secoes'].append(dict(h=h.strip(),p=ps))
   save(redo/(k+'-part.json'),x)
  t=' '.join(body(x))
  if issue(x,j)or not gate(t):raise ValueError(issue(x,j)or 'language')
  verdict=text(f"""Avalie como editor brasileiro se esta matéria responde diretamente à dúvida original {title}, sem repetição nem conteúdo promocional ou fatos inventados. A primeira e a segunda ilustrações são comparações com outras obras {artinfo}. Ignore hipóteses sinalizadas e avalie o que se afirma como fato. Diga apenas OK se estiver adequada ou explique o erro principal em 35 palavras.\n{t}""",220,.09)
  save(status,dict(result='review' if verdict.strip('.! ').upper()=='OK' else 'hold',note=verdict[:360],words=words(t)))
  log.info('revised %s %s',k,words(t))
 except Exception as ex:
  save(status,dict(result='hold',note=str(ex)[:36]if type(ex)==ValueError else type(ex).__name__))
  log.info('hold %s %s',k,type(ex).__name__)
if __name__=='__main__':
 pid=int(Path('scale.pid').read_text().strip())
 for _ in range(340):
  try:running=any('scale.py'in t for t in psutil.Process(pid).cmdline())
  except psutil.NoSuchProcess:running=False
  options=[j for j in jobs if j['id']not in live and not (redo/(j['id']+'.json')).exists() and (path(j['id'],'review').exists() or path(j['id']+'-write','failed').exists())]
  options.sort(key=lambda j:(not path(j['id']+'-write','failed').exists(),j['rank'],j['id']))
  with ThreadPoolExecutor(3)as pool:list(pool.map(next_edit,options))
  if not running:break
  time.sleep(25)
