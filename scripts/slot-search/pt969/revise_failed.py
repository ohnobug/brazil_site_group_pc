"""Bounded final edit for incomplete or rejected private drafts. Does not deploy."""
from scale import *
import psutil
redo=R/'reruns';redo.mkdir(exist_ok=True)
def rejected(f):
 return any(not re.fullmatch(r'(?i)\s*(?:\*\*|__)?OK(?:\*\*|__)?[.!]?\s*',v)for v in load(f)['flags'])
def next_edit(j):
 k=j['id'];status=redo/(k+'.json')
 if status.exists() or k in live or (R/'hold'/(k+'.txt')).exists() or path(k,'approved').exists():return
 try:
  f=path(k,'review')
  fail=path(k+'-write','failed')
  if not f.exists() and not fail.exists():return
  if f.exists() and not rejected(f):return
  why=' / '.join(load(f)['flags'])[:550]if f.exists()else 'Texto incompleto. Desenvolver o tema em seis partes distintas.'
  from outline import produce
  title=j['topic']
  artinfo=[art[str(n)]['title']+'. '+art[str(n)]['desc']for n in j['art']]
  x=produce(j,context(j),why)
  t=' '.join(body(x))
  if issue(x,j)or not gate(t+' '+x['titulo']+' '+x['resumo']):raise ValueError(issue(x,j)or 'language')
  save(redo/(k+'-part.json'),x)
  verdict=text(f"""Avalie como editor brasileiro se esta matéria responde diretamente à dúvida original {title}, sem repetição nem conteúdo promocional ou fatos inventados. A primeira e a segunda ilustrações são comparações com outras obras {artinfo}. Ignore hipóteses sinalizadas e avalie o que se afirma como fato. Diga apenas OK se estiver adequada ou explique o erro principal em 35 palavras.\n{t}""",220,.09)
  save(status,dict(result='review' if re.fullmatch(r'(?i)\s*(?:\*\*|__)?OK(?:\*\*|__)?[.!]?\s*',verdict) else 'hold',note=verdict[:360],words=words(t)))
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
  options=[j for j in options if not (R/'hold'/(j['id']+'.txt')).exists() and not path(j['id'],'approved').exists() and (not path(j['id'],'review').exists() or rejected(path(j['id'],'review')))]
  options.sort(key=lambda j:(not path(j['id']+'-write','failed').exists(),j['rank'],j['id']))
  with ThreadPoolExecutor(6 if running else 14)as pool:list(pool.map(next_edit,options[:36] if running else options))
  if not running:break
  if not options:time.sleep(25)
