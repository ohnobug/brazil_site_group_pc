"""Continuous local-only editorial pipeline. Resume by article ID. No production APIs."""
from draft import *
from long import parse
from rewrite import text,check
from plan import P,load,pin
from workshop import scrub
import csv,datetime,logging,queue,html
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
R=Path('scaled')
R.mkdir(exist_ok=True)
for folder in ['parts','drafts','review','failed','read','passed','approved','revisions']:
 (R/folder).mkdir(exist_ok=True)
live={}
for file in ['batch.json','second.json']:
 for d,rows in load(P/file).items():
  for t,x in rows.items():
   checks=[Path('public2')/(d.split('.')[0]+'-'+x['id']+'-'+str(w)+'.json') for w in [390,1366]]
   assert all(f.is_file() and load(f)['ok'] and load(f)['digest']==x['digest'] for f in checks)
   live[x['id']]=x
assert len(jobs)==len({j['id'] for j in jobs})==len({(j['site'],j['path'])for j in jobs})==969
assert len(live)==10
def verified_public(folder,d,x):
 for w in (390,1366):
  f=Path(folder)/(d.split('.')[0]+'-'+x['id']+'-'+str(w)+'.json')
  try:a=load(f)
  except (FileNotFoundError,json.JSONDecodeError):return False
  if not a.get('ok') or a.get('digest')!=x['digest']:return False
 return True
def refresh_public():
 for file,folder in [('third.json','public3'),('fourth.json','public4'),('fifth.json','public5'),('sixth.json','public6'),('seventh.json','public7'),('eighth.json','public8'),('ninth.json','public9'),('tenth.json','public10'),('eleventh.json','public11'),('twelfth.json','public12'),('thirteenth.json','public13'),('fourteenth.json','public14'),('fifteenth.json','public15'),('sixteenth.json','public16'),('seventeenth.json','public17'),('eighteenth.json','public18'),('nineteenth.json','public19'),('twentieth.json','public20'),('twentyfirst.json','public21'),('twentysecond.json','public22'),('twentythird.json','public23'),('twentyfourth.json','public24'),('twentyfifth.json','public25'),('twentysixth.json','public26'),('twentyseventh.json','public27')]:
  for d,rows in load(P/file).items():
   for t,x in rows.items():
    if verified_public(folder,d,x):live[x['id']]=x
    else:live.pop(x['id'],None)
refresh_public()
lookup={j['id']:j for j in jobs}
logging.basicConfig(format='%(asctime)s %(message)s',level=logging.INFO)
log=logging.getLogger('scale')
start=time.monotonic()
work=queue.Queue()
guard=threading.Lock()
inflight=set()
def path(k,kind):return R/kind/(k+'.json')
def getdraft(k):
 return next((p for p in [path(k,'drafts'),drafts/(k+'.json'),drafts/(k+'-audit.json'),Path('edits2')/(k+'.json'),Path('repairs')/(k+'.json')] if p.exists()),None)
def original(f):
 a=load(f)
 return a.get('revision',a)
def prior(j):
 k=j['id']
 for p in [Path('edits2')/(k+'.json'),Path('repairs')/(k+'.json')]:
  if p.exists():return load(p)['revision']
 return original(getdraft(k))
