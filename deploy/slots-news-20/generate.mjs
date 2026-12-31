import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('.', import.meta.url).pathname.replace(/^\/(.:)/, '$1');
const profiles = join(root, 'profiles');
const media = join(root, 'media');
await mkdir(profiles, { recursive: true });
await mkdir(media, { recursive: true });

const sites = [
  ['girodoslots777.com.br', 'Giro dos Slots', 'Catálogo editorial', 0],
  ['slotbrasil777.com.br', 'Slot Brasil', 'Catálogo editorial', 1],
  ['rodadas777.com.br', 'Rodadas Brasil', 'Catálogo editorial', 2],
  ['jogatina777.com.br', 'Jogatina Brasil', 'Catálogo editorial', 3],
  ['premios777.com.br', 'Prêmios em Jogo', 'Catálogo editorial', 4],
  ['cassinobr777.com.br', 'Cassino BR em Foco', 'Catálogo editorial', 5],
  ['jackpotbr777.com.br', 'Jackpot BR Editorial', 'Catálogo editorial', 6],
  ['maquinas777.com.br', 'Máquinas em Foco', 'Catálogo editorial', 7],
  ['girorapido777.com.br', 'Giro Rápido Slots', 'Catálogo editorial', 8],
  ['jogomestre777.com.br', 'Jogo Mestre', 'Catálogo editorial', 9],
  ['slotmania777.com.br', 'Slotmania Brasil', 'Notícias e análises', 10],
  ['sortebrasil777.com.br', 'Sorte Brasil', 'Notícias e análises', 11],
  ['jogofeliz777.com.br', 'Jogo Feliz', 'Notícias e análises', 12],
  ['giropremiado777.com.br', 'Giro Premiado', 'Notícias e análises', 13],
  ['arena777.com.br', 'Arena dos Slots', 'Notícias e análises', 14],
  ['placar777.com.br', 'Placar dos Jogos', 'Notícias e análises', 15],
  ['roletabr777.com.br', 'Roleta BR em Pauta', 'Notícias e análises', 16],
  ['mundoslot777.com.br', 'Mundo Slot', 'Notícias e análises', 17],
  ['jogobr777.com.br', 'Jogo BR', 'Notícias e análises', 18],
  ['premioalto777.com.br', 'Prêmio Alto', 'Notícias e análises', 19],
];

const themes = [
  ['#0f2742', '#f4f7fb', '#d96b35', '#10243a', 'system-ui'],
  ['#20261f', '#f5f1e7', '#be6b2d', '#273022', 'Georgia'],
  ['#251b3f', '#f6f2fb', '#8e63c7', '#21163b', 'Trebuchet MS'],
  ['#132f35', '#eef7f5', '#d99145', '#12343a', 'Verdana'],
  ['#34211d', '#fff7ef', '#d45b45', '#36201b', 'Arial'],
  ['#15253b', '#f1f5f9', '#3a9d9a', '#15253b', 'system-ui'],
  ['#2a2338', '#f7f4fb', '#c36b9d', '#2b213b', 'Georgia'],
  ['#203329', '#f2f8f1', '#759c52', '#1f3428', 'Trebuchet MS'],
  ['#202b45', '#f3f6fc', '#e3a72f', '#1f2b45', 'Arial'],
  ['#30231c', '#fbf4ec', '#aa6d42', '#32231b', 'Georgia'],
  ['#192633', '#f1f7fa', '#e06d4b', '#192633', 'system-ui'],
  ['#202d26', '#f3f7f1', '#d09d35', '#1d2c25', 'Verdana'],
  ['#2a2140', '#f6f3fb', '#70a4d9', '#29203e', 'Trebuchet MS'],
  ['#172d37', '#eef7f7', '#df7850', '#172d37', 'Arial'],
  ['#34251c', '#fff8ef', '#d28c41', '#34251c', 'Georgia'],
  ['#182b42', '#f1f5fb', '#6a8bd4', '#182b42', 'system-ui'],
  ['#242329', '#f4f3f4', '#cf6b84', '#242329', 'Arial'],
  ['#19352f', '#f0f8f4', '#51a487', '#19352f', 'Trebuchet MS'],
  ['#2b223d', '#f8f4fc', '#c48be0', '#2b223d', 'Georgia'],
  ['#202a35', '#f2f6fa', '#e4a44a', '#202a35', 'system-ui'],
];

const logoVariants = ['reels','sun','compass','cards','crown','target','bolt','grid','orbit','star','dice','clover','wave','medal','hex','ring','tile','flag','knot','prism'];

const topics = [
  ['Mecânicas', 'Como ler as linhas de pagamento em um caça-níquel', 'Mecânicas e símbolos', 'a relação entre a grade, as linhas e a forma de formar combinações'],
  ['Mecânicas', 'Wild, Scatter e bônus: o papel de cada símbolo', 'Mecânicas e símbolos', 'as funções descritas para cada símbolo especial'],
  ['Mecânicas', 'Reels, colunas e linhas: o mapa de uma máquina', 'Mecânicas e símbolos', 'a estrutura visual que organiza os rolos de um jogo'],
  ['Mecânicas', 'Como funcionam as combinações em sequência', 'Mecânicas e símbolos', 'a diferença entre uma combinação isolada e uma sequência indicada na ficha'],
  ['Mecânicas', 'Símbolos premium e símbolos de valor básico', 'Mecânicas e símbolos', 'como as categorias de símbolos aparecem na apresentação do título'],
  ['Mecânicas', 'Multiplicadores e quando eles aparecem na ficha', 'Mecânicas e símbolos', 'a localização do multiplicador e as condições informadas pelo jogo'],
  ['Mecânicas', 'Recursos de expansão em grades de caça-níqueis', 'Mecânicas e símbolos', 'como uma grade pode mudar durante um recurso descrito pelo jogo'],
  ['Mecânicas', 'Bônus de escolha e caminhos alternativos', 'Mecânicas e símbolos', 'como ler telas de escolha sem presumir qual opção terá melhor resultado'],
  ['Conhecimento', 'Volatilidade explicada sem promessas de resultado', 'Conhecimento', 'o significado editorial de volatilidade e os limites dessa métrica'],
  ['Conhecimento', 'RTP e probabilidade: o que a ficha técnica realmente diz', 'Conhecimento', 'como interpretar RTP como informação estatística de longo prazo'],
  ['Conhecimento', 'O que muda entre uma grade 3x3 e uma grade de maneiras', 'Conhecimento', 'as diferenças de leitura entre linhas fixas e formas de pagamento'],
  ['Conhecimento', 'Gerador aleatório e independência entre rodadas', 'Conhecimento', 'por que uma rodada anterior não determina a próxima'],
  ['Conhecimento', 'Como identificar a versão de um jogo de slot', 'Conhecimento', 'os campos de versão, fornecedor e regras exibidos em uma ficha'],
  ['Conhecimento', 'O que é uma ficha técnica de caça-níquel', 'Conhecimento', 'quais informações merecem ser conferidas antes de comparar títulos'],
  ['Conhecimento', 'Diferença entre demonstração e jogo com dinheiro', 'Conhecimento', 'o que muda na interface e o que continua sendo apenas uma simulação'],
  ['Conhecimento', 'Por que o visual não explica toda a mecânica', 'Conhecimento', 'a distância entre tema, animação e regras efetivamente publicadas'],
  ['Guias', 'Giros grátis: como reconhecer a mecânica', 'Guias de leitura', 'os termos que normalmente descrevem uma rodada promocional ou um recurso'],
  ['Guias', 'Como conferir as regras exibidas na tela', 'Guias de leitura', 'um roteiro simples para localizar ajuda, tabela de pagamentos e configurações'],
  ['Guias', 'Como comparar dois jogos com o mesmo tema', 'Guias de leitura', 'um método para separar estética, grade, recursos e apresentação'],
  ['Guias', 'Perguntas para fazer antes de escolher um slot', 'Guias de leitura', 'perguntas práticas sobre clareza, ritmo e informação disponível'],
  ['Guias', 'Como ler uma tabela de pagamentos', 'Guias de leitura', 'a ordem de leitura de símbolos, valores e condições descritas'],
  ['Guias', 'O que observar em uma tela de bônus', 'Guias de leitura', 'os elementos que explicam uma tela especial sem criar expectativas de ganho'],
  ['Guias', 'Como organizar uma avaliação editorial de jogo', 'Guias de leitura', 'critérios que ajudam a registrar tema, controles, regras e experiência'],
  ['Guias', 'Glossário rápido de termos usados em slots', 'Guias de leitura', 'um vocabulário básico para acompanhar páginas de jogos e análises'],
  ['Avaliações', 'Avaliação editorial: tema, ritmo e clareza de uma máquina', 'Avaliações', 'um modelo de leitura que prioriza informação clara e navegação previsível'],
  ['Avaliações', 'Como comparar dois jogos sem olhar só para o visual', 'Avaliações', 'critérios de comparação que não dependem de uma preferência estética'],
  ['Avaliações', 'O que torna uma interface de slot fácil de entender', 'Avaliações', 'hierarquia, contraste, controles e acesso rápido às regras'],
  ['Avaliações', 'Como descrever a experiência de um jogo sem exagero', 'Avaliações', 'linguagem precisa para diferenciar observação, contexto e opinião editorial'],
  ['Avaliações', 'Tema, trilha e animação: o papel da apresentação', 'Avaliações', 'como elementos de apresentação apoiam ou atrapalham a leitura da mecânica'],
  ['Avaliações', 'Critérios para uma ficha de jogo bem organizada', 'Avaliações', 'os campos que tornam uma ficha comparável e fácil de consultar'],
  ['Avaliações', 'Como avaliar a navegação em dispositivos móveis', 'Avaliações', 'tamanho de controles, legibilidade e acesso às informações em telas pequenas'],
  ['Avaliações', 'Uma leitura crítica de recursos automáticos', 'Avaliações', 'como explicar recursos de interface sem apresentar automação como estratégia'],
  ['Responsabilidade', 'Checklist para uma leitura responsável de slots', 'Responsabilidade', 'limites de tempo, clareza de regras e cuidado com mensagens de urgência'],
  ['Responsabilidade', 'Idade, acesso e informação antes de jogar', 'Responsabilidade', 'por que avisos de idade e condições locais precisam estar visíveis'],
  ['Responsabilidade', 'Como reconhecer uma promessa que não pode ser comprovada', 'Responsabilidade', 'sinais de linguagem absoluta e formas mais honestas de apresentar um recurso'],
  ['Responsabilidade', 'Pausas e limites em uma rotina de entretenimento', 'Responsabilidade', 'a importância de estabelecer limites pessoais e interromper quando necessário'],
  ['Responsabilidade', 'Onde procurar ajuda quando o jogo deixa de ser lazer', 'Responsabilidade', 'a orientação para procurar serviços locais e apoio de pessoas de confiança'],
  ['Redação', 'Como trabalhamos as análises e atualizações da redação', 'Redação', 'o processo editorial usado para revisar termos, imagens e datas'],
  ['Redação', 'Como selecionamos imagens para uma ficha de jogo', 'Redação', 'critérios de contexto, acessibilidade e identificação das ilustrações'],
  ['Redação', 'Como corrigimos uma informação publicada', 'Redação', 'o registro de correções e a diferença entre atualização e alteração de opinião'],
  ['Redação', 'Por que separamos fato, descrição e comentário', 'Redação', 'uma estrutura que deixa claro o que vem da ficha e o que é leitura da redação'],
  ['Redação', 'Como manter um glossário consistente', 'Redação', 'a escolha de termos em português do Brasil para evitar confusão entre páginas'],
  ['Notícias', 'O vocabulário dos slots muda com cada nova mecânica', 'Notícias e contexto', 'como recursos novos influenciam a forma de explicar um catálogo'],
  ['Notícias', 'O que observar quando um catálogo recebe um novo título', 'Notícias e contexto', 'os dados básicos que ajudam a registrar uma novidade sem antecipar avaliações'],
  ['Notícias', 'Atualizações de interface que merecem atenção', 'Notícias e contexto', 'mudanças de navegação, tabela de pagamentos e textos de ajuda'],
  ['Notícias', 'Por que fornecedores usam nomes diferentes para recursos parecidos', 'Notícias e contexto', 'a variedade de nomes para uma mesma ideia e a necessidade de consultar regras'],
  ['Notícias', 'Como uma nova arte muda a primeira impressão de um slot', 'Notícias e contexto', 'a influência visual sem confundir apresentação com funcionamento'],
  ['Notícias', 'O que uma atualização de ficha deve informar', 'Notícias e contexto', 'data, versão e campos modificados quando uma descrição pública é revisada'],
  ['Notícias', 'Tendências de design nas telas de jogos de slot', 'Notícias e contexto', 'padrões visuais que aparecem em interfaces recentes e como lê-los'],
  ['Notícias', 'Como acompanhar novidades sem transformar rumor em fato', 'Notícias e contexto', 'uma rotina de verificação para separar anúncio, ficha publicada e especulação'],
];

