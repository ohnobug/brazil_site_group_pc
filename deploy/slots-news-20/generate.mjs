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

const slugify = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]));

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
  const articles = topics.map(([category, baseTitle, categoryLabel, focus], articleIndex) => {
    const title = articleIndex % 3 === 0 ? `${baseTitle} · ${name}` : baseTitle;
    const slug = slugify(title);
    const coverName = `${key}-${articleIndex}.svg`;
    const angle = ['começa pela ficha técnica', 'fica mais claro quando os símbolos são separados', 'depende do contexto da versão consultada', 'deve ser lido sem transformar hipótese em promessa'][((articleIndex + siteIndex) % 4)];
    const body = `<h2>O ponto de partida</h2><p>Esta leitura de ${name} apresenta ${baseTitle.toLowerCase()}. O foco é ${focus}. O objetivo é organizar os termos usados nas fichas de jogos e explicar como eles aparecem em uma tela de slot. A redação considera descrições públicas e evita transformar uma característica visual em garantia de resultado.</p><p>Para comparar experiências, vale observar o tamanho da grade, a forma de ativação dos recursos, a frequência de símbolos especiais e a clareza das informações disponíveis. Cada rodada é independente, e uma análise editorial serve para compreender o funcionamento, não para prever resultados.</p><h2>Como interpretar</h2><p>Em uma pesquisa cuidadosa, o leitor começa pela ficha técnica e depois confere o vocabulário da mecânica. O ritmo percebido pode mudar entre versões, dispositivos e configurações. Por isso, esta página registra o que pode ser explicado com segurança e recomenda verificar as regras exibidas pelo serviço responsável.</p><p>${angle}. Também é útil anotar a data da consulta e distinguir uma regra publicada de uma impressão pessoal. O portal é uma publicação independente para adultos. Não opera apostas, não recebe depósitos e não promete ganhos.</p><h2>Resumo editorial</h2><ul><li>Separar tema, símbolos e recurso principal.</li><li>Conferir a versão e a fonte apresentada.</li><li>Evitar conclusões baseadas em uma única rodada.</li><li>Consultar avisos de idade, limites e regras locais.</li></ul>`;
    return { id: `${key}-article-${articleIndex + 1}`, slug, title, category, categoryLabel, summary: `${baseTitle}. Uma explicação em português do Brasil com foco em mecânica, contexto e leitura responsável.`, body, publishedAt: '2026-12-30T09:00:00Z', cover: `/media/${coverName}` };
  });
  const profile = {
    site: { id: `slotsnews20_${key}`, name, domain, language: 'pt-BR', description: `${intros[siteIndex % intros.length]} ${section}.` },
    theme: { dark, light, accent, ink, font, layout: siteIndex % 5, section },
    logo: { variant: logoVariants[siteIndex], short: name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase() },
    articles,
  };
  await writeFile(join(profiles, `${key}.json`), JSON.stringify(profile, null, 2) + '\n', 'utf8');
  await Promise.all(articles.map((article, articleIndex) => cover(`${key}-${articleIndex}.svg`, article.title, articleIndex, [dark, light, accent])));
}

await writeFile(join(root, 'domains.txt'), sites.map(([domain]) => domain).join('\n') + '\n', 'utf8');
console.log(`generated ${sites.length} profiles and ${sites.length * topics.length} articles`);
