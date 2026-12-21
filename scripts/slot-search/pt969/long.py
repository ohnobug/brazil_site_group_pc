"""Plain text longform writer. One prompt per half to avoid incomplete JSON responses."""
from draft import *

def pro(j,i,first):
 g=j['games'];key=j['site'].split('.')[0]
 y=art[str(j['art'][i])]
 role=roles[key]
 target=j['topic'].split(': ficha de leitura')[0]
 notes='\n'.join(' / '.join(a)for a in g)
 angle=local(j)
 if j['rank']==2:notes+=' Compare os dois títulos desde o início com o mesmo critério. Desenvolva uma diferença verificável e uma semelhança. Não escreva dois perfis isolados.'
 if j['rank']>=3:notes+=' Resolva a dúvida específica do título numa situação brasileira concreta. Não recicle um perfil genérico do jogo. Quando faltarem dados explique quais dados faltam e como distinguir um rótulo de uma evidência. Não invente valores ou recomendações.'
 if i==1:angle='Continue o texto no mesmo português brasileiro. Não repita a situação anterior. A segunda obra merece uma análise própria que aprofunde a pergunta do artigo.'
 order=('Primeira metade. Abra a matéria com uma observação sobre o tema e integre a primeira obra até a segunda seção. Não encerre o artigo.' if i==0 else 'Segunda metade. Retome o fio, sem repetir o que foi dito. Examine a outra obra e introduza um problema diferente. Encerre com um exemplo concreto, sem resumo. Títulos e trechos já escritos (apenas contexto): '+str(first))
 return f"""Tarefa editorial. Redija exatamente TRÊS seções longas (750 a 900 palavras somadas) de uma matéria em português brasileiro sobre {target}. {order}
Enfoque da revista: {role}
{angle}
Obra gráfica para observar nesta metade: {y['title']}. {y['desc']} Pergunta para investigar: {y['q']}
Ela é uma obra independente do acervo, usada como comparação visual. Diga o nome exato {y['title']} no corpo. Não a apresente como imagem do tema principal nem afirme que os autores ou regras sejam iguais. Limite as descrições aos detalhes fornecidos. Crie uma ligação específica entre a composição e o tema. Nenhuma citação de personagens ou elementos não documentados.
Apontamentos sobre o tema principal, com sugestões de exercício hipotético: {notes}
Mantenha o tema original {target} no centro da matéria. Aborde a dúvida de quem lê esse título. Não invente mecânicas, prêmios, taxas, leis, fabricantes, disponibilidade, pesquisas, datas, testemunhos nem experiência pessoal. Zero publicidade ou convite para jogar. Sem conselho de aposta, cadastro ou depósito. Não use fontes externas. Evite linguagem acadêmica, jargão, generalizações sobre brasileiros ou frases de efeito. Nunca cite instruções, dados fornecidos, tarefa, seção ou processo de redação. Sem repetir um raciocínio para atingir tamanho. Escreva só em português brasileiro natural. Revise concordância e remova palavras soltas, trechos estrangeiros, frases repetidas, ponto e vírgula e referências ao enunciado. Não use subtítulos genéricos como Antes e depois. Formule exemplos como hipóteses.
FORMATO obrigatório em texto simples. Comece cada seção com uma linha '## ' e um subtítulo curto e específico. Depois de cada subtítulo escreva quatro parágrafos separados por linhas em branco. Cada parágrafo tem 60 a 85 palavras. Nada de listas, asteriscos, título geral, introdução do assistente, contagem, links ou conclusão padronizada. Use aspas tipográficas. Escreva agora as três seções completas, em torno de 810 palavras."""
def textcall(msg):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'Qwen4-35B-A3B','messages':[dict(role='user',content=msg)],'temperature':.67,'max_tokens':2100,'frequency_penalty':.13,'chat_template_kwargs':{'enable_thinking':False}},timeout=(10,300),allow_redirects=False)
 r.raise_for_status()
 z=r.json()['choices'][0]
 if z['finish_reason']=='length':raise ValueError('length')
 return z['message']['content']
def parse(text):
 sec=[]
 for l in text.splitlines():
  l=l.strip().replace('**','')
  if not l:continue
  if l.startswith('#'):sec.append(dict(h=l.strip('# ').strip(),p=[]))
  elif sec:sec[-1]['p'].append(l)
 return sec
def process(j):
 f=drafts/(j['id']+'.json')
 if f.exists() or (drafts/(j['id']+'-audit.json')).exists():return
 parts=Path('parts');parts.mkdir(exist_ok=True)
 x={'titulo':j['topic'],'resumo':'','secoes':[]}
 if j['rank']==1:
  g=j['games'][0]
  x.update(titulo=g[0]+' — '+g[1],resumo=g[2][:245])
 for i in range(2):
  first=[s['h']+' / '+s['p'][0][:195]for s in x['secoes']]
  p=parts/(j['id']+'-'+str(i)+'.json')
  if not p.exists():
   for n in range(2):
    try:
     start=time.time();s=textcall(pro(j,i,first));sec=parse(s)
     z={'secoes':sec};txt=' '.join(body(z))
     ok=2<=len(sec)<=4 and all(t['p']for t in sec) and all(15<=words(t)<=250 for t in body(z)) and clean(s) and 570<=words(txt)<=1160 and (not i or words(' '.join(body(x)))+words(txt)>=1240) and norm(art[str(j['art'][i])]['title']) in norm(txt)
     if i==0 and ('brasil' not in txt.lower() or any(norm(g[0]) not in norm(txt)for g in j['games'])):ok=False
     print(j['id'],i,round(time.time()-start),len(sec),words(txt),ok,flush=True)
     if ok:save(p,sec);break
     (parts/(j['id']+'-'+str(i)+'-trial'+str(n)+'.txt')).write_text(s,'utf8')
    except (requests.ConnectionError, requests.Timeout):raise
    except Exception as ex:print('error',j['id'],repr(ex)[:80],flush=True);time.sleep(2)
  if not p.exists():return
  x['secoes'].extend(json.loads(p.read_bytes()))
 if j['rank']!=1:x['resumo']=re.split(r'(?<=[.?!]) ',body(x)[0])[0]
 why=issue(x,j)
 print('done',j['id'],words(' '.join(body(x))),why or 'ok',flush=True)
 save(f if not why else drafts/(j['id']+'-audit.json'),x)
if __name__=='__main__':
 for start in range(int(sys.argv[1]),int(sys.argv[2]),30):
  print('batch',start,flush=True)
  with concurrent.futures.ThreadPoolExecutor(int(sys.argv[3]))as pool:list(pool.map(process,jobs[start:min(start+30,int(sys.argv[2]))]))