const intros = [
  'Uma leitura independente para quem quer entender símbolos, mecânicas e linguagem de caça-níqueis com calma.',
  'Informação em português do Brasil sobre jogos de slot, com fichas claras, contexto e critérios editoriais.',
  'Um caderno de jogos que separa tema, regras e experiência de leitura sem prometer resultados.',
  'Notícias e análises para acompanhar o universo dos slots com mais contexto e menos ruído.',
];

// Each site has its own editorial voice. Keeping these fields separate from the
// topic list makes the generated pages meaningfully different while preserving
// the same useful coverage across the network.
const voices = [
  { label: 'leitura técnica', opening: 'A redação começa pelo desenho da grade e pela forma como a ficha apresenta cada recurso.', method: 'Organizamos a explicação em passos curtos, sempre ligando o termo à tela onde ele aparece.', example: 'Um exemplo de combinação é usado apenas para mostrar a regra descrita, nunca para sugerir um resultado.', closing: 'Quando a ficha não esclarece um ponto, registramos a dúvida e indicamos onde confirmar a informação.', signal: 'clareza antes da pressa' },
  { label: 'caderno de comparação', opening: 'Este caderno compara jogos pelo que pode ser observado: grade, controles, símbolos e textos de ajuda.', method: 'A leitura separa apresentação visual, mecânica e condições informadas pelo próprio título.', example: 'As comparações partem de dois campos equivalentes para que tema e preferência pessoal não escondam diferenças práticas.', closing: 'A conclusão fica restrita ao que foi publicado e à data em que a ficha foi consultada.', signal: 'comparar com o mesmo critério' },
  { label: 'mapa das rodadas', opening: 'O ponto de partida aqui é o caminho que uma rodada percorre na interface, do botão à mensagem final.', method: 'Descrevemos a sequência de ações para que o leitor consiga localizar cada etapa sem depender de suposições.', example: 'Quando um recurso muda a grade ou os símbolos, explicamos o antes e o depois em linguagem direta.', closing: 'Uma rodada anterior não funciona como previsão, por isso o texto mantém regra e acaso em lugares diferentes.', signal: 'seguir a sequência da tela' },
  { label: 'observatório de fichas', opening: 'O observatório acompanha os campos que normalmente ficam espalhados entre a ficha e a tela de ajuda.', method: 'Reunimos nome do fornecedor, versão, tabela e recursos para dar contexto ao vocabulário.', example: 'Cada termo novo vem acompanhado do campo em que ele pode ser conferido pelo leitor.', closing: 'Se duas versões usam o mesmo nome para coisas diferentes, a página deixa a diferença explícita.', signal: 'conferir o campo de origem' },
  { label: 'revista de símbolos', opening: 'A revista olha primeiro para a linguagem visual e depois confere o que as regras dizem sobre ela.', method: 'Separar símbolo, valor e condição ajuda a evitar que uma animação pareça uma promessa.', example: 'Descrevemos um ícone pela função publicada, sem atribuir poderes que a ficha não menciona.', closing: 'O texto termina com perguntas que ajudam a revisar a informação em outra versão do jogo.', signal: 'símbolo explicado pela regra' },
  { label: 'guia de contexto', opening: 'Este guia coloca cada mecânica dentro do contexto de uso, da primeira tela ao aviso de responsabilidade.', method: 'A explicação alterna definição, localização na interface e limite do que pode ser concluído.', example: 'Quando citamos uma métrica, mostramos o que ela mede e também o que ela não consegue dizer.', closing: 'A leitura continua útil mesmo quando o título ou a interface recebem uma atualização.', signal: 'contexto para cada termo' },
  { label: 'arquivo de recursos', opening: 'O arquivo registra recursos de slot como peças de uma ficha que precisa ser consultável depois.', method: 'Usamos subtítulos e listas para separar funcionamento, nomenclatura e observações de versão.', example: 'Uma mudança de recurso é descrita como alteração de interface, sem transformar a novidade em indicação de uso.', closing: 'A data da consulta acompanha o texto para que uma correção futura possa ser localizada.', signal: 'registrar para consultar depois' },
  { label: 'leitura de interface', opening: 'A redação observa como uma pessoa encontra regras, configurações e avisos em uma tela pequena.', method: 'Cada explicação passa por legibilidade, ordem dos controles e clareza do texto apresentado.', example: 'O exemplo considera o caminho de navegação e não o resultado de uma rodada específica.', closing: 'Se o acesso à informação exige muitos passos, isso aparece como observação editorial.', signal: 'informação fácil de encontrar' },
  { label: 'pauta de mecânicas', opening: 'A pauta transforma termos de mecânica em perguntas que uma ficha pública consegue responder.', method: 'Começamos pelo nome do recurso e seguimos até a condição que o ativa, quando ela está descrita.', example: 'A redação contrasta uma explicação curta com a redação original para reduzir interpretações soltas.', closing: 'O que não está publicado fica identificado como lacuna, sem preenchimento inventado.', signal: 'perguntar antes de concluir' },
  { label: 'caderno de acessibilidade', opening: 'Este caderno considera também quem lê em celular, usa zoom ou precisa de textos mais objetivos.', method: 'A análise combina conteúdo e forma, destacando contraste, hierarquia e nomes consistentes.', example: 'Uma tela de bônus é descrita por seus rótulos e controles para que a explicação possa ser conferida.', closing: 'A experiência visual é registrada como observação, não como medida de probabilidade.', signal: 'ler sem perder os detalhes' },
  { label: 'painel de dados', opening: 'O painel começa pelos dados que podem ser comparados entre fichas e versões do mesmo título.', method: 'RTP, volatilidade, grade e recursos aparecem com uma definição e uma nota sobre seus limites.', example: 'Os números entram como contexto estatístico e nunca como previsão de uma sessão individual.', closing: 'Quando um dado não traz fonte ou versão, o painel recomenda não tratá-lo como definitivo.', signal: 'dado com limite declarado' },
  { label: 'rota editorial', opening: 'A rota editorial acompanha o leitor da descoberta de um título até a conferência das regras.', method: 'Cada seção responde uma pergunta prática e aponta o próximo lugar da interface para consultar.', example: 'A narrativa usa um percurso de navegação para explicar o recurso sem fazer propaganda dele.', closing: 'O fechamento resume o que foi verificado e o que ainda depende do serviço responsável.', signal: 'um passo claro depois do outro' },
  { label: 'boletim de atualização', opening: 'O boletim trata mudanças de catálogo e interface como registros que precisam de data e versão.', method: 'Separamos o que mudou, onde a mudança aparece e como o leitor pode confirmar o anúncio.', example: 'A comparação entre antes e depois fica limitada aos elementos publicados, sem especulação sobre impacto.', closing: 'Uma atualização só entra como fato depois que a fonte correspondente pode ser consultada.', signal: 'mudança com data e fonte' },
  { label: 'mesa de revisão', opening: 'A mesa de revisão procura frases ambíguas e troca atalhos por explicações que possam ser verificadas.', method: 'Cada parágrafo distingue descrição, contexto e comentário para preservar a origem de cada afirmação.', example: 'Um termo promocional é traduzido para sua função observável antes de ser incluído na análise.', closing: 'A versão final prefere reconhecer uma incerteza a completar a frase com uma suposição.', signal: 'revisar antes de publicar' },
  { label: 'diário de navegação', opening: 'O diário registra como uma página se apresenta quando o leitor chega sem conhecer o título.', method: 'Observamos menus, filtros, tabela de pagamentos e mensagens de ajuda em uma ordem reproduzível.', example: 'A descrição de um recurso acompanha o clique que o revela, sem atribuir significado à animação isolada.', closing: 'O registro ajuda a repetir a consulta depois de uma mudança de layout ou de versão.', signal: 'navegar e registrar' },
  { label: 'foco em linguagem', opening: 'Este espaço presta atenção às palavras usadas por fornecedores, fichas e interfaces de jogos.', method: 'Definimos o termo, apontamos sinônimos comuns e mostramos onde a nomenclatura pode variar.', example: 'Quando duas expressões parecem equivalentes, a análise explica a diferença antes de aproximá-las.', closing: 'A escolha de palavras é mantida estável entre páginas para facilitar buscas e comparações.', signal: 'palavra precisa, leitura melhor' },
  { label: 'arquivo de responsabilidade', opening: 'O arquivo inclui responsabilidade como parte da ficha, junto com mecânica e apresentação.', method: 'Avisos de idade, limites e linguagem de urgência são tratados como informação que merece destaque.', example: 'Um recurso é descrito por sua função e acompanhado do lembrete de que acaso não pode ser controlado.', closing: 'A publicação sugere pausas e fontes de apoio quando o entretenimento deixa de ser confortável.', signal: 'informação e cuidado juntos' },
  { label: 'sala de testes', opening: 'A sala de testes verifica se a interface explica o que promete mostrar e se os controles respondem ao contexto.', method: 'A leitura combina uma checagem de conteúdo com uma checagem de percurso e consistência.', example: 'O exemplo reproduz uma ação de leitura, como abrir a ajuda, em vez de encenar uma vitória.', closing: 'O resultado da revisão é uma lista de observações que pode ser reavaliada com outra versão.', signal: 'testar a explicação' },
  { label: 'ponto de vista local', opening: 'O ponto de vista local usa português do Brasil e exemplos de navegação que façam sentido para esse público.', method: 'Termos técnicos recebem uma explicação curta antes de aparecerem em comparações ou listas.', example: 'A redação diferencia informação geral de condições locais que precisam ser consultadas no serviço.', closing: 'A página mantém o leitor no controle da consulta, sem criar urgência ou promessa.', signal: 'falar claro para quem lê aqui' },
  { label: 'linha do tempo', opening: 'A linha do tempo acompanha como uma ficha muda, desde a primeira publicação até uma revisão posterior.', method: 'Registramos versão, data e tipo de alteração para que o leitor entenda a evolução do texto.', example: 'Uma diferença entre versões é apresentada como histórico, sem presumir que ela altere o acaso.', closing: 'O arquivo fica aberto a correções quando uma fonte pública atualizar seus próprios dados.', signal: 'entender o que mudou' },
];

