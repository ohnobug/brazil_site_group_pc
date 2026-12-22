from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
301:'Limites em Ganesha Gold: como interpretar uma tabela de valores|O que a capa deixa sem resposta|Ler vírgulas e pontos na notação brasileira|Distinguir mínimo, máximo e intervalo com exemplos de medidas|Reconhecer se uma unidade ficou fora do recorte|Como conferir uma tabela que muda de coluna no celular|Registrar uma divergência sem inventar um número',
405:'Wild Bandito e limites de tempo: como interpretar o relógio de uma gravação|Onde procurar a origem do relógio em um vídeo|Diferenciar horário local e tempo decorrido|Calcular a duração quando a gravação atravessa a meia-noite|Identificar uma pausa coberta por uma imagem estática|Distinguir um aviso de tempo de uma interrupção efetiva|Montar uma cronologia com lacunas explícitas',
433:'Wild Bandito e a expressão demo grátis: como analisar um anúncio|A diferença entre chamada publicitária e demonstração|Localizar a que se aplica o adjetivo grátis|Verificar se a divulgação é antiga ou republicada|Como ler as letras pequenas de uma imagem cortada|Reconhecer uma exigência incompatível com a chamada|Escrever uma correção curta para uma mensagem encaminhada',
697:'Ganesha Gold em demonstração ou em uso real? Como avaliar uma gravação|Por que duas gravações podem usar a mesma abertura|Conferir se a indicação de modo pertence à interface ou à narração|Como anotar uma transição sem som|Reconhecer o uso de uma ilustração entre duas tomadas|O que uma troca de idioma pode esconder|Classificar cada trecho como identificado ou inconclusivo'}
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b21/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][0][0]
 ref=w if name=='Wild Bandito' else g+' Pedra azul menor abaixo da vermelha. Marcas alaranjadas na tromba, pulseiras com contas azuis.'
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Trate as situações como exemplos inventados, sem escrever a expressão exemplo hipotético. Não atribua regras ou limites numéricos ao produto. Sem ensinar a apostar. Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não afirme disponibilidade nem descreva funções específicas sem documentação. Nunca recomende acesso, cadastro ou depósito. Não repita o subtítulo. Não liste os objetos da capa. Não antecipe as demais seções. {visual} Texto corrido com aproximadamente 260 palavras em três parágrafos, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3700)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b21/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b21/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
