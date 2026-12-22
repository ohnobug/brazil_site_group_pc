from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
203:'Mecânicas de Ganesha Gold: como ler a grade de cinco por três|Por que a capa não mostra a grade|Traduzir as palavras reel e row para o português|Localizar uma posição pelo par coluna e linha|Distinguir as moedas da arte dos símbolos em uma grade|Como transcrever quinze posições sem inverter a ordem|Revisar um diagrama com outra pessoa',
528:'Mecânicas de Wild Bandito: como comparar dois quadros do vídeo|Distinguir a abertura ilustrada da matriz de jogo|Desenhar cinco colunas com quatro espaços cada|Anotar o que permaneceu no mesmo lugar|Identificar a diferença entre moldura de símbolo e decoração da capa|Comparar um quadro estável com outro capturado em movimento|Separar as mudanças observadas das causas presumidas',
532:'Ganesha Gold: o que significa o multiplicador nas rodadas grátis?|A capa e o nome do recurso no manual|Distinguir quantidade de rodadas e fator multiplicador|Ler a expressão até em um exemplo de matemática|Por que contar objetos na imagem não revela o fator|Evitar confundir um valor parcial com um total no vídeo|Como corrigir uma legenda que promete um resultado certo',
336:'Wild Bandito: como reconhecer a referência aos símbolos com moldura dourada|Onde procurar a descrição da produtora|O que significa Gold Framed Symbols em português|Distinguir a borda do fundo em um exemplo de desenho|Por que o dourado da capa não identifica a função de um símbolo|Conferir contornos numa gravação de baixa resolução|Redigir uma descrição acessível sem depender só da cor'}
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b20/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][0][0]
 ref=w if name=='Wild Bandito' else g+' Pedra azul menor abaixo da vermelha. Marcas alaranjadas na tromba, pulseiras com contas azuis.'
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 facts='PG Soft, manual em inglês, seção 1.1: '+('cinco rolos, três linhas, rodadas grátis com multiplicadores de até vinte vezes.' if name=='Ganesha Gold' else 'cinco rolos, quatro linhas, símbolos com moldura dourada e rodadas grátis com multiplicador crescente.')
 msg=f'''Base factual permitida: {facts} Cite a fonte apenas na primeira seção. Sem ensinar a apostar. Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não afirme disponibilidade nem descreva funções específicas sem documentação. Nunca recomende acesso, cadastro ou depósito. Não repita o subtítulo. Não liste os objetos da capa. Não antecipe as demais seções. {visual} Texto corrido com aproximadamente 250 palavras em três parágrafos, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3700)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b20/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b20/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