def context(j):
 t=j['path']
 policies=[
 ('atalho','Um atalho é um acesso a um destino, por exemplo um ícone que abre uma página. Não é uma captura de tela, arquivo de imagem nem cópia offline. Explique a diferença em relação a favorito e aplicativo sem supor menus do aparelho.'),
 ('novembro|outubro|dezembro|boletim|resumo-|lancamentos','A data é a referência de um arquivo editorial, não a data de estreia de algum produto. Fale da leitura de um acervo daquele período. Não crie notícias, datas de lançamento, acontecimentos, atribuições ou listas de campeões.'),
 ('historia|curiosidades|tematica|tema-','Trate do tema artístico, da leitura cultural e dos nomes. Não há cronologia documentada. Não substitua o tema por interpretação de números, regras ou prêmios.'),
 ('gratis-demo|demonstracao|treino|demo-gratis','O termo demonstração remete a uma apresentação ou simulação. Não presuma que a versão em questão a ofereça, que use certas condições ou que replique resultados.'),
 ('wild-|respin|cascata|formas-de-combinacao|simbolos|megaways','Comece com a definição simples do termo e seus limites. Separe usos comuns e mudanças possíveis entre edições. Nada sobre pagamentos, valores ou regras não verificadas.'),
 ('rtp|volatilidade|frequencia|probabilidade','RTP é uma proporção teórica agregada. Volatilidade trata da dispersão. Uma média não determina um resultado individual e uma amostra menor não garante erro maior. Não há dados desta versão. Não invente medidas, cálculos, prêmios ou probabilidades.'),
 ('jackpot|teto|maximo','Comece pela distinção entre o nome do prêmio, um limite nominal e o valor efetivo. Não invente valores, probabilidades ou garantias.'),
 ('pix|deposit|saque|identidade|cpf','Trate da leitura de registros, privacidade e diferença entre um pedido, um aviso e uma confirmação documentada. Nada de instruções de movimentação de dinheiro, orientações financeiras, regras bancárias, prazos ou procedimentos de plataforma.'),
 ('colecao|catalogo|hall|lobby|favoritos|busca','Diferencie o catálogo, os filtros e os dados de uma ficha individual. Use os termos do assunto para mostrar o que conta como evidência. Nada de listas inventadas, indicações de uso ou instruções para jogar.'),
 ('banca|premio|ganho|saque|deposit|recarga|saldo|aposta|cashback|ofert|bonus|benefici|promoc|pix|cpf|vip|comprovante|rollover|valendo','Diferencie promessa e condição verificável, texto de botão e confirmação. Alerte contra capturas recortadas. Não dê instruções financeiras, operacionais, de cadastro ou acesso.'),
 ('rtp|volatilidade|frequencia|taxa|probabilidade|ranking|oficia|numero','Trate da leitura crítica do indicador. Distingua média de resultado individual, período, versão, origem e ausência de dados. Sem estimativas, números, previsões ou recomendações.'),
 ('estudio|provedor|pragmatic|soft|spribe|gaming|tada','Trate de autoria, créditos, edição e nome completo. Não associe empresa a título sem fonte, separe título, catálogo, autoria e publicação.'),
 ('celular|iphone|android|mobile|atalho|aplicativo|app|acesso','Descreva opções de leitura em tela pequena e as limitações de capturas em diferentes orientações. Sem links, instalação ou menus inventados.'),
 ('duracao|pausa|tempo|limite|mito|dicas','Explique como distinguir uma impressão de uma evidência. Uma pausa ou um trecho curto muda a percepção. Sem conselhos de jogo.'),
 ('traduc|termos|gloss|o-que|significa','Explique o termo em português brasileiro com um contraste entre duas frases cotidianas e um uso ambíguo.'),
 ('como-jogar|iniciante|recurso|mecanica|giros|bonus|funciona','Responda com leitura crítica de elementos visuais, o que precisa constar na documentação para esclarecer um termo. Não ensinar a jogar, apostar ou resgatar.')]
 return next((a for q,a in policies if re.search(q,t)),'Responda à dúvida do título com exemplos verificáveis e limites da interpretação. Compare se houver dois nomes. Nenhuma alegação de popularidade sem evidência.')
def cleanpt(p):
 p=scrub(p).replace('*','')
 return re.sub(r'\s+',' ',p).strip()
def gate(s):
 return (clean(s) and not re.search(r"(?i)https?://|[<>#*;\[\]{}]|(\w{4,})\1\1|\b(?:whatsoever|someone|specifically|despite|alone|thereinha|recognoscíveis|dependiendo|exclusively|naturally|segundo o enunciado|clique aqui|apostar agora|jogue agora|ganho garantido|instruções fornecidas|obra gráfica independente|exercício hipotético|material fornecido|parágrafo|briefing|prompt|leitor brasileiro|inteligência artificial|telemóvel|ecrã|ficheiro|utilizador)\b|\b\w{31,}",s))
def draftone(j):
 from outline import produce
 k=j['id']
 if getdraft(k):return
 x=produce(j,context(j))
 save(path(k,'drafts'),x)
 log.info('created %s %s',k,words(' '.join(body(x))))
