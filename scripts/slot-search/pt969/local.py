"""Brazilian editorial angles. Never invent local traffic or quotations."""
import hashlib
def local(j):
 k=j['site'].split('.')[0]
 hints={
 'ritmo777':['uma gravação curta encaminhada pelo WhatsApp no celular que perde quadros ao ser recortada','uma legenda em português do Brasil para um vídeo na tela do celular, com som desligado','o uso de print, pausa, moldura e quadro por quem explica o vídeo em um grupo brasileiro de família'],
 'luapg777':['grafia de uma palavra inglesa e o apelido em português usados na busca de uma conversa brasileira','uma foto com texto cortado no WhatsApp e o título completo que a pessoa digita na busca do celular','a diferença entre digitar sem acentos no celular e escrever a legenda em português do Brasil'],
 'nexopg':['um print de celular enviado por WhatsApp, com uma barra de navegação que ocupa parte da tela','uma mensagem de ajuda em português do Brasil para alguém que vê o mesmo desenho em outra tela','a mudança de proporções ao girar o celular ou ao abrir um print salvo na galeria'],
 'trevopg777':['a diferença entre tradução literal do inglês e uma frase que soa natural em português brasileiro','uma legenda curta para uma publicação brasileira de cultura visual, com revisão comentada','duas frases brasileiras sobre a mesma cena, explicando por que uma delas é ambígua'],
 'vivapg777':['uma mensagem de áudio de WhatsApp em português do Brasil destinada a alguém que não está vendo a imagem','um texto alternativo em português brasileiro para leitura por voz, com e sem o título ao lado','uma descrição para a tela do celular ao ar livre, comentando o que o leitor reconhece com pouco contraste']}
 special={'goal':'o ponto de vista de uma transmissão brasileira de futebol. Faça uma pequena narração de rádio com trave, goleiro, direita da tela e esquerda do goleiro.',
 'super-ace':'o ás no baralho conhecido no Brasil. Use espadas, copas, ouros e paus numa explicação de por que “as” e “ás” geram buscas diferentes.',
 'big-bass-bonanza':'o vocabulário da pescaria em português do Brasil. Explore peixe, pescador, vara e a diferença de sentido entre pescar e pegar na legenda.',
 'sweet-bonanza':'as diferenças de uso de bala, doce, fruta e pirulito em uma legenda em português do Brasil, sem presumir sabores.',
 'mines':'a diferença entre casa, quadradinho, mina e campo minado numa mensagem brasileira; use posições em uma folha quadriculada.',
 'joker':'o uso brasileiro de coringa, curinga, J e valete numa descrição de cartas. Não deduza funções pelas letras.',
 'wild-bandito':'como explicar a moldura de um print em português brasileiro, com foto de perfil, borda e enquadramento, distinguindo o desenho do músico da figura de um cartaz.',
 'money-coming':'como distinguir nome em inglês e um visor numérico em uma captura brasileira, com vírgula decimal, sem valores financeiros.',
 'aviama':'como uma pessoa no Brasil descreveria numa mensagem de voz um trecho de voo de uma gravação no celular, sem usar anglicismos como frame.',
 'gates-of-olympus':'o nome Olimpo em português brasileiro e a grafia em inglês para buscar a imagem correta na galeria.',
 'mahjong':'os termos peça, pedra, casa e fileira em português brasileiro para descrever a mesma área do desenho.'}
 n=int(j['id'],16)
 base=hints[k][n%3]
 extra=next((v for u,v in special.items()if u in j['path']),'')
 return f"""O público é do Brasil. Redija como matéria publicada no Brasil, sem português europeu. Prefira celular, tela, arquivo, aplicativo e usuário aos termos europeus. Desenvolva um exemplo brasileiro concreto com utilidade real no tema. Ponto de partida: {base}. {extra} Em pelo menos uma seção, apresente um antes e depois de uma frase como se escreveria ou falaria no Brasil. Inclua naturalmente uma menção ao Brasil, ao português brasileiro ou ao português do Brasil explicando a escolha de linguagem. Evite repetir o país, clichês, estatísticas locais inventadas, generalizações sobre brasileiros, referências regionais gratuitas ou promessas de tráfego."""
