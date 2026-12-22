from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
178:'Wild Bandito e prêmios: como conferir uma alegação recebida por mensagem|O que o anúncio diz que aconteceu|Distinguir um relato pessoal de uma oferta ao público|Localizar a condição que ficou fora do título|Comparar o texto sobreposto com a capa original|Por que um comprovante recortado não identifica o beneficiário|Como responder a um pedido de pagamento antecipado sem enviar dados',
262:'O que significa banca num vídeo de Wild Bandito?|Quem usa a palavra e com qual sentido|Distinguir o saldo da tela de um orçamento pessoal|Separar valor inicial e variação em uma planilha fictícia|Quando um número sobre a capa é apenas uma meta editorial|Como uma edição apaga a passagem do tempo|Reescrever uma frase ambígua com unidades e datas',
423:'Ganesha Gold combina com você? Uma leitura crítica das recomendações|O que a frase feito para você pressupõe|Preferência por uma ilustração e interesse em uma atividade|Perguntas tendenciosas em testes de perfil|Como a cor da capa afeta uma escolha entre miniaturas|O que uma recomendação automática não sabe sobre seu contexto|Como recusar uma sugestão sem preencher um questionário',
582:'Wild Bandito é para você? Como avaliar o estilo de uma apresentação|Separar a estética de faroeste das expectativas sobre o vídeo|Como distinguir humor visual e tom da narração|Avaliar o ritmo dos cortes com o áudio desligado|O que a miniatura não revela sobre a leitura das legendas|Comparar um resumo escrito e uma resenha em áudio|Escrever uma recomendação que respeite preferências diferentes'}
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b23/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][0][0]
 ref=w if name=='Wild Bandito' else g+' Pedra azul menor abaixo da vermelha. Marcas alaranjadas na tromba, pulseiras com contas azuis.'
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Use exemplos neutros, sem porcentagens nem conselhos de jogo. Trate as situações como exemplos inventados, sem escrever a expressão exemplo hipotético. Não atribua regras ou limites numéricos ao produto. Sem ensinar a apostar. Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não afirme disponibilidade nem descreva funções específicas sem documentação. Nunca recomende acesso, cadastro ou depósito. Não repita o subtítulo. Não liste os objetos da capa. Não antecipe as demais seções. {visual} Texto corrido com aproximadamente 260 palavras em três parágrafos, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3700)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b23/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b23/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(1,6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
