from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
209:'RTP de Wild Bandito: como conferir o número que circula em vídeos|O valor na ficha da PG Soft|O denominador de uma taxa de retorno|Distinguir a frequência de eventos do volume devolvido|O que ficou fora de uma captura de tela|Por que uma seleção de melhores momentos distorce a amostra|Como corrigir uma afirmação sobre probabilidade individual',
479:'Ganesha Gold: como ler o RTP sem confundir média e promessa|O que a produtora chama de retorno teórico|Ponto decimal em inglês e vírgula em português|Como uma razão entre totais difere da média de razões|A diferença entre uma moeda desenhada e uma unidade de cálculo|Por que uma média não cria prazo para compensação|Ler uma explicação de RTP em voz alta e identificar ambiguidades',
640:'Volatilidade de Ganesha Gold: o que a categoria média significa|O rótulo no documento técnico|Duas séries de tempos de ônibus com a mesma média|Como observar a dispersão em um gráfico de pontos|A composição da capa e a percepção de estabilidade|Por que a classificação não define uma faixa de valores|Como explicar a diferença entre média e variabilidade a outra pessoa',
687:'Wild Bandito e volatilidade: por que um clipe curto não mede a variação|A classificação de sessão no manual|Como a duração do trecho muda a impressão de ritmo|Organizar observações em janelas de tempo iguais|Por que efeitos visuais intensos não medem variação estatística|Distinguir lacunas de valores nulos numa sequência|Registrar as limitações de um vídeo editado'}
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b22/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][0][0]
 ref=w if name=='Wild Bandito' else g+' Pedra azul menor abaixo da vermelha. Marcas alaranjadas na tromba, pulseiras com contas azuis.'
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Contexto: RTP é uma razão teórica de longo prazo, não é probabilidade de vitória. A volatilidade de sessão é classificada como média no manual. Não repita isso em todas as seções. Use só exemplos neutros, sem dinheiro, sem porcentagens nem conselhos de jogo. Trate as situações como exemplos inventados, sem escrever a expressão exemplo hipotético. Não atribua regras ou limites numéricos ao produto. Sem ensinar a apostar. Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não afirme disponibilidade nem descreva funções específicas sem documentação. Nunca recomende acesso, cadastro ou depósito. Não repita o subtítulo. Não liste os objetos da capa. Não antecipe as demais seções. {visual} Texto corrido com aproximadamente 260 palavras em três parágrafos, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3700)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b22/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b22/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(1,6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
