from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
534:'Alternativas a Ganesha Gold para quem gosta de padrões visuais|Identificar o que chama atenção nas formas da capa|Montar um jogo de memória com pares de estampas|Criar uma sequência de mosaicos com papel colorido|Procurar diferenças entre desenhos de uma flor|Adaptar as peças para quem distingue poucas cores|Comparar três atividades pelo tempo e pelos materiais',
557:'Alternativas a Wild Bandito para quem gosta de histórias de faroeste|Usar a pose da capa como ponto de partida para uma história|Inventar um mistério no trem com pistas em envelopes|Criar uma radionovela curta com objetos de cozinha|Montar um teatro de sombras inspirado no chapéu|Organizar um desafio de diálogos improvisados|Escolher uma atividade para duas pessoas ou um grupo',
360:'Wild Bandito: dicas para conferir a origem de uma imagem compartilhada|Reconhecer a capa sem confiar no nome do arquivo|Separar o remetente do autor da arte|Distinguir a data da mensagem da criação da imagem|Conferir se uma frase foi sobreposta à miniatura|Preservar a privacidade ao pedir a versão original|Redigir uma correção educada no grupo',
585:'Por que Ganesha Gold chama atenção? Um teste de memória visual|Escolher um detalhe que possa ser lembrado|Preparar uma experiência curta com cartões|Evitar pistas involuntárias ao fazer perguntas|Verificar uma lembrança pela posição das pedras na coroa|Separar respostas espontâneas de reconhecimento por opções|Interpretar o teste sem afirmar sucesso comercial'}
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b19/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][0][0]
 ref=w if name=='Wild Bandito' else g+' Pedra azul menor abaixo da vermelha. Marcas alaranjadas na tromba, pulseiras com contas azuis.'
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não afirme disponibilidade nem descreva funções específicas sem documentação. Nunca recomende acesso, cadastro ou depósito. Não repita o subtítulo. Se a pauta for alternativas, proponha atividades originais de papel ou teatro, sem marcas, sem apostas. Não liste os objetos da capa. Não antecipe as demais seções. {visual} Texto corrido com aproximadamente 250 palavras em três parágrafos, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3700)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b19/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b19/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