const lenses = [
  'A pergunta central é onde esta informação aparece na interface.',
  'A comparação fica mais segura quando usa a mesma versão e a mesma fonte.',
  'Uma descrição visual precisa ser conferida junto com a regra correspondente.',
  'O leitor pode anotar a data e repetir a consulta se a tela mudar.',
  'O nome do recurso ajuda na busca, mas não substitui a ficha técnica.',
  'A explicação deve continuar válida mesmo quando o tema do jogo for diferente.',
  'A redação distingue uma observação de uma conclusão que exigiria mais dados.',
  'Uma lista curta de perguntas costuma revelar o que a página ainda não explica.',
  'O contexto de uma métrica importa tanto quanto o número apresentado.',
  'A interface pode ser rápida e ainda assim precisa mostrar suas regras.',
  'Nenhum recurso descrito aqui transforma aleatoriedade em previsão.',
  'O melhor registro é aquele que outra pessoa consegue conferir na mesma tela.',
];

// The network now has separate subject matter for every domain. Each blueprint
// contains five original editorial subjects, expanded into ten useful formats.
// This keeps the article count stable without reusing one shared article corpus.
const articleViews = [
  { prefix: 'Guia de base', opening: 'Começamos pela definição que o leitor precisa ter em mãos.', method: 'A explicação segue uma ordem simples para que a consulta possa ser repetida.', check: 'Anotar o termo principal antes de comparar páginas.' },
  { prefix: 'Checklist de consulta', opening: 'A página funciona como uma lista curta de pontos verificáveis.', method: 'Cada item responde uma pergunta objetiva e deixa claro onde procurar a resposta.', check: 'Marcar apenas o que está confirmado na ficha consultada.' },
  { prefix: 'Comparação editorial', opening: 'A leitura coloca duas situações lado a lado sem misturar dados de versões diferentes.', method: 'O critério permanece igual nos dois lados para que a conclusão seja justa.', check: 'Usar a mesma versão e a mesma data nas duas referências.' },
  { prefix: 'Exemplo de leitura', opening: 'Um exemplo de navegação mostra como o termo aparece em uma situação concreta.', method: 'O exemplo explica a interface e não transforma um resultado isolado em evidência.', check: 'Separar o exemplo didático do resultado de qualquer rodada.' },
  { prefix: 'Notas técnicas', opening: 'As notas registram detalhes que costumam ficar escondidos em menus ou rodapés.', method: 'A redação liga cada detalhe ao campo onde ele pode ser conferido.', check: 'Guardar a versão da tela junto com a observação.' },
  { prefix: 'Perguntas frequentes', opening: 'Reunimos as dúvidas que aparecem quando o leitor encontra esse assunto pela primeira vez.', method: 'Cada resposta distingue fato publicado, contexto e ponto que ainda precisa de confirmação.', check: 'Não preencher uma lacuna com uma suposição.' },
  { prefix: 'Glossário aplicado', opening: 'O vocabulário é apresentado dentro de uma frase de uso, em vez de ficar isolado.', method: 'A definição vem acompanhada de um limite para evitar interpretações exageradas.', check: 'Conferir se o mesmo termo mantém o mesmo sentido na versão consultada.' },
  { prefix: 'Como revisar', opening: 'A revisão procura inconsistências entre título, ficha, menu e texto de ajuda.', method: 'O percurso de checagem torna a correção visível para quem quiser repetir o processo.', check: 'Registrar a fonte da correção e a data em que ela foi feita.' },
  { prefix: 'Erros de interpretação', opening: 'Esta leitura começa pelos atalhos que mais confundem quem está conhecendo o tema.', method: 'Cada atalho é substituído por uma observação que pode ser conferida na tela.', check: 'Desconfiar de frases absolutas e procurar a regra correspondente.' },
  { prefix: 'Resumo para consulta', opening: 'O resumo reúne as informações essenciais para uma leitura rápida e responsável.', method: 'O texto final mantém a distinção entre apresentação, funcionamento e contexto.', check: 'Voltar à ficha quando uma atualização alterar o recurso descrito.' },
];