def reviewone(j):
 k=j['id'];audit=path(k,'review')
 if audit.exists():return
 x=prior(j)
 for s in x['secoes']:s['p']=[cleanpt(p)for p in s['p']]
 a=[art[str(n)]['title']+' — '+art[str(n)]['desc']for n in j['art']]
 txt=' '.join(body(x))
 if not 55<=len(x['resumo'])<=225 or x['titulo']==j['topic'] or x['titulo'].endswith('guias'):
  try:
   meta=text('Escreva um título natural em português brasileiro de até 85 caracteres e um resumo específico de 95 a 150 caracteres. Mantenha o assunto original '+j['topic']+' e os nomes próprios. Sem promoção nem aspas. Exatamente duas linhas sem rótulos. Trecho: '+txt[:630],157,.36).splitlines()
   meta=[s.strip() for s in meta if s.strip()]
   if len(meta)==2 and all(gate(s) for s in meta) and 14<len(meta[0])<98 and 55<len(meta[1])<211 and all(norm(g[0])in norm(meta[0])for g in j['games']):x.update(titulo=meta[0],resumo=meta[1])
  except ValueError:pass
 for n,s in enumerate(x['secoes']):
  bad=any(not gate(p)for p in s['p']) or ('brasil'not in txt.lower() and not n)
  if not bad:continue
  src=' '.join(s['p'])
  prompt=f"""Reescreva em português natural do Brasil a passagem abaixo conservando seu assunto e os nomes de obras. O artigo é sobre {j['topic']}. {context(j)} Corrija palavras estrangeiras soltas, repetições, erros, alegações sem base e frases incompletas. Retire “exercício hipotético” e “obra gráfica independente”. Evite generalizar. Não invente fatos. Sem links, anúncios ou orientações de apostas. Referências para checar imagens de outros projetos (não adicionar outras): {a}. {'Inclua um exemplo concreto no Brasil.' if n==0 else ''} Escreva só 4 parágrafos de cerca de 70 palavras separados por linhas em branco, sem subtítulo.\n{src}"""
  try:
   lines=[cleanpt(l)for l in text(prompt,800,.37).splitlines() if l.strip()]
   if (3<=len(lines)<=5 and 190<=words(' '.join(lines))<=408 and all(gate(v) and 22<=words(v)<=135 for v in lines)
       and all(art[str(y)]['title']not in src or art[str(y)]['title']in ' '.join(lines) for y in j['art'])):s['p']=lines
  except ValueError:pass
 txt=' '.join(body(x))
 flags=[v for v in [issue(x,j)]if v]
 if not gate(txt+' '+x['titulo']+' '+x['resumo']):flags.append('language')
 if not all(art[str(k)]['title'] in txt for k in j['art']):flags.append('alt')
 if any(not norm(g[0])in norm(txt[:2550]) for g in j['games']):flags.append('focus')
 if len(set(norm(s['h'])for s in x['secoes']))!=len(x['secoes']):flags.append('headings')
 if not flags:
  msg=f"""Revise esta matéria em português brasileiro. Tema original {j['topic']}. Verifique se responde à questão do título, se há repetições, alegações falsas ou trechos que parecem instruções do autor, mistura de idiomas ou propaganda. Estas são ilustrações de outros projetos: {a}. Verifique se foram atribuídas corretamente. Responda APENAS OK se satisfatório ou liste até três erros concretos em 60 palavras.\n{txt}"""
  try:
   verdict=text(msg,300,.08)
   if not re.fullmatch(r'(?i)\s*(?:\*\*|__)?OK(?:\*\*|__)?[.!]?\s*',verdict):flags.append(verdict[:550])
  except ValueError:flags.append('review-incomplete')
 save(path(k,'revisions'),x)
 save(audit,dict(flags=flags,words=words(txt),digest=hashlib.sha256(txt.encode()).hexdigest()))
 log.info('reviewed %s issues=%d',k,len(flags))
def runjob(j,stage):
 k=j['id']
 try:
  if stage=='write':
   draftone(j)
   if getdraft(k):work.put(j)
  else:reviewone(j)
 except Exception as ex:
  log.warning('held %s %s %s',stage,k,str(ex)[:55] if type(ex)==ValueError else type(ex).__name__)
  save(path(k+'-'+stage,'failed'),dict(reason=str(ex)[:55] if type(ex)==ValueError else type(ex).__name__,stage=stage))
def writer(j):
 k=j['id']
 with guard:inflight.add(k)
 try:runjob(j,'write')
 finally:
  with guard:inflight.discard(k)
def proofreader():
 while True:
  j=work.get()
  try:
   if j is None:return
   runjob(j,'read')
  finally:work.task_done()
def run():
 todo=[]
 for j in jobs:
  k=j['id']
  if k in live or path(k,'review').exists():continue
  if path(k+'-write','failed').exists() and not getdraft(k):continue
  if getdraft(k):work.put(j)
  else:todo.append(j)
 log.info('queued %d for writing %d for review %d live',len(todo),work.qsize(),len(live))
 # Preserve priority and allow resumable outlines to finish.
 todo.sort(key=lambda j:(not (Path('parts')/(j['id']+'-0.json')).exists(),j['rank'],j['id']))
 with ThreadPoolExecutor(4)as edits,ThreadPoolExecutor(12)as writers:
  readers=[edits.submit(proofreader)for n in range(4)]
  list(writers.map(writer,todo))
  for _ in readers:work.put(None)
  for r in readers:r.result()
 log.info('queue exhausted')
if __name__=='__main__':run()
