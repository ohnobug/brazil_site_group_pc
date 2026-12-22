from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
90:'Mahjong Ways 2 e Wild Bandito: duas maneiras de sugerir movimento|A torre de peças vista de baixo|Como o olhar percorre uma sequência de degraus|Um exercício com três retângulos de papel|A abertura dos braços muda o ritmo|Comparar as duas imagens em preto e branco|Montar uma sequência de dois quadros sem legenda',
168:'Mahjong Ways 2 no celular: por que o enquadramento muda?|Localizar as bordas da capa larga|Distinguir orientação da tela e proporção da arte|Comparar ajuste inteiro e preenchimento com um exemplo|O que sobra nas laterais da capa quadrada|Separar o corte do navegador do corte no arquivo|Preparar um relato de erro com duas capturas',
266:'Mahjong Ways 2: como conferir a edição numa ficha técnica|O título da ficha e o nome que aparece na ilustração|Como registrar a produtora PG Soft sem atribuir a distribuição|Por que o número dois faz parte do nome|Separar a capa de uma captura da interface|Campos que precisam de documentação adicional|Exemplo de ficha comentada com informações verificáveis',
491:'Dicas para descrever as peças de Mahjong Ways 2 sem saber chinês|Dar nomes provisórios às peças pela forma|Escolher um ponto de vista para dizer direita e esquerda|Marcar posições numa folha transparente|Comparar dois sinais verdes sem traduzir|Conferir uma descrição com um colega|Criar uma legenda curta para quem não vê a tela',
691:'Wild Bandito: dicas para contar uma cena em áudio|Escolher a primeira frase da audiodescrição|Quanto cabe numa pausa de cinco segundos|Distinguir som imaginado e som gravado|Quando descrever as bordas do quadro|Fazer uma gravação de teste com o celular|Revisar o roteiro depois de uma escuta sem imagem'}
m='Torre de peças claras e douradas, sinais verdes e vermelhos, moedas no ar, céu verde e escamas de dragão na base. Não há nome em letras latinas nem número da edição legível. Não traduza os sinais.'
def ask(msg,tokens):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'NemoChonk-Nano-95B-A7B-Preview','messages':[dict(role='user',content=msg)],'max_tokens':max(2200,tokens),'temperature':.45,'reasoning_budget':0,'chat_template_kwargs':{'enable_thinking':False}},timeout=400)
 r.raise_for_status()
 c=r.json()['choices'][0]
 if c['finish_reason']!='stop' or not c['message'].get('content'):raise ValueError('empty or incomplete')
 return c['message']['content'].strip()
def part(pair):
 i,n=pair
 p=Path(f'b16/{i}-{n}.part')
 if p.exists() and p.stat().st_size:return
 name=jobs[i]['games'][int(i==90 and n>=3)][0]; ref=w if name=='Wild Bandito' else m
 h=plans[i].split('|')[n+1]
 visual=(ref+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Comece com uma observação concreta sem repetir o subtítulo. Não antecipe as demais seções. {visual} Texto corrido com cerca de 260 palavras em três parágrafos, sem contar palavras, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(1):
  t=ask(msg,3000)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b16/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b16/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as ex:
  for task in [ex.submit(part,(i,n))for n in range(6) for i in plans]:
   if task.exception():print(str(task.exception())[:80],flush=True)
  print("done")
