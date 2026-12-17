from br_sources import refs
from sample import read
from pathlib import Path
import re,json,sys,concurrent.futures,urllib.request as ur,collections
plan=read('plan.json')
directory=Path('drafts');directory.mkdir(exist_ok=True)
def llm(msg,limit,temp):
 o={'model':'Qwen4-35B-A3B','messages':[{'role':'user','content':msg}],'temperature':temp,'max_tokens':limit,'chat_template_kwargs':{'enable_thinking':False},'response_format':{'type':'json_object'}}
 req=ur.Request('http://192.168.204.206:30000/v1/chat/completions',json.dumps(o).encode(),{'Content-Type':'application/json'})
 return json.loads(json.loads(ur.build_opener(ur.ProxyHandler({})).open(req,timeout=120).read())['choices'][0]['message']['content'])
def facts(v):
 return '\n'.join(refs[k][1]+'. '+refs[k][2] for k in v['refs'])
def make(i):
 v=plan[i];p=directory/f'{i}.json';new=v['new']
 if p.exists():return
 query=v['w']
 goal="""Escreva um artigo independente de 370 a 490 palavras. Faça uma abertura concreta e três seções com subtítulos precisos e dois parágrafos curtos por seção. A pauta é uma instrução editorial. Não mencione a pauta. Retorne {"lead":"abertura","sections":[["subtítulo","parágrafo","parágrafo"],["subtítulo","parágrafo","parágrafo"],["subtítulo","parágrafo","parágrafo"]]}.""" if new else """Escreva uma seção complementar a este artigo, de 105 a 155 palavras em dois parágrafos. Crie um subtítulo natural que responda à pesquisa e cite o jogo quando pertinente, até 80 caracteres. Use o conteúdo da página para escolher um detalhe específico e acrescente uma explicação nova. Não copie a introdução. Retorne {"h":"subtítulo","a":"parágrafo","b":"parágrafo"}."""
 msg=f"""Você é editor brasileiro de uma publicação para adultos sobre leitura crítica das regras de jogos. Escreva em português brasileiro fluente. Entregue somente um objeto JSON simples sem marcação, sem indicações de fonte, sem HTML.
{goal}
Pesquisa do leitor, adapte a ordem e a gramática para soar natural no Brasil: {query}.
Título da página: {v['title']}.
{'Pauta' if new else 'Trecho da página, apenas como contexto'}: {v['context'][:690]}
Use exclusivamente estes fatos verificados para regras específicas, respeitando a edição citada:
{facts(v)}
Se as fontes só explicarem um princípio estatístico, não invente regras do produto. Não atribua a um jogo regras de outro. Não forneça valores de RTP ou índices, percentuais, recomendações de aposta, previsões de ganho, chamadas comerciais, leis, links ou dados históricos. Quando o foco for RTP, explique como ler o retorno teórico em vez de inventar um número. Não sugira que um jogo seja justo ou certificado. Não ensine a ganhar. Não invente formatos de botões ou menus. Use termos brasileiros, sem slogans, sem títulos genéricos e sem introduzir tema alheio. Não use frases como "Imagine que", "Na prática", "Vale lembrar", "Ao analisar" ou "É importante". Evite dois-pontos e ponto e vírgula. Não repita informações do título. Acrescente valor com um exemplo concreto e identificado como hipotético. Perspectiva sugerida: {['um registro incompleto','uma dúvida na comparação','um equívoco de interpretação','um detalhe da tela','uma pergunta de leitor','um exemplo contrastando dois casos','um recorte de vídeo','a diferença entre duas anotações'][i%8]}."""
 for attempt in range(3):
  try:
   a=llm(msg,1600 if new else 630,.50+attempt*.08)
   if new:
    assert len(a['sections'])==3 and all(len(r)==3 for r in a['sections'])
    fields=[a['lead']]+sum(a['sections'],[])
   else:fields=[a[k]for k in ['h','a','b']]
   s=' '.join(fields)
   assert len(s.split())>=(305 if new else 85) and (new or len(s)<1480)
   assert not re.search(r'[<>{}$%\\]|https?://|[\u4e00-\u9fff]|garante lucro|ganho garantido|sempre ganhar|nesta seção complementar',s,re.I)
   p.write_text(json.dumps(a,ensure_ascii=False),'utf8');return
  except Exception as e:
   if attempt==2:print('failed',i,type(e).__name__,str(e)[:65],flush=True)
if __name__=='__main__':
 ids=sorted(range(len(plan)),key=lambda i:not plan[i]['new'])
 with concurrent.futures.ThreadPoolExecutor(6)as pool:
  for i,_ in enumerate(pool.map(make,ids)):
   if i%30==29:print(i+1,flush=True)
 print('ready',len(list(directory.glob('*.json'))),flush=True)