const siteBlueprints = [
  {
    label: 'mecânicas e símbolos',
    intro: 'Giro dos Slots mantém um dicionário prático de grades, símbolos e recursos de caça-níqueis.',
    method: 'A redação descreve a regra publicada antes de comentar a aparência da tela.',
    evidence: 'A fonte principal é a ficha técnica ou a ajuda exibida pelo próprio título.',
    rule: 'Uma característica visual não serve como garantia de resultado.',
    headings: ['Mapa da mecânica', 'Onde a regra aparece', 'Limites da leitura'],
    seeds: [
      { category: 'Mecânicas', title: 'Linhas fixas e formas de pagamento', fact: 'Linhas fixas ocupam posições definidas, enquanto formas de pagamento podem contar combinações por agrupamento ou direção.', example: 'A comparação deve começar pelo diagrama que a ficha mostra ao lado da grade.', check: 'identificar a estrutura de pagamento antes de contar símbolos' },
      { category: 'Mecânicas', title: 'Wild como substituto de símbolo', fact: 'O termo Wild pode indicar substituição, mas a ficha também pode impor exceções para Scatter, bônus ou símbolos especiais.', example: 'Uma tabela de pagamentos ajuda a separar a função do Wild do valor dos símbolos que ele substitui.', check: 'procurar as exceções descritas para o Wild' },
      { category: 'Mecânicas', title: 'Scatter e entrada de bônus', fact: 'Scatter costuma ser explicado junto da condição que abre uma rodada especial, e essa condição varia entre títulos.', example: 'O leitor deve conferir quantidade, posição e mensagem da tela em vez de deduzir a regra pela animação.', check: 'registrar a condição de ativação exatamente como publicada' },
      { category: 'Mecânicas', title: 'Multiplicadores dentro da ficha', fact: 'Um multiplicador só pode ser explicado com segurança quando a ficha informa em que etapa ele atua e quais combinações alcança.', example: 'A redação separa o número exibido do contexto em que ele é aplicado.', check: 'ligar o multiplicador à etapa da rodada que o apresenta' },
      { category: 'Mecânicas', title: 'Expansão de grade durante um recurso', fact: 'Alguns recursos alteram linhas, colunas ou posições por um período indicado nas regras.', example: 'O antes e o depois da grade são descritos para que a mudança fique verificável.', check: 'anotar qual parte da grade muda e por quanto tempo' },
    ],
  },
  {
    label: 'português brasileiro',
    intro: 'Slot Brasil acompanha como jogos de slot são explicados e localizados para quem lê em português do Brasil.',
    method: 'O foco está na clareza das palavras, dos formatos numéricos e dos avisos que acompanham a interface.',
    evidence: 'A revisão compara o texto original da tela com a versão apresentada ao leitor brasileiro.',
    rule: 'Localização boa facilita o entendimento sem alterar a regra do jogo.',
    headings: ['Ler em português', 'Detalhes de localização', 'O que precisa de fonte'],
    seeds: [
      { category: 'Redação', title: 'Termos de slot que pedem tradução cuidadosa', fact: 'Palavras como Wild, Scatter e Free Spins aparecem em muitas interfaces, mas sua função precisa ser explicada em português simples.', example: 'Um glossário pode manter o termo original entre parênteses e descrever a ação correspondente.', check: 'preservar o termo técnico sem deixar a definição implícita' },
      { category: 'Redação', title: 'Formato brasileiro de datas e números', fact: 'Datas, separadores decimais e valores monetários podem mudar de leitura quando a interface troca de idioma.', example: 'Uma revisão confere a ordem da data e a pontuação usada em cada número.', check: 'conferir data, separador decimal e símbolo monetário' },
      { category: 'Redação', title: 'Avisos de idade em português claro', fact: 'Um aviso de idade precisa ser visível e compreensível para cumprir sua função informativa.', example: 'A redação observa posição, contraste e vocabulário do aviso, sem usar o alerta como decoração.', check: 'verificar se o aviso aparece antes da navegação principal' },
      { category: 'Conhecimento', title: 'Diferença entre tradução e adaptação', fact: 'Traduzir uma palavra não é o mesmo que adaptar uma instrução para o contexto de quem vai lê-la.', example: 'A análise aponta quando uma frase ficou literal demais para explicar a ação do controle.', check: 'comparar o sentido da instrução, não apenas as palavras' },
      { category: 'Redação', title: 'Consistência de nomes entre menus', fact: 'Um mesmo recurso precisa manter o nome ou explicar a mudança para não criar duas funções aparentes.', example: 'A revisão percorre botão, ajuda e tabela de pagamentos em uma única sessão.', check: 'usar uma lista de termos aprovados para toda a interface' },
    ],
  },
  {
    label: 'fluxo de rodadas',
    intro: 'Rodadas Brasil descreve o caminho que uma pessoa percorre na interface, do preparo da tela ao resumo da rodada.',
    method: 'Cada artigo registra uma sequência observável e separa ação, mensagem e interpretação.',
    evidence: 'Os exemplos vêm de menus, botões, telas de ajuda e resumos que podem ser conferidos no momento da consulta.',
    rule: 'Uma sequência de interface não muda a independência entre rodadas.',
    headings: ['A sequência da tela', 'O que aparece em cada etapa', 'Onde termina a observação'],
    seeds: [
      { category: 'Guias', title: 'Conferência antes de iniciar uma rodada', fact: 'A tela inicial pode apresentar saldo, configuração, tabela e avisos antes de qualquer comando.', example: 'O roteiro começa pelo que está visível antes do botão principal ser acionado.', check: 'ler os avisos antes de seguir para a próxima tela' },
      { category: 'Guias', title: 'Linha do tempo de um giro', fact: 'Uma animação pode ter começo, transição e resultado, cada qual com uma mensagem diferente.', example: 'A descrição acompanha a ordem visual sem transformar o ritmo da animação em uma métrica.', check: 'separar transição gráfica do resultado exibido' },
      { category: 'Guias', title: 'Como ler a tela de resultado', fact: 'O resumo de uma rodada pode reunir símbolos, recurso acionado, valor apresentado e botão de continuidade.', example: 'A análise lista os campos na ordem em que aparecem para reduzir confusão.', check: 'registrar todos os campos antes de fechar a tela' },
      { category: 'Guias', title: 'Entrada e saída de uma tela de bônus', fact: 'Uma tela especial costuma ter mensagem de entrada, instrução própria e condição de encerramento.', example: 'O leitor acompanha as três mensagens em vez de olhar somente para a animação central.', check: 'anotar como o recurso começa e como a tela informa seu fim' },
      { category: 'Redação', title: 'Diário de uma consulta reproduzível', fact: 'Uma boa anotação registra versão, dispositivo, caminho de menus e data da leitura.', example: 'O diário permite que outra pessoa repita o percurso sem depender de memória.', check: 'guardar o percurso e a data junto com a observação' },
    ],
  },
  {
    label: 'primeiros passos e acessibilidade',
    intro: 'Jogatina Brasil prepara guias para quem está conhecendo slots e precisa de uma interface compreensível.',
    method: 'Os textos priorizam vocabulário, controles, contraste e diferenças entre demonstração e uso com dinheiro.',
    evidence: 'A redação observa o percurso de uma pessoa iniciante e aponta onde uma instrução pode falhar.',
    rule: 'Facilidade de uso não é promessa de resultado.',
    headings: ['Começar sem atalhos', 'Conferir a acessibilidade', 'Escolher informação confiável'],
    seeds: [
      { category: 'Guias', title: 'Glossário para a primeira visita', fact: 'Uma primeira visita costuma reunir termos de grade, símbolo, bônus, aposta e tabela.', example: 'O glossário apresenta cada palavra junto de uma pergunta que o leitor pode responder na tela.', check: 'definir o termo antes de comparar dois jogos' },
      { category: 'Guias', title: 'Controles que precisam de espaço', fact: 'Botões pequenos ou muito próximos podem dificultar a leitura e a navegação em celular.', example: 'A avaliação observa tamanho, distância e retorno visual depois do toque.', check: 'testar o controle com zoom e em tela estreita' },
      { category: 'Avaliações', title: 'Áudio, animação e redução de movimento', fact: 'Preferências de som e movimento mudam a experiência sem alterar as regras descritas.', example: 'O texto registra se a interface oferece controles claros para essas preferências.', check: 'procurar configurações de som, animação e contraste' },
      { category: 'Conhecimento', title: 'Demonstração e ambiente com dinheiro', fact: 'Uma demonstração pode simular telas e recursos, enquanto condições financeiras pertencem a outro contexto.', example: 'A comparação lista o que é igual na interface e o que precisa ser conferido separadamente.', check: 'não tratar a demonstração como prova de resultado' },
      { category: 'Responsabilidade', title: 'Pausas para uma rotina de entretenimento', fact: 'Pausas e limites pessoais ajudam a manter a atividade dentro do propósito de lazer.', example: 'O guia sugere sinais práticos para interromper a consulta e buscar apoio quando necessário.', check: 'definir limite de tempo antes de começar' },
    ],
  },
  {
    label: 'tabelas e recompensas',
    intro: 'Prêmios em Jogo ensina a ler tabelas, símbolos e mensagens de recompensa sem confundir valor mostrado com promessa.',
    method: 'A redação parte do quadro de pagamentos e segue até as condições que ativam cada recurso.',
    evidence: 'As explicações usam a ordem, os rótulos e as notas disponíveis na ficha consultada.',
    rule: 'Um valor na tabela descreve uma regra e não garante que ela aconteça em uma rodada.',
    headings: ['Ler a tabela', 'Entender a condição', 'Separar valor e expectativa'],
    seeds: [
      { category: 'Conhecimento', title: 'Ordem de leitura de uma tabela de pagamentos', fact: 'A tabela costuma agrupar símbolos, combinações e valores em uma sequência própria.', example: 'A análise começa pelo cabeçalho e depois confere cada nota associada ao quadro.', check: 'ler cabeçalho, símbolo, combinação e observação' },
      { category: 'Mecânicas', title: 'Símbolos premium e símbolos básicos', fact: 'A classificação de símbolos faz sentido apenas dentro da tabela e das regras daquele título.', example: 'O texto compara duas linhas da tabela sem importar valores de outro jogo.', check: 'não transportar a hierarquia de um título para outro' },
      { category: 'Mecânicas', title: 'Recompensa de um recurso especial', fact: 'Um recurso pode ter sua própria tabela, contador ou condição de encerramento.', example: 'O leitor registra a mensagem que explica a recompensa antes de interpretar a animação.', check: 'localizar a regra específica do recurso especial' },
      { category: 'Mecânicas', title: 'Rótulos usados para giros grátis', fact: 'Expressões parecidas podem indicar condições diferentes, como entrada, quantidade ou repetição de uma rodada especial.', example: 'A redação compara o rótulo com o texto de ajuda ao lado.', check: 'conferir o que o rótulo inclui e o que deixa de fora' },
      { category: 'Responsabilidade', title: 'Como ler limites e valores máximos', fact: 'Um limite apresentado na ficha precisa ser lido com sua unidade, condição e período de referência.', example: 'O texto evita resumir um limite em uma frase que esconda a condição.', check: 'registrar unidade, período e condição do limite' },
    ],
  },
  {
    label: 'contexto de cassinos brasileiros',
    intro: 'Cassino BR em Foco verifica quais informações pertencem ao jogo e quais dependem do serviço que o apresenta.',
    method: 'Os artigos distinguem ficha do título, termos do serviço, suporte e avisos de responsabilidade.',
    evidence: 'A redação procura a fonte de cada afirmação em páginas institucionais, menus e documentos públicos.',
    rule: 'Um texto informativo não substitui as regras locais nem o atendimento do serviço responsável.',
    headings: ['Separar as camadas', 'Encontrar a fonte', 'Saber o que falta'],
    seeds: [
      { category: 'Conhecimento', title: 'Informação do jogo e informação do serviço', fact: 'Nome do fornecedor, regra do título e condição do serviço podem aparecer em lugares diferentes.', example: 'A análise cria duas colunas para evitar que uma política seja atribuída ao jogo.', check: 'identificar de quem é cada informação' },
      { category: 'Responsabilidade', title: 'Onde localizar termos de uso', fact: 'Termos de uso explicam acesso, idade, suporte e limites que não cabem na tabela de pagamentos.', example: 'O roteiro aponta o link institucional e registra a data da consulta.', check: 'abrir os termos antes de concluir sobre uma condição' },
      { category: 'Responsabilidade', title: 'Avisos de idade e acesso', fact: 'Avisos de idade precisam estar visíveis e não devem ser substituídos por uma frase promocional.', example: 'A redação verifica posição, contraste e relação entre aviso e navegação.', check: 'confirmar que o aviso aparece no contexto correto' },
      { category: 'Responsabilidade', title: 'Canais de suporte e ajuda', fact: 'Um canal de suporte deve informar como pedir ajuda, acompanhar uma solicitação e consultar limites.', example: 'A comparação olha para o caminho até o suporte, não para a promessa de resposta.', check: 'anotar o canal, o horário e o tipo de atendimento indicado' },
      { category: 'Redação', title: 'Como citar uma fonte institucional', fact: 'Uma citação útil inclui nome da página, data e trecho que sustenta a afirmação editorial.', example: 'O artigo deixa separado o que veio da fonte e o que foi observação da redação.', check: 'guardar página e data junto com a citação' },
    ],
  },
  {
    label: 'matemática de slots',
    intro: 'Jackpot BR Editorial transforma RTP, volatilidade e aleatoriedade em conceitos que podem ser consultados sem promessa.',
    method: 'Cada métrica vem com definição, escala de leitura e um limite explícito.',
    evidence: 'Os exemplos usam fichas técnicas e explicações estatísticas gerais, nunca uma sequência de resultados individuais.',
    rule: 'Estatística de longo prazo não prevê a próxima rodada.',
    headings: ['Definir a métrica', 'Ler com escala', 'Evitar a previsão'],
    seeds: [
      { category: 'Conhecimento', title: 'RTP como informação de longo prazo', fact: 'RTP é uma medida estatística descrita para um conjunto muito grande de rodadas, não para uma sessão isolada.', example: 'A redação coloca o número ao lado do horizonte estatístico e do fornecedor da informação.', check: 'não traduzir RTP em garantia individual' },
      { category: 'Conhecimento', title: 'Volatilidade em linguagem simples', fact: 'Volatilidade ajuda a descrever como resultados podem se distribuir, mas não informa quando um evento vai acontecer.', example: 'O texto combina a definição com o aviso de que a métrica não é um relógio.', check: 'separar descrição de frequência e previsão' },
      { category: 'Conhecimento', title: 'Frequência de acerto e tamanho da amostra', fact: 'Uma frequência observada depende do número de casos e do período em que os dados foram coletados.', example: 'A comparação mostra por que duas amostras pequenas podem parecer diferentes.', check: 'informar tamanho e período da amostra' },
      { category: 'Conhecimento', title: 'Independência entre rodadas', fact: 'Em um gerador aleatório, uma rodada anterior não cria uma dívida nem uma vantagem para a seguinte.', example: 'A explicação usa uma sequência fictícia apenas para mostrar o erro de leitura.', check: 'não usar sequência passada como previsão' },
      { category: 'Redação', title: 'Como citar números com responsabilidade', fact: 'Um número técnico precisa de unidade, fonte, versão e contexto para ser interpretado.', example: 'A redação reescreve frases absolutas como descrições limitadas ao dado disponível.', check: 'acompanhar o número com fonte e contexto' },
    ],
  },
  {
    label: 'arquitetura de máquinas',
    intro: 'Máquinas em Foco explica a estrutura de grades, rolos, versões e geradores usada nas fichas de jogos.',
    method: 'O conteúdo desmonta a interface em componentes técnicos e reconstrói a relação entre eles.',
    evidence: 'A redação usa diagramas, nomes de versão e campos de ajuda que o fornecedor publica.',
    rule: 'Arquitetura da interface não permite controlar o resultado.',
    headings: ['As peças da máquina', 'Como os componentes conversam', 'O que a arquitetura não diz'],
    seeds: [
      { category: 'Mecânicas', title: 'Rolos, colunas e grade visível', fact: 'Rolos e colunas descrevem partes da apresentação, enquanto a grade pode ter regras próprias de preenchimento.', example: 'O artigo desenha a relação entre essas peças sem presumir que toda grade funciona igual.', check: 'distinguir rolo, coluna, linha e posição' },
      { category: 'Mecânicas', title: 'Maneiras de formar combinações', fact: 'Uma máquina pode contar linhas fixas ou maneiras de acordo com regras específicas do título.', example: 'A análise começa pela fórmula publicada e depois observa como ela é mostrada na tela.', check: 'usar a fórmula do título consultado' },
      { category: 'Mecânicas', title: 'Cascatas e reposição de símbolos', fact: 'Cascatas descrevem uma sequência visual em que símbolos saem e outros ocupam suas posições.', example: 'O texto separa o movimento de reposição da condição que cria uma combinação.', check: 'descrever saída, reposição e condição em ordem' },
      { category: 'Conhecimento', title: 'Gerador aleatório e interface', fact: 'O gerador produz o resultado conforme a implementação do jogo, enquanto a interface apresenta esse resultado.', example: 'A redação mostra por que animação e aleatoriedade são camadas diferentes.', check: 'não confundir animação com origem do resultado' },
      { category: 'Redação', title: 'Fornecedor e número da versão', fact: 'Fornecedor e versão ajudam a identificar qual ficha e quais regras foram consultadas.', example: 'O registro coloca esses campos no topo da nota técnica.', check: 'guardar fornecedor e versão antes de comparar' },
    ],
  },
  {
    label: 'experiência móvel',
    intro: 'Giro Rápido Slots cobre desempenho, navegação e legibilidade para quem lê fichas em celular.',
    method: 'A avaliação observa o tempo de carregamento, os controles de toque e o acesso às regras.',
    evidence: 'As notas registram tamanho de tela, orientação, conexão e caminho de navegação.',
    rule: 'Uma experiência mais rápida não muda a probabilidade do jogo.',
    headings: ['O que cabe na tela', 'Testar o caminho curto', 'Desempenho com contexto'],
    seeds: [
      { category: 'Avaliações', title: 'Grade responsiva em tela estreita', fact: 'Uma grade precisa manter símbolos, rótulos e controles legíveis quando a largura diminui.', example: 'O teste compara a mesma tela em orientação vertical e horizontal.', check: 'verificar símbolos, rótulos e controles nas duas orientações' },
      { category: 'Avaliações', title: 'Tamanho dos alvos de toque', fact: 'Alvos pequenos ou próximos aumentam a chance de erro durante a navegação.', example: 'A redação mede o caminho entre botão principal, ajuda e configurações.', check: 'testar o toque sem depender de precisão excessiva' },
      { category: 'Avaliações', title: 'Carregamento de imagens e fichas', fact: 'Imagens pesadas podem atrasar a primeira leitura, mesmo quando o texto já está disponível.', example: 'O artigo distingue tempo até o texto e tempo até a imagem completa.', check: 'separar carregamento de conteúdo e carregamento visual' },
      { category: 'Guias', title: 'Ajuda fixa sem bloquear o conteúdo', fact: 'Um botão de ajuda precisa ser fácil de encontrar e fácil de fechar em uma tela pequena.', example: 'O roteiro confere se a camada cobre a tabela ou devolve o leitor ao ponto anterior.', check: 'abrir e fechar a ajuda sem perder o contexto' },
      { category: 'Avaliações', title: 'Desempenho em condições diferentes', fact: 'Uma impressão de velocidade depende de dispositivo, navegador, conexão e cache.', example: 'A análise registra essas condições antes de comparar duas páginas.', check: 'informar dispositivo e conexão no resultado do teste' },
    ],
  },
  {
    label: 'método de avaliação',
    intro: 'Jogo Mestre publica um método de avaliação que torna as análises comparáveis e fáceis de revisar.',
    method: 'Cada conclusão vem acompanhada de observação, evidência e data de consulta.',
    evidence: 'O portal separa o que foi visto na interface, o que veio da ficha e o que é comentário editorial.',
    rule: 'Uma nota editorial mede clareza e experiência de leitura, não resultado financeiro.',
    headings: ['O método', 'A evidência', 'A revisão da conclusão'],
    seeds: [
      { category: 'Avaliações', title: 'Rubrica de clareza de regras', fact: 'Clareza depende de encontrar a regra, entender os termos e relacionar a explicação à tela correta.', example: 'A rubrica transforma essas três etapas em perguntas que podem ser respondidas.', check: 'avaliar localização, definição e relação com a tela' },
      { category: 'Avaliações', title: 'Reprodutibilidade de uma análise', fact: 'Uma análise reproduzível informa caminho, versão, dispositivo e data.', example: 'O leitor consegue repetir o percurso sem depender da memória do autor.', check: 'registrar condições antes de publicar a conclusão' },
      { category: 'Avaliações', title: 'Comparar versões do mesmo título', fact: 'Versões com o mesmo nome podem alterar arte, textos, controles e regras apresentadas.', example: 'O artigo cria uma ficha por versão antes de apontar a diferença.', check: 'não misturar a observação de uma versão com outra' },
      { category: 'Redação', title: 'Caderno de evidências', fact: 'Uma evidência útil guarda a frase, o menu ou a imagem que sustenta a observação.', example: 'A nota editorial liga cada comentário a um registro verificável.', check: 'arquivar o trecho que sustenta a frase' },
      { category: 'Redação', title: 'Atualizar uma avaliação sem apagar o histórico', fact: 'Uma correção pode mudar a conclusão e ainda precisa preservar o motivo da alteração.', example: 'A redação diferencia atualização factual de mudança de opinião.', check: 'descrever o que mudou e por quê' },
    ],
  },
  {
    label: 'arte e apresentação',
    intro: 'Slotmania Brasil lê temas, símbolos, animações e som como camadas de apresentação de um jogo.',
    method: 'A análise descreve a linguagem visual sem atribuir à estética uma função que a regra não informa.',
    evidence: 'Os exemplos observam hierarquia, contraste e relação entre imagem, texto e controle.',
    rule: 'Uma apresentação envolvente não é evidência de funcionamento ou resultado.',
    headings: ['Como a arte orienta', 'O que o visual comunica', 'Onde o visual termina'],
    seeds: [
      { category: 'Avaliações', title: 'Tema visual e leitura da grade', fact: 'Cores, molduras e personagens podem destacar a grade, mas também podem competir com os símbolos.', example: 'A avaliação observa o que o olho encontra primeiro e se isso ajuda a entender a mecânica.', check: 'separar destaque visual de função do símbolo' },
      { category: 'Avaliações', title: 'Hierarquia entre símbolos', fact: 'Tamanho, brilho e posição criam uma hierarquia percebida que nem sempre coincide com a tabela de pagamentos.', example: 'A redação compara a aparência com a informação publicada.', check: 'conferir aparência e valor em campos diferentes' },
      { category: 'Avaliações', title: 'Animação como feedback', fact: 'Animações podem confirmar um toque ou sinalizar uma mudança de estado na tela.', example: 'O texto registra o feedback sem interpretar a duração como probabilidade.', check: 'descrever o que a animação confirma na interface' },
      { category: 'Avaliações', title: 'Som, silêncio e acessibilidade', fact: 'Sons podem reforçar uma ação, mas não devem ser o único aviso de uma mudança importante.', example: 'A análise verifica se há texto, contraste ou outro retorno equivalente.', check: 'procurar um aviso visual além do som' },
      { category: 'Redação', title: 'Paleta e contraste de informação', fact: 'Contraste insuficiente pode esconder rótulos, avisos e valores em uma tela cheia de efeitos.', example: 'O teste compara o elemento com o fundo e observa a legibilidade em celular.', check: 'avaliar contraste de texto, aviso e controle' },
    ],
  },
  {
    label: 'probabilidade e dados',
    intro: 'Sorte Brasil apresenta conceitos de probabilidade e dados para desmontar leituras apressadas de sequências.',
    method: 'Os artigos usam exemplos didáticos e deixam explícito o tamanho e o limite de cada amostra.',
    evidence: 'A redação distingue modelo, observação e interpretação para não misturar três tipos de informação.',
    rule: 'Uma sequência curta não altera a probabilidade descrita para a próxima rodada.',
    headings: ['O modelo', 'A amostra', 'A interpretação correta'],
    seeds: [
      { category: 'Conhecimento', title: 'Valor esperado sem promessa', fact: 'Valor esperado resume uma relação matemática em muitas repetições e não descreve o resultado de uma pessoa.', example: 'O texto apresenta a fórmula como ferramenta de comparação, não como previsão.', check: 'explicar o horizonte da medida antes de citar o valor' },
      { category: 'Conhecimento', title: 'Distribuição de resultados', fact: 'Uma distribuição mostra como resultados podem se espalhar, mas não determina a posição de um caso individual.', example: 'A análise usa um desenho simples para separar faixa, frequência e evento.', check: 'não trocar distribuição por certeza' },
      { category: 'Conhecimento', title: 'Aleatoriedade em linguagem cotidiana', fact: 'Aleatoriedade significa que o próximo resultado não é deduzido apenas pela sequência que já apareceu.', example: 'O exemplo contrasta uma história intuitiva com a definição estatística.', check: 'evitar a ideia de que a sequência está “devendo” algo' },
      { category: 'Conhecimento', title: 'Amostra grande e amostra pequena', fact: 'Amostras pequenas oscilam mais e podem criar uma impressão enganosa de padrão.', example: 'A comparação mostra por que o número de observações acompanha qualquer conclusão.', check: 'informar quantidade de observações junto com a conclusão' },
      { category: 'Redação', title: 'Gráficos que não exageram o dado', fact: 'Escala, intervalo e legenda mudam a leitura de qualquer gráfico estatístico.', example: 'A redação revisa o eixo e o rótulo antes de comentar a tendência.', check: 'conferir eixo, período, unidade e legenda' },
    ],
  },
  {
    label: 'entretenimento responsável',
    intro: 'Jogo Feliz fala de slots como entretenimento e coloca limites, pausas e bem-estar no centro da leitura.',
    method: 'A linguagem evita urgência e oferece sinais concretos para interromper uma rotina que deixou de ser confortável.',
    evidence: 'Os artigos usam avisos, ferramentas de limite e orientações de apoio como parte da informação do produto.',
    rule: 'Nenhuma técnica editorial controla o acaso nem transforma jogo em renda.',
    headings: ['O lugar do entretenimento', 'Sinais para pausar', 'Quando procurar apoio'],
    seeds: [
      { category: 'Responsabilidade', title: 'Entretenimento sem promessa de retorno', fact: 'Uma publicação responsável descreve tema e mecânica sem apresentar o jogo como forma de renda.', example: 'O artigo reescreve frases de urgência em linguagem informativa.', check: 'remover verbos que prometem retorno ou controle' },
      { category: 'Responsabilidade', title: 'Limite de tempo e lembrete de pausa', fact: 'Limites prévios e pausas regulares ajudam a manter a atividade dentro de um período escolhido.', example: 'A redação oferece um roteiro de pausa antes de qualquer rotina.', check: 'definir o limite antes de abrir a sessão' },
      { category: 'Responsabilidade', title: 'Sinais de que o lazer ficou desconfortável', fact: 'Perder sono, esconder a atividade ou insistir para recuperar uma perda são sinais que merecem atenção.', example: 'O texto aponta o momento de parar e conversar com alguém de confiança.', check: 'interromper e buscar apoio diante de sinais persistentes' },
      { category: 'Responsabilidade', title: 'Ferramentas de limite e autoexclusão', fact: 'Ferramentas de limite podem existir em serviços específicos e precisam ser explicadas por suas próprias condições.', example: 'A comparação procura o caminho até a ferramenta e o texto que confirma sua aplicação.', check: 'ler condição, duração e confirmação da ferramenta' },
      { category: 'Responsabilidade', title: 'Como escrever um aviso que ajuda', fact: 'Um aviso útil informa risco, ação possível e caminho de apoio sem humilhar o leitor.', example: 'A redação compara uma frase genérica com uma instrução acionável.', check: 'incluir risco, ação e fonte de ajuda' },
    ],
  },
  {
    label: 'notícias e atualizações',
    intro: 'Giro Premiado acompanha novidades de catálogo, interface e documentação sem transformar rumor em notícia.',
    method: 'Cada atualização recebe data, fonte, versão e uma distinção entre anúncio e disponibilidade.',
    evidence: 'A redação mantém uma trilha de links, notas de versão e correções para que a notícia seja auditável.',
    rule: 'Uma novidade só é tratada como fato depois de uma fonte pública correspondente.',
    headings: ['O que mudou', 'De onde veio a informação', 'Como acompanhar depois'],
    seeds: [
      { category: 'Notícias', title: 'Anúncio, lançamento e disponibilidade', fact: 'Um anúncio pode anteceder o lançamento e o lançamento pode ainda depender de região ou versão.', example: 'A notícia separa as três datas em campos diferentes.', check: 'não usar anúncio como prova de disponibilidade' },
      { category: 'Notícias', title: 'Como ler uma nota de versão', fact: 'Notas de versão informam correções, recursos, mudanças de texto e compatibilidade em graus diferentes de detalhe.', example: 'O artigo cria uma tabela com campo alterado e impacto observável.', check: 'registrar versão, data e campo alterado' },
      { category: 'Notícias', title: 'Rastrear a fonte de uma novidade', fact: 'Uma fonte rastreável permite conferir se a informação foi atualizada ou corrigida depois.', example: 'A redação mantém o endereço da página e o momento da consulta.', check: 'guardar a página original junto com a notícia' },
      { category: 'Notícias', title: 'Data de atualização de uma ficha', fact: 'A data ajuda a saber se uma descrição corresponde à versão que o leitor está vendo.', example: 'O texto coloca data, versão e tipo de mudança no mesmo bloco.', check: 'comparar data da ficha com data da interface' },
      { category: 'Redação', title: 'Corrigir uma notícia sem esconder o histórico', fact: 'Uma correção transparente explica o erro, o ajuste e o momento em que a página foi revisada.', example: 'A nota mantém a versão anterior no registro editorial, sem duplicar a informação atual.', check: 'descrever erro, correção e horário da mudança' },
    ],
  },
  {
    label: 'comparações de produtos',
    intro: 'Arena dos Slots organiza comparações para que dois títulos sejam avaliados com o mesmo conjunto de perguntas.',
    method: 'A redação separa tema, grade, recursos, controles e documentação antes de chegar a qualquer comentário.',
    evidence: 'As tabelas usam campos equivalentes e deixam claro quando uma informação não está publicada.',
    rule: 'Comparar produtos não significa indicar uma aposta ou prometer um resultado.',
    headings: ['Escolher o critério', 'Colocar lado a lado', 'Escrever uma conclusão justa'],
    seeds: [
      { category: 'Avaliações', title: 'Comparar dois jogos com o mesmo tema', fact: 'Tema parecido não garante mecânica parecida, por isso a comparação começa pela grade e pelos recursos.', example: 'A tabela mantém tema em uma coluna e funcionamento em outra.', check: 'não misturar estética e regra no mesmo campo' },
      { category: 'Avaliações', title: 'Controles e caminho de ajuda', fact: 'Dois títulos podem oferecer os mesmos recursos com menus e textos de ajuda diferentes.', example: 'A redação repete o mesmo percurso em cada produto.', check: 'usar o mesmo caminho de consulta nos dois títulos' },
      { category: 'Avaliações', title: 'Nomes diferentes para o mesmo recurso', fact: 'Fornecedores usam nomes variados para ideias próximas, mas a condição pode mudar.', example: 'O artigo compara nome, definição e ativação em linhas separadas.', check: 'comparar a condição, não apenas o nome' },
      { category: 'Avaliações', title: 'Tabela de comparação editorial', fact: 'Uma tabela útil mostra campos preenchidos, campos ausentes e fonte de cada linha.', example: 'O leitor consegue distinguir dado disponível de comentário da redação.', check: 'marcar campo ausente em vez de completar por inferência' },
      { category: 'Redação', title: 'Como evitar um veredito exagerado', fact: 'Uma conclusão editorial deve voltar aos critérios que foram observados e reconhecer limites.', example: 'A redação troca superlativos por uma síntese ligada às evidências.', check: 'conectar conclusão a critérios observáveis' },
    ],
  },
  {
    label: 'dados de placar',
    intro: 'Placar dos Jogos apresenta relatórios de dados, históricos e indicadores com método visível.',
    method: 'Cada número vem acompanhado de período, unidade, fonte e uma nota sobre o que não mede.',
    evidence: 'Os painéis são tratados como registros editoriais, não como sinais para prever rodadas.',
    rule: 'Um placar descreve dados disponíveis e não cria vantagem sobre o acaso.',
    headings: ['O número no contexto', 'Como montar o painel', 'O que o painel não prova'],
    seeds: [
      { category: 'Conhecimento', title: 'Cartões de métrica que explicam o dado', fact: 'Um cartão precisa de nome, valor, unidade e período para ser lido sem contexto escondido.', example: 'A análise reorganiza um cartão que mostrava apenas um número grande.', check: 'incluir nome, unidade e período no mesmo cartão' },
      { category: 'Conhecimento', title: 'Histórico e fotografia do momento', fact: 'Um histórico mostra mudança ao longo do tempo, enquanto uma fotografia registra apenas um instante.', example: 'A redação mantém os dois formatos separados na mesma página.', check: 'rotular histórico e momento de forma diferente' },
      { category: 'Conhecimento', title: 'Atualização e frescor dos dados', fact: 'Um painel precisa informar quando foi atualizado e de qual fonte recebeu o dado.', example: 'O artigo coloca horário e fonte perto do valor, não em uma nota escondida.', check: 'mostrar horário e fonte junto do indicador' },
      { category: 'Redação', title: 'Metodologia de um relatório', fact: 'Metodologia explica seleção, exclusões, período e tratamento de dados ausentes.', example: 'A redação transforma uma frase vaga em quatro campos de método.', check: 'documentar seleção, período e lacunas' },
      { category: 'Redação', title: 'Como corrigir uma série histórica', fact: 'Uma correção de dado precisa indicar quais pontos mudaram e por qual fonte.', example: 'O registro mantém o motivo da revisão para não criar uma série misteriosa.', check: 'identificar pontos corrigidos e a fonte nova' },
    ],
  },
  {
    label: 'roleta e vocabulário de mesa',
    intro: 'Roleta BR em Pauta usa a linguagem de mesas e roletas para explicar layout, termos e limites de leitura.',
    method: 'O conteúdo trata a interface e a história dos termos sem oferecer instruções de aposta ou promessa.',
    evidence: 'As referências vêm de tabelas, menus, glossários e descrições públicas de jogos de mesa.',
    rule: 'Conhecer a nomenclatura não muda a aleatoriedade nem garante resultado.',
    headings: ['Ler a mesa', 'Definir o termo', 'Manter o limite'],
    seeds: [
      { category: 'Conhecimento', title: 'Layout de uma mesa de roleta', fact: 'O layout agrupa números, cores e áreas de informação que precisam ser nomeadas com precisão.', example: 'A explicação começa pela posição visual de cada grupo, sem sugerir uma escolha.', check: 'identificar cada área antes de descrever a função' },
      { category: 'Conhecimento', title: 'Vocabulário de números e cores', fact: 'Termos de mesa podem variar entre uma interface e outra, mesmo quando a aparência é parecida.', example: 'O glossário registra o termo usado na tela junto de sua definição.', check: 'usar a definição da interface consultada' },
      { category: 'Conhecimento', title: 'Probabilidade apresentada na ajuda', fact: 'Uma ajuda pode explicar probabilidades gerais, mas não prevê o resultado da próxima rodada.', example: 'A redação diferencia cálculo, histórico e palpite.', check: 'não transformar probabilidade em recomendação' },
      { category: 'Avaliações', title: 'Design da mesa e legibilidade', fact: 'Contraste, separação de áreas e retorno visual determinam se a mesa pode ser lida com facilidade.', example: 'O teste observa rótulos e limites em tela pequena.', check: 'avaliar áreas e rótulos antes dos efeitos visuais' },
      { category: 'Responsabilidade', title: 'Avisos e limites em jogos de mesa', fact: 'Avisos de idade, tempo e apoio precisam permanecer visíveis junto da navegação.', example: 'A análise verifica se o aviso não desaparece atrás de um menu.', check: 'localizar aviso, limite e canal de apoio' },
    ],
  },
  {
    label: 'vocabulário internacional',
    intro: 'Mundo Slot acompanha os termos que atravessam idiomas, fornecedores e versões regionais.',
    method: 'A redação compara palavra, definição, contexto e variação de tradução antes de aproximar conceitos.',
    evidence: 'As notas preservam o termo original quando ele ajuda a localizar a regra na ficha.',
    rule: 'Uma tradução parecida não prova que duas regras sejam iguais.',
    headings: ['A palavra em circulação', 'A regra por trás do nome', 'A tradução que falta'],
    seeds: [
      { category: 'Redação', title: 'Wild, Scatter e bônus em vários idiomas', fact: 'Os termos aparecem em muitos mercados, mas a condição que acompanha cada um pode variar.', example: 'O artigo alinha nome original, tradução e função publicada.', check: 'conferir função antes de aproximar traduções' },
      { category: 'Redação', title: 'Fornecedor e nome regional', fact: 'O mesmo título pode usar subtítulo, arte ou nome diferente conforme o mercado.', example: 'A redação registra identificador, região e versão antes de comparar.', check: 'guardar nome regional e identificador técnico' },
      { category: 'Notícias', title: 'Notas de lançamento internacionais', fact: 'Uma atualização pode chegar em datas diferentes por idioma ou território.', example: 'A notícia separa anúncio global, publicação regional e disponibilidade observada.', check: 'registrar idioma, território e data da observação' },
      { category: 'Redação', title: 'Consistência entre tradução e glossário', fact: 'Um glossário consistente evita que o mesmo recurso ganhe nomes diferentes na mesma publicação.', example: 'A revisão cruza título, resumo, botão e texto de ajuda.', check: 'usar um termo estável em todos os pontos da página' },
      { category: 'Conhecimento', title: 'Quando uma palavra não tem equivalente direto', fact: 'Alguns conceitos precisam de explicação em vez de uma tradução de uma única palavra.', example: 'O texto mantém o original e acrescenta uma descrição de ação.', check: 'explicar a ação quando não houver equivalente preciso' },
    ],
  },
  {
    label: 'localização editorial',
    intro: 'Jogo BR documenta como uma publicação brasileira adapta linguagem, formato e acessibilidade para seu público.',
    method: 'Os artigos transformam decisões de localização em critérios que podem ser revisados por outra pessoa.',
    evidence: 'A redação mantém exemplos de texto, formato e navegação junto da decisão tomada.',
    rule: 'Localizar o conteúdo não significa inventar regra ou condição de serviço.',
    headings: ['Decidir a forma brasileira', 'Registrar a escolha', 'Revisar sem perder o sentido'],
    seeds: [
      { category: 'Redação', title: 'Escolher palavras de português do Brasil', fact: 'Termos próximos podem ter frequência e clareza diferentes para leitores brasileiros.', example: 'O artigo compara opções e registra por que uma foi escolhida.', check: 'documentar a escolha do termo e seu contexto' },
      { category: 'Redação', title: 'Números, datas e horários locais', fact: 'Formato brasileiro de data e decimal reduz erros na leitura de uma ficha.', example: 'A revisão testa os mesmos dados em título, tabela e texto corrido.', check: 'usar o formato local de maneira consistente' },
      { category: 'Avaliações', title: 'Acessibilidade na redação em português', fact: 'Frases curtas, subtítulos e rótulos claros ajudam leitores que usam zoom ou tecnologias assistivas.', example: 'O teste lê a página pela hierarquia de títulos e links.', check: 'verificar título, subtítulo, rótulo e link' },
      { category: 'Redação', title: 'Glossário que não muda no meio da página', fact: 'Um glossário útil define o termo uma vez e mantém a mesma escolha nas páginas relacionadas.', example: 'A auditoria cruza busca, artigo e ficha técnica.', check: 'pesquisar o termo em todas as páginas relacionadas' },
      { category: 'Redação', title: 'Correção de texto localizado', fact: 'Uma correção precisa indicar se alterou tradução, sentido, formato ou informação factual.', example: 'O histórico editorial registra a categoria da mudança.', check: 'identificar o tipo de correção antes de publicar' },
    ],
  },
  {
    label: 'boas práticas editoriais',
    intro: 'Prêmio Alto reconhece boas práticas de clareza, acessibilidade, transparência e manutenção em publicações de jogos.',
    method: 'Os artigos funcionam como critérios de avaliação que qualquer redação pode auditar.',
    evidence: 'Cada critério vem com uma evidência observável e uma forma de registrar a revisão.',
    rule: 'Um reconhecimento editorial não é recomendação de aposta nem promessa de desempenho.',
    headings: ['O critério', 'A evidência observável', 'Como manter a qualidade'],
    seeds: [
      { category: 'Avaliações', title: 'Prêmio de clareza de informação', fact: 'Clareza aparece quando um leitor encontra definição, regra e limite sem depender de adivinhação.', example: 'O critério transforma essa experiência em perguntas de auditoria.', check: 'verificar definição, regra e limite no mesmo percurso' },
      { category: 'Avaliações', title: 'Acessibilidade como requisito de qualidade', fact: 'Contraste, foco, tamanho de controle e texto alternativo fazem parte da qualidade da publicação.', example: 'A avaliação registra cada item em um checklist reproduzível.', check: 'testar conteúdo e navegação, não apenas aparência' },
      { category: 'Redação', title: 'Transparência sobre fontes', fact: 'Uma fonte transparente deixa claro de onde veio a informação e quando foi consultada.', example: 'O artigo mostra como uma nota editorial pode guardar essa trilha.', check: 'linkar a fonte e registrar a data' },
      { category: 'Redação', title: 'Manutenção depois da publicação', fact: 'Páginas de qualidade precisam de revisão quando versão, interface ou fonte mudam.', example: 'A redação cria um calendário de checagem ligado aos campos críticos.', check: 'agendar revisão para dados que podem envelhecer' },
      { category: 'Responsabilidade', title: 'Linguagem que não cria urgência', fact: 'Uma publicação responsável informa sem pressionar e sem apresentar o jogo como solução financeira.', example: 'A revisão troca superlativos por descrição verificável.', check: 'remover urgência, garantia e linguagem absoluta' },
    ],
  },
];

