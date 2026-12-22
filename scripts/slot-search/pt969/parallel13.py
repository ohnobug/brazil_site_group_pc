from desk import *
from concurrent.futures import ThreadPoolExecutor
angles={92:'Comparação prática das duas capas sem ler o nome. Alterne de uma para outra, contraste simetria, diagonais, gestos e silhuetas. Proponha teste de reconhecimento.',179:'Como encontrar Ganesha Gold entre arquivos e conversas antigas. Explique busca textual, nome do arquivo e variantes de grafia, roteiro com exemplos de nomes de arquivos.',187:'Tema de Ganesha Gold. Faça crítica de arte sobre a flor, as guirlandas, os gestos e a profundidade. Diferencie descrição e interpretação, sem inventar significados religiosos.',271:'Ganesha Gold no celular. Baixa visão, brilho, reflexos, zoom e leitura das formas em luz ambiente. Uma oficina de acessibilidade prática.',281:'Curiosidades de Wild Bandito. Um desafio de observação com perguntas e respostas justificadas sobre cartuchos e moedas, chamas e sombras, laço, moldura e objetos nas bordas.',501:'Tema de Wild Bandito. Analise como uma cena de ação parece um palco de teatro, do cenário ao figurino e iluminação, e o efeito do silêncio. Não atribua nacionalidade.',540:'Wild Bandito no celular: descobrir se imagem borrada vem da miniatura, da compressão de envio ou da captura. Explique dimensões, proporções e exemplos concretos.',631:'Como encontrar a imagem certa de Wild Bandito em uma coleção de capas sem título legível. Construa um índice por pistas visuais, etiquetas e pares de palavras para descrever a capa a outra pessoa.'}
g='Ganesha Gold: coroa com pedra vermelha e outra azul, orelhas rosas, tromba curvada, palma aberta, flor rosa na base, moedas soltas, fundo amarelo luminoso com desenho floral. Na arte larga há moldura roxa, guirlandas no alto e duas chamas junto à base. No quadrado a flor fica mais clara e há moeda no alto à direita.'
w='Wild Bandito: caveira de chapéu claro enorme, bigode e laço vermelho, paletó claro, duas armas apontadas para cantos superiores com clarões, cartuchos e moedas no ar, cortina escura no alto, flores roxas, velas amarelas e duas caveiras vermelhas na base, parcialmente cortadas nas laterais da versão quadrada.'
def ask(msg,tokens=3800):
 s=requests.Session();s.trust_env=False
 r=s.post('http://192.168.204.206:30000/v1/chat/completions',json={'model':'Qwen4-35B-A3B','messages':[dict(role='user',content=msg)],'temperature':.61,'max_tokens':tokens,'frequency_penalty':0,'repetition_penalty':1.06,'chat_template_kwargs':{'enable_thinking':False}},timeout=(8,420),allow_redirects=False)
 r.raise_for_status();return r.json()['choices'][0]['message']['content'].strip()
plans={
92:"Reconhecer pela silhueta do chapéu|Seguir a direção dos braços|Separar a cena do fundo pela luz|Reconhecer a coroa e a tromba|Comparar a posição de moedas e flores|Organizar um teste de reconhecimento com amigos",
179:"Começar pela grafia de Ganesha Gold|Pesquisar trechos do nome em conversas|Separar a data de envio da data do arquivo|Conferir a miniatura pela flor e a pedra azul|Escolher nomes de arquivo que facilitem a busca|Recuperar a referência após trocar de celular",
187:"A flor como base da figura|O ritmo das guirlandas no alto|A profundidade criada pela luz|O gesto da palma aberta no quadrado|As cores frias nas joias em contraste com o ouro|Limites de uma leitura cultural a partir da capa",
271:"Os reflexos na superfície da tela|A diferença entre aumentar o brilho e buscar sombra|O que se perde ao ampliar uma imagem|Como se orientar pela coroa no quadrado|Descrever a arte para quem usa leitor de tela|Testar legibilidade com outra pessoa",
281:"Como distinguir cartuchos e moedas|O que diferencia as velas dos clarões|Para onde apontam os braços|Por que o laço vermelho chama a atenção|Quantas caveiras aparecem nas bordas|Como organizar um desafio de observação",
501:"A cortina e o espaço cênico|O figurino em tons claros|A iluminação das velas|Um gesto de palco congelado|O som que o espectador imagina|Montagem de um pequeno cenário de papel",
540:"Quando a miniatura parece borrada|Como conferir dimensões em pixels|Comparar duas cópias após o envio|O que o formato quadrado corta|Reconhecer halos de compressão nas bordas|Guardar uma cópia nítida sem duplicar a galeria",
631:"Pistas para reconhecer o chapéu|Escolher palavras para cores e objetos|Separar etiquetas de nomes de arquivo|Diferenciar formatos pelo corte lateral|Criar um índice simples em português|Testar o índice com alguém que não viu a capa"}
def part(pair):
 i,n=pair
 p=Path('b13')/f'{i}-{n}.part'
 if p.exists():return
 a,b=('Wild Bandito','Ganesha Gold') if i==92 else (jobs[i]['games'][0][0],)*2
 name=a if n<3 else b
 title=plans[i].split('|')[n]
 msg=f"""Escreva só o trecho de uma reportagem brasileira sobre {angles[i]} O trecho trata exclusivamente de {title}. Arte de {name} disponível: {w if name.startswith('Wild') else g} Formato visto: {'largo' if n<3 else 'quadrado'}. Não invente fatos, cenas, fontes, estudos, pessoas, funções do jogo ou citações. Não trate de apostas. Desenvolva o raciocínio por meio de observações concretas, com um exemplo original. {'Mencione literalmente '+name if n in (0,3) else 'Evite apresentar a obra novamente.'} {'Inclua a palavra Brasil em um exemplo cotidiano plausível.' if n==1 else ''} Entregue apenas 3 parágrafos de 90 palavras cada em português brasileiro natural. Sem introdução geral, conclusão genérica, título, listas, marcação ou ponto e vírgula."""
 t=ask(msg,680);p.write_text(t,'utf8');print(i,n,len(t.split()),flush=True)
if __name__=='__main__':
 with ThreadPoolExecutor(12) as ex:list(ex.map(part,[(i,n) for i in plans for n in range(6)]))
