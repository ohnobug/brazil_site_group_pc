from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
180:'Wild Bandito faz sucesso? Como investigar a popularidade de uma capa|Por que reconhecer o chapéu não prova popularidade|O que um grupo de amigos deixa de fora|Separar compartilhamentos de pessoas diferentes|Uma imagem reaparece em vários formatos|O que muda ao escolher o período de comparação|Como apresentar os limites da pesquisa',
185:'Ganesha Gold: curiosidades escondidas nos detalhes da ilustração|O caminho das pequenas marcas na tromba|O que a forma oval revela sobre as moedas|Por que um brilho parece saltar da superfície|A sequência das joias na coroa|Como os desenhos das pulseiras se repetem|Um jogo de memória com detalhes da arte',
361:'Análise de Ganesha Gold: onde termina a simetria da capa?|Traçar um eixo pela coroa e a flor|Comparar os dois lados com uma folha dobrada|A diferença entre equilíbrio e espelhamento|O espaço vazio em volta das mãos|O peso visual de uma moeda isolada|Como registrar uma análise em dois esboços',
590:'Wild Bandito em análise: como a imagem sugere um instante de ação|O instante escolhido pelos clarões|Antes e depois em uma tira de quadrinhos|Separar a trajetória imaginada do que está visível|A tensão entre velas e movimento|O que uma imagem parada não diz sobre velocidade|Escrever duas versões de uma cena curta'}
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b17/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][0][0]
 ref=w if name=='Wild Bandito' else g+' Pedra azul menor abaixo da vermelha. Marcas alaranjadas na tromba, pulseiras com contas azuis.'
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não liste os objetos da capa. Não antecipe as demais seções. {visual} Texto corrido com cerca de 260 palavras em três parágrafos, sem contar palavras, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3000)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b17/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b17/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
