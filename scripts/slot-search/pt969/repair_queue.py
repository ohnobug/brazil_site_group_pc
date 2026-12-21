"""Repair saved drafts and retry incomplete work. This bounded task never contacts any public site."""
from rewrite import text,check,log
from long import *
from plan import P,load
from workshop import angles,scrub
import psutil
root=Path("edits2");root.mkdir(exist_ok=True)
published={v['id']for name in ['batch.json','second.json'] if (P/name).exists()for site in load(P/name).values()for v in site.values()}
tickets=Path('reviews')
def revision(j,x):
 review=tickets/(j['id']+'.json')
 flaws=load(review).get('falhas',[])if review.exists()else []
 flags={}
 ps=[scrub(p)for p in body(x)]
 for item in flaws:
  if type(item)!=list or len(item)!=2 or type(item[0])!=int or type(item[1])!=str:continue
  if 0<=item[0]<len(ps):flags[item[0]]=item[1][:135]
 for n,p in enumerate(ps):
  if not check(p) or words(p)>130 or p[-1]not in '.?!"”»':flags[n]='Reescreva em linguagem natural e retire erros, repetição ou texto incompleto.'
 if not flags and not issue(x,j):return x
 info=[art[str(k)]['title']+'. '+art[str(k)]['desc']for k in j['art']]
 meta=not 55<=len(x['resumo'])<=215 or x['resumo']==ps[0]or x['resumo'].endswith('…') or j['rank']>1
 idx=sorted(flags,key=lambda n:(check(ps[n]),n))[:12]
 for a in range(0,max(1,len(idx)),4):
  current=idx[a:a+4]
  blocks='\n'.join(str(n)+' | '+p[:(650 if n in current else 95)] for n,p in enumerate(ps))
  msg=f"""Revise com rigor uma matéria de cultura visual em português do Brasil sobre {j['topic']}. Este é um texto independente sem publicidade. Informações verificadas das duas ilustrações de outras obras: {info}. Não transfira detalhes das ilustrações ao tema principal. Não invente leis, dados, recursos, depoimentos ou regras. Evite instruções de jogo ou operações financeiras. Confira as suspeitas abaixo e corrija só os parágrafos indicados. Trate situações criadas como hipóteses. Use linguagem brasileira natural. Tire repetições, generalizações e observações sobre a redação. Evite jargão. Cada substituição terá cerca de 75 palavras em um único parágrafo. Preserve os nomes das obras e o assunto. Não inclua links, propaganda ou justificativa. Cada linha deve começar com o número original, uma barra vertical e o novo parágrafo. {'Primeira linha RESUMO|seguida por uma frase de 95 a 145 caracteres que responda à dúvida do título.' if meta and not a else ''} Não use ponto e vírgula.
Suspeitas editoriais a verificar: {[(n,flags[n])for n in current]}.
Contexto da matéria (textos abreviados, os números não fazem parte da publicação):\n{blocks}"""
  try:answer=text(msg,1430,.26)
  except ValueError:continue
  for line in answer.splitlines():
   line=re.sub(r'^(?:[-*]\s*|[Pp](?=\d))','',line.strip()).replace('**','')
   left,_,p=line.partition('|');left=left.strip();p=scrub(p.strip())
   if not check(p)or not p or p[-1]not in '.?!"”»':continue
   if left=='RESUMO'and 55<=len(p)<=206:x['resumo']=p
   elif left.isnumeric()and int(left)in current and 42<=words(p)<=130:ps[int(left)]=p
 pos=0
 for section in x['secoes']:
  section['p']=ps[pos:pos+len(section['p'])];pos+=len(section['p'])
 return x
