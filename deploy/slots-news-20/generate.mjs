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
  const voice = voices[siteIndex];
  const orderedTopics = topics
    .map((topic, topicIndex) => ({ topic, topicIndex }))
    .sort((left, right) => score(`${domain}:${left.topicIndex}`) - score(`${domain}:${right.topicIndex}`));
  const articles = orderedTopics.map(({ topic, topicIndex }, articleIndex) => {
    const [category, baseTitle, categoryLabel, focus] = topic;
    const title = `${baseTitle} · ${name}`;
    const slug = slugify(title);
    const coverName = `${key}-${articleIndex}.svg`;
    const lens = lenses[(topicIndex + siteIndex * 3) % lenses.length];
    const body = `<h2>${voice.label}</h2><p>${voice.opening} Nesta página de ${name}, o tema é ${baseTitle.toLowerCase()} e o foco é ${focus}. ${voice.method}</p><p>${voice.example} Para uma leitura completa, vale conferir a grade, a forma de ativação, os símbolos especiais e a clareza das informações disponíveis. Cada rodada é independente, e o texto descreve funcionamento sem tentar prever resultados.</p><h2>Como interpretar esta ficha</h2><p>${lens} ${voice.closing} O contexto também importa, porque a mesma palavra pode aparecer em versões, dispositivos ou fornecedores diferentes.</p><p>A redação de ${name} trabalha com o princípio de “${voice.signal}”. O portal é uma publicação independente para adultos. Não opera apostas, não recebe depósitos e não promete ganhos.</p><h2>Resumo da leitura</h2><ul><li>Localizar a definição de ${categoryLabel.toLowerCase()} na ficha.</li><li>Separar tema, símbolos, controles e condições do recurso.</li><li>Registrar a versão e a data da consulta.</li><li>Consultar avisos de idade, limites e regras locais.</li></ul>`;
    return { id: `${key}-article-${articleIndex + 1}`, slug, title, category, categoryLabel, summary: `${baseTitle}. Leitura da ${voice.label} com foco em ${focus}.`, body, publishedAt: '2026-12-30T09:00:00Z', cover: `/media/${coverName}` };
  });
  const profile = {
    site: { id: `slotsnews20_${key}`, name, domain, language: 'pt-BR', description: `${intros[siteIndex % intros.length]} ${section}. A linha editorial deste portal prioriza ${voice.label} e ${voice.signal}.` },
    theme: { dark, light, accent, ink, font, layout: siteIndex % 5, section },
    logo: { variant: logoVariants[siteIndex], short: name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase() },
    articles,
  };
  await writeFile(join(profiles, `${key}.json`), JSON.stringify(profile, null, 2) + '\n', 'utf8');
  await Promise.all(articles.map((article, articleIndex) => cover(`${key}-${articleIndex}.svg`, article.title, articleIndex, [dark, light, accent])));
}

await writeFile(join(root, 'domains.txt'), sites.map(([domain]) => domain).join('\n') + '\n', 'utf8');
console.log(`generated ${sites.length} profiles and ${sites.length * topics.length} articles`);
