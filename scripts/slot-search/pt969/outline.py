"""Plan each unpublished story once. Persist article-specific sections before combining them."""
from draft import *
from long import parse
from rewrite import text
from plan import load
from workshop import scrub
folder=Path('scaled/outlines')
folder.mkdir(parents=True,exist_ok=True)
def short(s):
 return re.sub(r'\s+',' ',scrub(s).replace('*','')).strip()
def good(s):
 return clean(s) and not re.search(r'(?i)[<>#*;{}\[\]]|\b(?:briefing|prompt|neste artigo|nesta seção|leitor brasileiro|instruções fornecidas|material fornecido|exercício hipotético|obra gráfica independente|aposte agora|clique aqui|jogue agora|eu não posso|parágrafo|telemóvel|ecrã|ficheiro|utilizador|conclusão geral|ganho garantido)\b',s)
def canonical_titles(s,j):
 # Correct only punctuation inside a complete, catalogued name.
 for name in [g[0]for g in j['games']]+[art[str(z)]['title']for z in j['art']]:
  if '’' in name or "'" in name:
   bits=re.split("['’]",name)
   pattern=r"(?<!\w)"+"['’]".join(map(re.escape,bits))+r"(?!\w)"
   s=re.sub(pattern,lambda m:name,s)
 return s
def constraints(j):
 return """Português do Brasil. Sem referências inventadas, números comerciais, regras atribuídas a uma versão sem prova, conselhos de aposta, cadastro, transferência, instalação ou promoção. Sem links. Não use modelos de redação, nem comandos para o leitor, listas, roteiro de aula, palavras em inglês fora de nomes próprios ou dos termos explicados. Sem ponto e vírgula."""
def outline(j,policy,diagnosis=''):
 names=[g[0]for g in j['games']]
 topic=j['topic'].split(': ficha de leitura')[0]
 info=' / '.join(g[2]for g in j['games']) if j['rank']<3 else ''
 titles=[art[str(n)]['title']for n in j['art']]
 tone=dict(trevopg777='uma ambiguidade de linguagem',luapg777='como reconhecer uma referência',ritmo777='o que muda ao longo do tempo',nexopg='o que se vê na tela',vivapg777='clareza para quem ouve em vez de ler')[j['site'].split('.')[0]]
 notes=f"""Planeje uma matéria jornalística de serviço de interesse no Brasil. Assunto específico: {topic}. Nomes essenciais: {', '.join(names) or topic}. {policy} {constraints(j)}
Pistas opcionais, nunca copiar: {info}. Preserve a questão original. Exemplos com interfaces ou mecânicas devem ser hipotéticos. Não suponha o que há na tela de determinado produto. Não faça uma reportagem sobre capturas de tela para outro assunto. Possível ponto de vista, só quando relevante: {tone}. Se o título antigo é genérico, responda a uma pergunta mais precisa e útil sobre o mesmo assunto. Se uma alegação não pode ser verificada, escolha um ângulo honesto, explique o conceito de forma útil e não repita ressalvas. Nunca invente propriedades de produtos. Cada parte deve acrescentar uma ideia nova. Não planeje análises de imagens só para preencher espaço. Não use os nomes das ilustrações auxiliares {titles} no plano.
{('Falhas da redação anterior para evitar: '+diagnosis[:320])if diagnosis else ''}
Exatamente OITO linhas sem numeração nem rótulos. Linha um título com os nomes essenciais, com até 94 caracteres. Linha dois resumo de 105 a 165 caracteres. Nas próximas seis linhas, um subtítulo concreto seguido de | e do argumento exclusivo daquele trecho em uma frase. Responda à pergunta na primeira linha de argumento. Não repita exemplos nem escreva conclusão genérica. Não escreva a reportagem."""
 for n in range(3):
  try:raw=text(notes,1080,.35+.08*n)
  except ValueError:continue
  a=[canonical_titles(short(l.lstrip('# ')),j)for l in raw.splitlines()if l.strip()]
  if len(a)!=8 or not 12<len(a[0])<=115 or not 55<=len(a[1])<=240:continue
  if not all('|'in v and 4<len(v.split('|')[0].strip())<=108 for v in a[2:]):continue
  if not all(v.casefold() in a[0].casefold()for v in names) or not good(' '.join(a[:2])):continue
  if re.match('(?i)^(título|resumo|linha)[: ]',a[0])or a[1].lower().startswith('resumo:'):continue
  return a
 raise ValueError('outline')
