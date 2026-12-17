from br_write import *
def review(i):
 v=plan[i];p=directory/f'{i}.json'
 if not p.exists():return
 dest=Path('edited')/p.name
 if dest.exists():return
 obj=read(p)
 msg=f"""Revise em português brasileiro o texto que segue. Devolva o objeto JSON completo mantendo o mesmo formato e campos. Faça uma revisão crítica. Retire testemunhos inventados, dados ou regras sem apoio nas notas, promessas, generalizações sobre o público, erros de contas, e termos em inglês que tenham tradução direta. Não extrapole os fatos para outras versões. Substitua a fala de supostos leitores por exemplo claramente hipotético, sem alegar contato real. Não apresente o funcionamento de um produto como conhecido se as notas só trouxerem conceitos estatísticos. Não introduza jogo estranho ao contexto. Escreva de forma direta e econômica. Troque aberturas repetitivas como "um leitor", "um exemplo hipotético", "imagine", "muitos jogadores" por um caso concreto no condicional. Evite as palavras 'garante' e 'aposta segura'. Não use HTML, porcentagens, dinheiro, ponto e vírgula, dois pontos, citações diretas ou links. Preserve a extensão de {'330 a 460 palavras, uma abertura e três seções de dois parágrafos cada' if v['new'] else '100 a 145 palavras, dois parágrafos, com subtítulo específico que inclua o assunto da pesquisa com ortografia natural'}. Não comente o processo.
Pesquisa: {v['w']}
Assunto do artigo: {v['title']}
Notas confirmadas: {facts(v)}
Conteúdo a revisar: {json.dumps(obj,ensure_ascii=False)}"""
 for n in range(2):
  try:
   a=llm(msg,1750 if v['new'] else 570,.26+n*.11)
   if v['new']:
    assert len(a['sections'])==3 and all(len(s)==3 for s in a['sections'])
    raw=[a['lead']]+sum(a['sections'],[])
   else:raw=[a['h'],a['a'],a['b']]
   s=' '.join(raw)
   assert len(s.split())>=(280 if v['new'] else 72) and (v['new'] or len(s)<1450)
   assert not re.search(r'[<>{}$%\\]|https?://|[\u4e00-\u9fff]|nos escreveu|nos enviou|recebemos uma|garante lucro|ganho garantido|sempre ganhar',s,re.I)
   dest.write_text(json.dumps(a,ensure_ascii=False),'utf8');return
  except Exception as e:
   if n:print('failed',i,type(e).__name__,flush=True)
if __name__=='__main__':
 Path('edited').mkdir(exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(6)as pool:
  list(pool.map(review,sorted(range(len(plan)),key=lambda i:not plan[i]['new'])))
 print(len(list(Path('edited').glob('*.json'))))
