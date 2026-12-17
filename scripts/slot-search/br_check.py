from br_write import *
def article(i):
 p=Path('edited')/f'{i}.json'
 return read(p if p.exists() else Path('drafts')/p.name)
def check(i):
 a=article(i);v=plan[i];p=Path('review')/f'{i}.json'
 if p.exists():return
 msg=f"""Audite o texto a seguir em português. Anote apenas erros concretos, tais como regras inventadas, versão errada, cálculos errados, afirmações não sustentadas sobre o jogador, frequência ou regras técnicas, bem como trechos sem sentido. Não exija citação se o texto explicar o conceito geral. Exemplos hipotéticos claros são aceitos. Não precisa haver todos os detalhes das notas. Atenção aos desenhos e a eventos que não têm suporte na fonte. Uma queda não é um novo giro. Para Sugar Rush não é necessário repetir o mesmo símbolo na posição marcada. Não atribua um pagamento automático a um multiplicador. Use o seguinte formato JSON, listando apenas as frases que é preciso corrigir, copie cada uma exatamente como no original, pode excluir uma frase com uma substituição vazia. Máximo 4 correções. Não reescreva todo o artigo. Se adequado responda {{"fixes":[]}}. Formato {{"fixes":[["frase errada","nova frase"]]}}.
Referência: {facts(v)}.
Tema: {v['title']}.
Texto: {json.dumps(a,ensure_ascii=False)}"""
 try:
  o=llm(msg,750,.1)
  p.write_text(json.dumps(o,ensure_ascii=False),'utf8')
 except Exception as e:print('error',i,type(e).__name__,flush=True)
if __name__=='__main__':
 Path('review').mkdir(exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(6)as pool:list(pool.map(check,range(len(plan))))
 print(len(list(Path('review').glob('*.json'))))
