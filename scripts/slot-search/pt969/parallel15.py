from parallel13 import ask,g,w,ThreadPoolExecutor
from desk import *
plans={
213:'O que significa a posição de Ganesha Gold num ranking?|Identificar quem montou a lista|Distinguir destaque editorial de preferência do público|Ler datas e períodos de apuração|Evitar contar duas capas como dois títulos|Entender empates com um exemplo numérico|Escrever uma conclusão que respeite a amostra',
410:'Wild Bandito em votação: como conferir o resultado de uma enquete|Encontrar a pergunta que originou a votação|Reconhecer o efeito da ordem das respostas|Conferir se cada pessoa podia marcar várias opções|Descobrir se a miniatura influenciou o voto|Comparar votos brutos e proporção de participantes|Preparar uma enquete de reconhecimento mais clara',
276:'Checklist de Ganesha Gold para revisar uma legenda antes de publicar|Identificar a obra antes de escrever|Distinguir descrição de interpretação|Conferir a autoria sem confundir crédito e arquivo|Revisar os detalhes do recorte quadrado|Testar a legenda com leitura em voz alta|Reunir as perguntas finais de revisão',
431:'Wild Bandito: lista de verificação para conferir um vídeo curto|Distinguir a capa do primeiro quadro do vídeo|Conferir a sequência dos cortes|Ouvir a narração sem assistir à cena|Localizar elementos escondidos pelas legendas|Anotar os instantes que exigem revisão|Montar uma lista de conferência para enviar ao editor',
295:'Ganesha Gold: como ler a ficha técnica sem confundir edições|Conferir o nome do título e a produtora PG Soft|Distinguir idioma da página e idioma da obra|Separar primeira publicação de atualização|Associar a imagem ao registro correto|Documentar campos técnicos que faltam|Redigir uma ficha de referência com os dados confirmados',
653:'Ficha técnica das imagens de Wild Bandito: do arquivo ao catálogo|Registrar título e autoria da arte de apresentação|Ler a resolução de 1080 por 936 pixels|Diferenciar formato WebP de tamanho em bytes|Comparar a versão quadrada de 600 por 600 pixels|Anotar a procedência de cada cópia local|Criar um exemplo de registro de acervo'}
def part(pair):
 i,n=pair
 p=Path(f'b15/{i}-{n}.part')
 if p.exists():return
 name=jobs[i]['games'][0][0]; ref=w if name=='Wild Bandito' else g
 h=plans[i].split('|')[n+1]
 visual=(ref+(' O bigode é escuro.' if name=='Wild Bandito' else ' A pedra azul fica abaixo da vermelha.')+' Inclua literalmente '+name+' e relacione a imagem '+('larga' if n==0 else 'quadrada')+' ao assunto em uma frase.') if n in [0,3] else 'Não descreva a imagem nem repita o nome do jogo.'
 msg=f'''Escreva só a seção intitulada {h}. Pauta e sumário para contexto: {plans[i]}. Não antecipe as demais seções. {visual} Exatamente três parágrafos de 85 palavras cada, em português brasileiro natural e direto. Mostre um exemplo concreto hipotético, trate o leitor por você. {'Inclua a palavra Brasil num exemplo cotidiano.' if n==1 else ''} Evite repetir conselhos e não invente fatos, dados reais, datas, depoimentos ou recursos do jogo. Sem apostas, promoções, links, títulos, listas, marcação ou ponto e vírgula. Termine com ponto final.'''
 for retry in range(3):
  t=ask(msg,640)
  if 205<=words(t)<=340 and t.endswith('.') and not re.search(r'(.)\1{5,}|[<>#*]|[一-鿿]',t) and (n not in [0,3] or name in t) and (n!=1 or 'Brasil' in t):break
 p.write_text(t,'utf8');print(i,n,words(t),flush=True)
def review(i):
 t=' '.join(str(n)+' '+Path(f'b15/{i}-{n}.part').read_text('utf8')for n in range(6))
 r=ask('Editor de português. Liste erros concretos de gramática, palavras estrangeiras acidentais, fatos inventados ou falhas matemáticas com trecho literal. Até 90 palavras. Texto: '+t,280)
 Path(f'b15/{i}.review').write_text(r,'utf8')
if __name__=='__main__':
 with ThreadPoolExecutor(10) as ex:
  list(ex.map(part,[(i,n)for i in plans for n in range(6)]))
  list(ex.map(review,plans))
