"""Private revision desk. Each run is bounded. Never uploads or publishes a draft."""
from draft import *
from plan import P,load
from workshop import angles
from long import parse
import logging, traceback
from datetime import datetime
work=Path('revised');work.mkdir(exist_ok=True)
log=logging.getLogger('edits')
logging.basicConfig(format='%(asctime)s %(message)s',level=logging.INFO)
def text(msg,limit=800,temperature=.48):
 with requests.Session()as s:
  s.trust_env=False
  r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'Qwen4-35B-A3B','messages':[dict(role='user',content=msg)],'temperature':temperature,'top_p':.9,'max_tokens':limit,'frequency_penalty':.03,'chat_template_kwargs':{'enable_thinking':False}},timeout=(10,220),allow_redirects=False)
  r.raise_for_status()
  z=r.json()['choices'][0]
  if z['finish_reason']!='stop':raise ValueError('unfinished')
  return z['message']['content'].strip()
def check(s):
 return clean(s) and not re.search(r'(?i)\b(?:whatsoever|alone|imagine que você é|dependendo do contexto fornecido|instruções|exercício hipotético|material fornecido|someone|specifically|announce|despite|thereinha|exclusively|regra de ouro|obra gráfica independente|artigo aqui|prompt|parágrafo|conclusão|seção anterior|leitor brasileiro|no português brasileiro usamos|pressupõe-se|consulte o site|aposte|jogue agora)\b|(\w{5,})\1\1|[;<>#*\[\]{}]|\b\w{31,}',s)
def chapter(i,a,n):
 j=jobs[i];theme=a[0];hdr=a[2+n//3].split(' / ')[n%3]
 art0=art[str(j['art'][n//3])]
 game=' e '.join(g[0] for g in j['games'])
 part=art0['title'] if n%3==1 else game
 obs='A referência é uma ilustração de OUTRA obra, '+part+'. Eis tudo o que se vê nela: '+art0['desc']+' Não invente nenhum detalhe. Ligue a observação a '+game+'.' if n%3==1 else 'Se uma cena não estiver documentada, trate-a como exemplo imaginado.'
 note='Abra com a cena concreta. Mencione Brasil uma vez, num exemplo natural, sem generalizar.' if n==0 else 'Comece diretamente pelo assunto indicado, sem reapresentar o artigo.'
 for attempt in range(3):
  msg=f"""Redija em português do Brasil uma passagem de revista de cultura visual. Tema geral “{theme}”. Escreva SOMENTE a parte sobre este ponto: {hdr}. {note} Use o nome exato {part} no primeiro ou segundo parágrafo. {obs}
Quero um texto fluente e fácil de ler em voz alta. Conte uma experiência concreta que o leitor possa reproduzir com o que tem em casa. Não transforme isso em recomendação de jogo. Zero instrução de aposta, valores, regras, publicidade ou chamada para ação comercial. Nada de fontes externas, números factuais inventados ou citações reais. Não cite instruções, roteiro, público-alvo ou processo de redação. Sem bordões, metáforas, estrutura “não é X, é Y”, jargão, moral ou conclusão. Não use dois-pontos nem ponto e vírgula.
Entregue só o texto, sem título nem listas. QUATRO parágrafos completos de 65 a 78 palavras separados por linhas em branco. Ao todo 260 palavras."""
  try:
   s=text(msg,680,.42+.07*attempt)
   ps=[v.strip()for v in s.splitlines() if v.strip()and not v.startswith('#')]
   if len(ps)<2 or len(ps)>6 or not 209<=words(s)<=373 or not check(s) or not all(18<=words(p)<=135 and p[-1] in '.!?”"»'for p in ps):continue
   if n==0 and 'brasil'not in s.lower():continue
   if n%3==1 and part not in s:continue
   if n==0 and not all(norm(g[0])in norm(s)for g in j['games']):continue
   return ps
  except ValueError:continue
def make_chapter(pair):
 i,n=pair
 out=work/f'{i}-{n}.json'
 if out.exists():return
 ps=chapter(i,angles[i],n)
 if ps:save(out,ps)
 log.info('chapter %d %d %d',i,n,words(' '.join(ps or [])))
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(5)as pool:list(pool.map(make_chapter,[(i,n) for i in angles for n in range(6)]))