const slugify = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]));
const score = (value) => [...value].reduce((total, char) => ((total * 31) + char.charCodeAt(0)) >>> 0, 7);

function cover(file, title, index, colors) {
  const [dark, light, accent] = colors;
  const safeTitle = esc(title.slice(0, 34));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" role="img" aria-labelledby="t d"><title id="t">${safeTitle}</title><desc id="d">Ilustração editorial abstrata sobre caça-níqueis</desc><rect width="960" height="600" fill="${dark}"/><circle cx="780" cy="120" r="190" fill="${accent}" opacity=".22"/><path d="M0 500 C180 390 310 580 520 440 S760 350 960 480 V600 H0Z" fill="${light}" opacity=".11"/><g fill="none" stroke="${accent}" stroke-width="10" opacity=".8"><rect x="90" y="110" width="330" height="280" rx="22"/><path d="M140 180h230M140 245h230M140 310h230"/><circle cx="200" cy="180" r="18" fill="${accent}"/><circle cx="285" cy="245" r="18" fill="${accent}"/><circle cx="340" cy="310" r="18" fill="${accent}"/></g><text x="90" y="470" fill="${light}" font-family="Arial,sans-serif" font-size="30" font-weight="700">LEITURA ${String(index + 1).padStart(2, '0')}</text><text x="90" y="520" fill="${light}" font-family="Arial,sans-serif" font-size="22">${safeTitle}</text></svg>`;
  return writeFile(join(media, file), svg, 'utf8');
}

