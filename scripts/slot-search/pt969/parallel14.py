from parallel13 import *
ids=[92,187,271,540,631]
def revise(pair):
 i,n=pair
 p=Path('b14')/f'{i}-{n}.part'
 if p.exists():return
 title=plans[i].split('|')[n]
 name='Wild Bandito' if i in (540,631) or (i==92 and n<3) else 'Ganesha Gold'
 old=Path(f'b13/{i}-{n}.part').read_text('utf8').split('!!!')[0]
 ref=w if name=='Wild Bandito' else g+' A pedra azul fica abaixo da vermelha. A palma aberta fica ao lado da tromba.'
 prompt=f'''Reescreva em português do Brasil como editor, sem comentários. Apenas a seção {n+1}: {title}. Contexto: {angles[i]} Sumário: {plans[i]}. Não antecipe assuntos das outras seções. O rascunho tem erros, corrija. Não repita listas de elementos ou descrições, limite a dois detalhes visuais. Não invente fatos ou histórias reais. Sem publicidade ou apostas. Dê exemplo prático bem específico. Imagem de {name}: {ref} A primeira ilustração na seção 1 é larga, a segunda na seção 4 é quadrada. {'Inclua o nome '+name if n in (0,3) else 'Não repita o nome do jogo.'} {'Inclua a palavra Brasil num exemplo.' if n==1 else ''} Entregue 3 parágrafos de 85 palavras cada. Sem título, formatação, ponto e vírgula nem listas. Termine com ponto final. Rascunho: {old}'''
 t=ask(prompt,620);p.write_text(t,'utf8');print(i,n,words(t),flush=True)
if __name__=='__main__':
 with ThreadPoolExecutor(10) as ex:list(ex.map(revise,[(i,n)for i in ids for n in range(6)]))
