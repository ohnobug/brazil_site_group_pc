"""Write a separate revision for a documented hold or an incomplete retry. Never change the article or its earlier drafts."""
from scale import *
from outline import produce
import psutil
follow=R/'followup'
follow.mkdir(parents=True,exist_ok=True)
def reason(k):
 f=R/'hold'/(k+'.txt')
 if f.is_file():return f.read_text('utf8').strip()
 last=R/'reruns'/(k+'.json')
 if not last.exists():return ''
 v=load(last)
 if not v.get('words'):return 'A tentativa anterior ficou incompleta. Evite um plano abstrato e dê preferência a uma pergunta específica no tema original. '+v.get('note','')[:60]
 return ''
def one(j):
 k=j['id'];dest=follow/(k+'.json')
 if k in live or dest.exists() or path(k,'approved').exists():return
 msg=reason(k)
 if not msg:return
 try:
  names=[art[str(i)]['title']+' — '+art[str(i)]['desc']for i in j['art']]
  if re.search(r'[\u4e00-\u9fff]',msg):
   PT=text('Traduza a anotação editorial para o português do Brasil. Uma frase sem preâmbulo. '+msg,195,.08)
   if re.search(r'[\u4e00-\u9fff]',PT):raise ValueError('translation')
  else:PT=msg
  directive='Revisão dirigida. Não repita o problema apontado na leitura: '+PT
  x=produce(j,context(j)+' '+directive,directive)
  if not gate(x['titulo']+' '+x['resumo']+' '+' '.join(body(x))):raise ValueError('language')
  txt=' '.join(body(x))
  verdict=text(f"""Revise esta reportagem em português do Brasil. Tema original: {j['topic']}. Verifique se responde ao tema, se corrigiu o erro indicado, se não contém fatos inventados, língua misturada, redundância ou publicidade. Motivo para a revisão: {PT}. As imagens de outras obras usadas para comparação só mostram o seguinte: {names}. Devolva apenas OK ou explique o erro em 40 palavras.\n{txt}""",260,.06)
  save(dest,dict(id=k,source=msg,review=verdict[:380],words=words(txt),article=x))
  log.info('followup %s %d',k,words(txt))
 except Exception as ex:
  log.info('held %s %s',k,type(ex).__name__)
  save(dest,dict(id=k,source=msg,error=str(ex)[:70] if type(ex)==ValueError else type(ex).__name__))
def running():
 try:return any('revise_failed.py' in arg for arg in psutil.Process(int(Path('retry3.pid').read_text().strip())).cmdline())
 except psutil.NoSuchProcess:return False
if __name__=='__main__':
 while True:
  active=running()
  queue=[j for j in jobs if j['id'] not in live and not (follow/(j['id']+'.json')).exists() and not path(j['id'],'approved').exists() and reason(j['id'])]
  queue.sort(key=lambda j:(not (R/'hold'/(j['id']+'.txt')).is_file(),j['rank']))
  if queue:
   log.info('resuming %s',len(queue))
   with ThreadPoolExecutor(2 if active else 6) as ex:list(ex.map(one,queue))
  if not active:break
  if not queue:time.sleep(35)