for (let index = 0; index < sites.length; index += 1) {
  const [domain, name, section, siteIndex] = sites[index];
  const [dark, light, accent, ink, font] = themes[index];
  const key = domain.replace('.com.br', '').replace(/[^a-z0-9]+/g, '-');
  const blueprint = siteBlueprints[siteIndex];
  if (!blueprint) throw new Error(`missing content blueprint for ${domain}`);
  const rawTopics = blueprint.seeds.flatMap((seed, seedIndex) => articleViews.map((view, viewIndex) => ({ seed, view, topicIndex: seedIndex * articleViews.length + viewIndex })));
  const orderedTopics = rawTopics
    .map((topic) => topic)
    .sort((left, right) => score(`${domain}:${left.topicIndex}`) - score(`${domain}:${right.topicIndex}`));
  const articles = orderedTopics.map(({ seed, view, topicIndex }, articleIndex) => {
    const title = `${view.prefix}: ${seed.title} · ${name}`;
    const slug = slugify(title);
    const coverName = `${key}-${articleIndex}.svg`;
    const lens = lenses[(topicIndex + siteIndex * 3) % lenses.length];
    const body = `<h2>${blueprint.headings[0]}</h2><p>${blueprint.intro} ${view.opening} O assunto desta página é ${seed.title.toLowerCase()}. ${blueprint.method}</p><p>${seed.fact} ${view.method} ${seed.example}</p><h2>${blueprint.headings[1]}</h2><p>${blueprint.evidence} ${lens} ${blueprint.rule}</p><h2>${blueprint.headings[2]}</h2><p>${view.prefix} registra uma conclusão limitada ao que foi publicado. O portal é uma publicação independente para adultos. Não opera apostas, não recebe depósitos e não promete ganhos.</p><ul><li>${view.check}</li><li>${seed.check}</li><li>Guardar a versão e a data da consulta.</li><li>Consultar avisos de idade, limites e regras locais.</li></ul>`;
    return { id: `${key}-article-${articleIndex + 1}`, slug, title, category: seed.category, categoryLabel: blueprint.label, summary: `${view.prefix} sobre ${seed.title.toLowerCase()}, com foco em ${blueprint.label}.`, body, publishedAt: '2026-12-30T09:00:00Z', cover: `/media/${coverName}` };
  });
  const profile = {
    site: { id: `slotsnews20_${key}`, name, domain, language: 'pt-BR', description: `${blueprint.intro} ${blueprint.method} ${section}.`, cover: `/live-covers/${key}.png` },
    theme: { dark, light, accent, ink, font, layout: siteIndex % 5, section },
    logo: { variant: logoVariants[siteIndex], short: name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase() },
    articles,
  };
  await writeFile(join(profiles, `${key}.json`), JSON.stringify(profile, null, 2) + '\n', 'utf8');
  await Promise.all(articles.map((article, articleIndex) => cover(`${key}-${articleIndex}.svg`, article.title, articleIndex, [dark, light, accent])));
}

await writeFile(join(root, 'domains.txt'), sites.map(([domain]) => domain).join('\n') + '\n', 'utf8');
console.log(`generated ${sites.length} profiles and ${sites.length * siteBlueprints[0].seeds.length * articleViews.length} articles`);
