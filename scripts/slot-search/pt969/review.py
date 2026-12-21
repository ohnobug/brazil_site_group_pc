"""Review only, never publish automatically."""
from long import *
def examine(pair):
 j,x=pair
 f=Path('reviews')/(j['id']+'.json')
 if f.exists():return
 obs=[art[str(i)]['title']+' — '+art[str(i)]['desc'] for i in j['art']]
 txt='\n'.join(str(i)+' '+p for i,p in enumerate(body(x)))
 msg=f"""Você é um revisor crítico de português do Brasil. Confira esta matéria sobre {j['topic']}. Aponte os principais erros concretos de gramática, termos estrangeiros soltos, atribuições inventadas, trechos sem sentido, contradições, parágrafos quase iguais, regras inventadas, metalinguagem sobre a escrita no Brasil e generalizações. Verifique detalhes das ilustrações pelas descrições disponíveis {obs}. Hipóteses explícitas e analogias visuais são válidas. Só registre problemas sérios. Responda APENAS JSON válido com a chave falhas cujo valor é uma lista de até seis pares [numero_do_paragrafo, descrição curta em até 12 palavras]. Use a numeração zero inicial. Caso satisfatório, entregue {{"falhas":[]}}.\n{txt}"""
 s=requests.Session();s.trust_env=False
 z=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'Qwen4-35B-A3B','messages':[dict(role='user',content=msg)],'temperature':.1,'max_tokens':420,'chat_template_kwargs':{'enable_thinking':False},'response_format':{'type':'json_object'}},timeout=(8,220),allow_redirects=False)
 z.raise_for_status()
 a=json.loads(z.json()['choices'][0]['message']['content'])
 save(f,a)
 print(j['id'],len(a['falhas']),flush=True)
if __name__=='__main__':
 Path('reviews').mkdir(exist_ok=True)
 items=[]
 for j in jobs:
  f=drafts/(j['id']+'.json')
  if f.exists():items.append((j,json.loads(f.read_bytes())))
 with concurrent.futures.ThreadPoolExecutor(4)as pool:list(pool.map(examine,items))
