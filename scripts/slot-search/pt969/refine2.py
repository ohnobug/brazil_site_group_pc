from rewrite import *
out=Path('pass2');out.mkdir(exist_ok=True)
paths=load(P/'sections.json')
def gen(i,n):
 j=jobs[i];h,brief=paths[str(i)][n];game=j['games'][0][0]
 label=art[str(j['art'][n//3])]['title']if n in (1,3) else game
 context='Use esta imagem como exemplo isolado. Não a confunda com outra capa nem invente outros detalhes. Inclua o título exato '+label+' no primeiro parágrafo.' if n in (1,3) else 'Não mencione outras obras, marcas ou produtos. Não invente dados do jogo.'
 msg=f"""Escreva um trecho da matéria “{angles[i][0]}”. Subtítulo desta parte: “{h}”. Escreva APENAS o trecho a seguir em português do Brasil. {brief}
{context} {'Inclua uma referência natural ao Brasil sem generalizações.' if n==0 else 'Não mencione o país nem o idioma do texto.'}
Escreva como um brasileiro experiente em explicar detalhes de uma imagem a amigos. Use exemplos simples, frases de tamanho variado e verbos concretos. Não use linguagem acadêmica, metáforas ou frases de efeito. Não invente experiências pessoais, mecânicas, fatos, regras ou dados de produtos. Sem publicidade, recomendações de jogo nem instruções de apostas. Não cite instruções nem use as palavras “leitor”, “obra gráfica independente”, “tarefa”, “roteiro”, “hipotético”, “artigo”, “seção”, “parágrafo”, “ilustra a importância”, “funciona como”, “não é X, é Y”. Sem ponto e vírgula. Sem conclusão. Cada frase faz a cena avançar. Nada de digressões, listas ou subtítulos. Escreva quatro parágrafos de 63 a 75 palavras cada, separados por linhas em branco."""
 for a in range(4):
  try:
   z=text(msg,700,.28+a*.07)
   ps=[x.strip() for x in z.splitlines()if x.strip() and not x.startswith('#')]
   if len(ps)<3 or len(ps)>5 or not 207<=words(z)<=346 or not check(z) or not all(20<=words(p)<129 and p[-1]in '.!?”"»'for p in ps):continue
   if n in (1,3)and label not in ps[0]:continue
   if not n and ('brasil' not in z.lower() or game not in z):continue
   if re.search(r'(?i)\b(?:eu|minha experiência|imagens fornecidas|aposta|cassino|jogo de azar|prêmio|dados fornecidos)\b',z):continue
   return dict(h=h,p=ps)
  except ValueError:pass
def task(z):
 i,n=z
 f=out/f'{i}-{n}.json'
 if f.exists():return
 x=gen(i,n)
 if x:save(f,x)
 log.info('pass2 %d %d %d',i,n,words(' '.join(x['p'])) if x else 0)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(5)as pool:list(pool.map(task,[(int(i),n)for i in paths for n in range(6)]))