def salvage(j):
 pieces=[]
 for h in (0,1):
  file=Path(f"parts/{j['id']}-{h}.json")
  if file.exists():s=load(file)
  else:
   msg=pro(j,h,[a['h']for a in pieces])
   s=[]
   for _ in range(2):
    try:
     z=parse(text(msg,1900,.42))
     for sec in z:sec['p']=[p for p in sec['p'] if clean(p) and 16<=words(p)<140 and p[-1] in '.?!"”»']
     z=[q for q in z if q['p']]
     if len(z)>=2 and words(' '.join(body({'secoes':z})))>600:s=z;break
    except ValueError:continue
  if not s:return None
  pieces.extend(s)
 return dict(titulo=j['topic'],resumo='',secoes=pieces)
def do(i):
 j=jobs[i];k=j['id'];dest=root/(k+'.json')
 if k in published or dest.exists() or (root/(k+'.err')).exists():return
 try:
  files=[drafts/(k+s)for s in ['.json','-audit.json']]
  f=next((f for f in files if f.exists()),None)
  earlier=Path('repairs')/(k+'.json')
  x=load(earlier)['revision'] if earlier.exists() else (load(f) if f else salvage(j))
  if not x:raise ValueError('needs a new brief')
  if i in (2,5):
   for s in x['secoes']:s['p']=[p for p in s['p']if 'whatsoever whatsoever' not in p and 'recúperecúper'not in p]
  z=revision(j,x)
  if not 55<=len(z['resumo'])<=220:
   summary=text("Escreva uma frase de resumo editorial em português brasileiro, de 95 a 155 caracteres, sem aspas, sem publicidade e sem valores, para "+j['topic']+". Use só informações do trecho a seguir. Não mencione o texto nem o autor. "+body(z)[0],135,.24)
   if 55<=len(summary)<=210 and check(summary):z['resumo']=summary
  reasons=[issue(z,j)]
  t=' '.join(body(z))
  if not all(check(p)for p in body(z)):reasons.append('language')
  if len({norm(s['h']) for s in z['secoes']})!=len(z['secoes']):reasons.append('headings')
  if not all(art[str(k)]['title']in t for k in j['art']):reasons.append('art')
  if not 1200<=words(t)<=2200:reasons.append('length')
  if not all(norm(g[0])in norm(t[:2300])for g in j['games']):reasons.append('intro')
  if not any(reasons):
   brief=[art[str(k)]['title']+' — '+art[str(k)]['desc'] for k in j['art']]
   msg=f"""Releia o texto como editor brasileiro, sem reescrevê-lo. Em até 70 palavras, identifique erros concretos de português, repetição de argumentos, fatos inventados, mistura de idiomas, enunciado copiado, erro de interpretação ou desvio do assunto {j['topic']}. As ilustrações pertencem a outros trabalhos: {brief}. Desconsidere hipóteses explícitas. Se não houver erro relevante, escreva apenas OK.\\n{t}"""
   note=text(msg,230,.12)
   if note.strip('.! ').upper()!='OK':reasons.append(note)
  save(dest,dict(revision=z,flags=[a for a in reasons if a],words=words(t)))
  log.info('%s words=%d review=%s',k,words(t),any(reasons))
 except Exception as e:
  log.warning('%s %s',k,type(e).__name__)
  (root/(k+'.err')).write_text(type(e).__name__,'utf8')
if __name__=='__main__':
 pid=int(Path('long-batches.pid').read_text().strip())
 for _ in range(360):
  try:running=any('long.py' in t for t in psutil.Process(pid).cmdline())
  except psutil.NoSuchProcess:running=False
  logtext=Path('long-batches.log').read_text('utf8',errors='replace')
  current=max([29]+[int(a)for a in re.findall(r'batch (\d+)',logtext)]) if running else len(jobs)
  indices=[i for i,j in enumerate(jobs[:current]) if (not running or (tickets/(j['id']+'.json')).exists() or not (drafts/(j['id']+'.json')).exists())]
  with concurrent.futures.ThreadPoolExecutor(4)as pool:list(pool.map(do,indices))
  if not running:break
  time.sleep(32)