def produce(j,policy,diagnosis='',bucket=folder):
 k=j['id']
 a=[art[str(z)]for z in j['art']]
 names=[g[0]for g in j['games']]
 version=hashlib.sha256(json.dumps(['v2',j,a,policy,diagnosis],sort_keys=True).encode()).hexdigest()[:9]
 f=bucket/(k+'-'+version)
 def part(n):return Path(str(f)+'-'+str(n)+'.json')
 if not part('plan').exists():save(part('plan'),outline(j,policy,diagnosis))
 plan=load(part('plan'))
 x=dict(titulo=plan[0],resumo=plan[1],secoes=[])
 used=[]
 for n in range(3):
  lines=plan[2+2*n:4+2*n]
  labels=[t.partition('|')[0].strip() for t in lines]
  which=0 if n==0 else 1 if n==2 else None
  if which is None:picture='Não mencione outras obras, ilustrações auxiliares ou capas.'
  else:
   p=a[which]
   picture=f"""Somente em um parágrafo da {'segunda' if n==0 else 'primeira'} parte, mencione por extenso {p['title']} exatamente uma vez. É ilustração de OUTRA obra, não é uma captura do tema. Por uma comparação breve e bem ligada à questão, use um único detalhe visível desta descrição: {p['desc']} Não copie a descrição. Nunca atribua regras, intenção ou outros objetos à imagem."""
  focus=('Responda logo na primeira frase. Use Brasil uma vez dentro de uma situação brasileira específica. Trate por extenso no primeiro trecho estes nomes: '+(', '.join(names)or j['topic']) if not n else
         'Continue sem apresentar novamente o assunto. Não repita exemplos, termos já explicados ou a abertura. Trechos anteriores para não duplicar: '+ ' | '.join(t[:105]for t in used))
  msg=f"""Escreva dois trechos consecutivos da matéria “{x['titulo']}”. {x['resumo']} {policy}
{focus}
Os dois pontos a desenvolver, cada um com quatro parágrafos de 64 a 78 palavras, são:
{chr(10).join(lines)}
{picture}
{constraints(j)} O texto tem de ser útil mesmo sem as ilustrações. Mostre com um caso concreto o sentido de uma palavra ou uma situação de dúvida. Não faça afirmações sobre o comportamento da população. Não invente condições, números, quantias, quantidades de créditos ou exemplos de pagamento, nem descreva o conteúdo de uma versão que não esteja documentada. Não crie exercícios com papel ou testes de redação. Evite “imagine”, “em resumo”, “por fim”, “a diferença é simples”. Evite travessão. Nada de rótulos de edição.
Devolva apenas ## {labels[0]}, em linha própria, quatro parágrafos separados por linha em branco, depois ## {labels[1]} e mais quatro parágrafos, entre 490 e 620 palavras ao todo."""
  if not part(n).exists():
   feedback=''
   for attempt in range(3):
    try:r=parse(text(msg+feedback,1480,.37+attempt*.09))
    except ValueError:continue
    if len(r)!=2:continue
    for h,s in zip(labels,r):
     s['h']=h;s['p']=[canonical_titles(short(l),j)for l in s['p']]
    ps=body(dict(secoes=r));t=' '.join(ps)
    if not 435<=words(t)<=780 or not all(19<=words(l)<=165 and l.endswith(('.','?','!','”','"','»'))for l in ps):
     feedback='\nAjuste a extensão para oito parágrafos completos de 70 palavras cada.';continue
    if not good(t):continue
    if not n and ('brasil'not in t.lower()or not all(v.casefold() in t[:2200].casefold() for v in names)):
     feedback='\nInclua o nome Brasil literalmente e os nomes do tema no início.';continue
    if any(t.count(b['title'])!=int(q==which) for q,b in enumerate(a)):
     feedback='\nRespeite a quantidade de menções indicada para a ilustração.';continue
    if any(norm(l)in {norm(z)for z in used}for l in ps):continue
    save(part(n),r);break
   else:raise ValueError('section '+str(n+1))
  r=load(part(n));used.extend(body(dict(secoes=r)));x['secoes'].extend(r)
 why=issue(x,j)
 if why:raise ValueError(why)
 return x
