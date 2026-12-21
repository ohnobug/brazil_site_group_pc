"""Private, bounded recovery of missing manuscripts. Never overwrite a draft or approve a story."""
from scale import *
from outline import produce,canonical_titles
from followup import reason
import psutil
recovery=R/'recovery'
recovery.mkdir(exist_ok=True)

def selection(j):
 k=j['id']
 if k in live or getdraft(k) or any(path(k,stage).exists() for stage in ('approved','review','revisions')):return False
 if (R/'hold'/(k+'.txt')).exists() or (recovery/(k+'.json')).exists():return False
 failed=R/'followup'/(k+'.json')
 first=R/'reruns'/(k+'.json')
 return (failed.is_file() and first.is_file() and load(failed).get('error')
         and not load(first).get('words') and not load(failed).get('article') and path(k+'-write','failed').is_file())

def recover(j):
 k=j['id']
 if not selection(j):return
 record=recovery/(k+'.json')
 prior_error=load(R/'followup'/(k+'.json'))['error']
 try:
  # Reuse any complete sections from either private attempt, with the original editorial policy.
  diagnosis=reason(k)
  directive='Revisão dirigida. Não repita o problema apontado na leitura: '+diagnosis
  opts=[(context(j)+' '+directive,directive),(context(j),'Texto incompleto. Desenvolver o tema em seis partes distintas.')]
  def saved_count(option):
   a=[art[str(z)]for z in j['art']]
   ver=hashlib.sha256(json.dumps(['v2',j,a,*option],sort_keys=True).encode()).hexdigest()[:9]
   return len(list((R/'outlines').glob(k+'-'+ver+'-*.json')))
  if prior_error=='outline' and not max(map(saved_count,opts)):
   opts=[(context(j),'Mantenha a pergunta original e preserve os títulos das obras com grafia completa.')]
  x=produce(j,*max(opts,key=saved_count))
  txt=' '.join(body(x))
  if issue(x,j) or not gate(txt+' '+x['titulo']+' '+x['resumo']):raise ValueError(issue(x,j) or 'language')
  if not all(txt.count(art[str(z)]['title'])==1 for z in j['art']):raise ValueError('art')
  refresh_public()
  if not selection(j):return
  save(path(k,'drafts'),x)
  reviewone(j)
  verdict=load(path(k,'review'))
  save(record,dict(former=prior_error,words=verdict['words'],flags=verdict['flags']))
  log.info('recovered %s words=%s review_flags=%d',k,verdict['words'],len(verdict['flags']))
 except Exception as ex:
  why=str(ex)[:55] if isinstance(ex,ValueError) else type(ex).__name__
  save(record,dict(former=prior_error,error=why))
  log.info('held %s %s',k,why)
def selftest():
 checked=set()
 for j in jobs:
  for name in [g[0]for g in j['games']]+[art[str(z)]['title']for z in j['art']]:
   if '’' not in name:continue
   plain=name.replace('’',"'")
   assert canonical_titles('Veja '+plain+'.',j)=='Veja '+name+'.'
   assert canonical_titles(plain+'s',j)==plain+'s'
   assert canonical_titles('X'+plain,j)=='X'+plain
   assert canonical_titles(name,j)==name
   checked.add(name)
 print('title checks',len(checked),flush=True)
def active():
 try:return any('followup.py'in arg for arg in psutil.Process(int(Path('followup.pid').read_text().strip())).cmdline())
 except (psutil.NoSuchProcess,FileNotFoundError):return False
if __name__=='__main__':
 selftest()
 for step in range(180):
  refresh_public()
  options=[j for j in jobs if selection(j)]
  options.sort(key=lambda j:(not any('’'in art[str(z)]['title']for z in j['art']),j['rank']))
  if '--check' in sys.argv:
   print('pending',len(options));break
  running=active()
  if options:
   log.info('recovering %s incomplete private drafts',len(options))
   with ThreadPoolExecutor(3 if running else 6) as pool:list(pool.map(recover,options))
  if not running:break
  if not options:time.sleep(30)
