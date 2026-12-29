import { clipTitle, descriptionText, robotsTxt } from './seo';
import { managedComics } from './managed-catalogs';
import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import home from './generated/central-home.json';
import copy from './generated/central-copy.json';

type Entry = { title: string; href: string; image: string; summary?: string; body?: string[]; info?: string; members?: string; videoUrl?: string; kind?: string; publishedAt?: string; sourceUrl?: string };
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const escapeXml = (value: string) => value.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]!));
const summaries: Record<string, string> = {
  'One Piece': 'Monkey D. Luffy parte para o mar em busca do lendário One Piece. Com os Piratas do Chapéu de Palha, ele encontra novas ilhas, enfrenta grandes adversários e defende a liberdade de seguir os próprios sonhos.',
  'Death Note': 'Light Yagami encontra um caderno capaz de matar qualquer pessoa cujo nome seja escrito nele. Sua ideia de justiça o coloca em um confronto intelectual com o detetive L.',
  'Shingeki no Kyojin': 'Em um mundo onde a humanidade vive protegida por muralhas, Eren e seus amigos se envolvem em uma luta pela sobrevivência que revela segredos sobre sua própria sociedade.',
  'Fullmetal Alchemist: Brotherhood': 'Os irmãos Edward e Alphonse Elric procuram a Pedra Filosofal para recuperar seus corpos. A jornada pela alquimia os leva a investigar o passado de seu país e o preço de suas escolhas.',
  'One Punch Man': 'Saitama treinou até conseguir derrotar qualquer inimigo com um único soco. Entre heróis, monstros e a vida cotidiana, sua maior dificuldade passa a ser encontrar um desafio à altura.',
  'Kimetsu no Yaiba': 'Depois de uma tragédia familiar, Tanjiro Kamado procura uma forma de devolver a humanidade à irmã Nezuko. Para protegê-la, ele aprende a enfrentar os demônios que ameaçam outras famílias.',
  'Hunter x Hunter (2011)': 'Gon deixa sua ilha para se tornar um Hunter e encontrar o pai. Amizades, provas e confrontos cada vez mais complexos transformam a aventura em uma jornada sobre ambição e amadurecimento.',
  'Naruto': 'Naruto Uzumaki quer se tornar Hokage e conquistar o reconhecimento de sua aldeia. Ao lado de seus companheiros, ele aprende que ser ninja também significa lidar com perdas e construir laços.',
  'Jujutsu Kaisen': 'Yuji Itadori entra no mundo das maldições e da feitiçaria após um encontro com um objeto perigoso. Sua nova vida combina missões, aprendizado e escolhas difíceis sobre quem pode salvar.',
  'Sword Art Online': 'Jogadores de um mundo virtual ficam presos dentro do próprio jogo. Kirito precisa explorar suas regras, formar alianças e sobreviver enquanto busca uma saída para o mundo real.',
};
const allAnime: Entry[] = [...new Map<Entry['href'], Entry>([...home.seasonal, ...home.episodes, ...home.rankings.flat(), ...home.recommendations.flat()].map(item => [item.href, { ...item, kind: 'Anime', summary: summaries[item.title] || `Conheça ${item.title} e descubra mais uma história para sua lista. Explore os destaques relacionados e organize os títulos que você quer assistir no Central do Giro.` }])).values()];
const mangaTitles = ['One Piece', 'Fullmetal Alchemist: Brotherhood', 'Kimetsu no Yaiba', 'Hunter x Hunter (2011)', 'Naruto'];
const mangas: Entry[] = mangaTitles.map((title, i) => {
  const anime = allAnime.find(item => item.title === title)!;
  return { ...anime, title: title === 'Fullmetal Alchemist: Brotherhood' ? 'Fullmetal Alchemist' : title === 'Hunter x Hunter (2011)' ? 'Hunter × Hunter' : title, href: '/manga/' + (i + 1), kind: 'Mangá', body: ['Esta história também pode ser descoberta em mangá. A leitura oferece outro ritmo para acompanhar os personagens, observar a composição das páginas e conhecer o trabalho do autor.', 'Ao escolher uma edição em português, confira a editora, o número do volume e a disponibilidade no Brasil. A imagem desta página é uma ilustração da adaptação em anime.'] };
});
const editorial: Entry[] = [
  ...home.news.map((item, i) => ({ ...item, title: copy.news[i]?.[0] || item.title, summary: copy.news[i]?.[1], kind: 'Notícia', body: ['O universo dos animes e mangás recebe novos anúncios ao longo de cada temporada. Novos nomes no elenco, vídeos promocionais e adaptações ajudam os fãs a decidir quais histórias acompanhar.', 'No Central do Giro, você pode explorar o catálogo, comparar os destaques e guardar os títulos que despertam sua curiosidade. As informações desta seleção editorial refletem o registro de 30 de novembro de 2026.'] })),
  ...home.featured.map((item, i) => ({ ...item, title: copy.features[i]?.[0] || item.title, summary: copy.features[i]?.[1], kind: 'Destaque', body: ['Descobrir uma obra envolve mais do que acompanhar lançamentos. Vale conhecer seus personagens, o contexto de criação e a maneira como a história se relaciona com outras obras.', 'Comece por um tema que desperte seu interesse, visite os títulos relacionados no catálogo e use sua lista para organizar novas descobertas. O melhor ponto de partida é a história que faz você querer continuar.'] })),
  ...home.reviews.map((item, i) => ({ ...item, summary: copy.reviews[i], kind: 'Resenha', body: ['Uma boa resenha considera a narrativa, a direção, os personagens e a experiência que a obra oferece. As preferências de cada pessoa também influenciam a avaliação: ritmo, gênero e estilo visual podem ter pesos diferentes.', 'Use esta seleção como ponto de partida e forme sua própria opinião. Depois de assistir, compare a impressão inicial com os temas que ficaram na memória e descubra outras obras na seção de recomendações.'] })),
];
const guides: Record<string, { title: string; paragraphs: string[]; image?: string }> = {
  '/guias/temporada': { image: '/anime-media/a1712db1f035e0f86239065501425a9b2ab956787d69f8207d0c879b019b9cc4.webp', title: 'Como descobrir os animes da temporada', paragraphs: ['Acompanhar uma temporada não precisa significar assistir a tudo. Comece pelos gêneros que você já gosta e reserve espaço para experimentar uma história diferente.', 'Leia os títulos com atenção: continuações podem exigir temporadas anteriores. Trailers ajudam a conhecer a animação e o tom da obra, enquanto resenhas oferecem outras perspectivas.', 'A temporada japonesa de outono corresponde aos lançamentos do período de outubro a dezembro. No Brasil, esse período coincide com a primavera. Use a lista do Central do Giro para separar o que pretende assistir.'] },
  '/guias/desenho': { image: '/anime-media/40676ecae60dd52c2a1f49c06269a2c9ed73b58f5256040ec5f3a4ec0e492bca.webp', title: 'Seu primeiro desenho de anime', paragraphs: ['Comece com formas simples. Círculos, linhas de direção e blocos ajudam a planejar a pose antes de acrescentar detalhes. Um lápis e papel já são suficientes para praticar.', 'Separe estudos de expressão, proporção e movimento. Observar referências pode ajudar, mas tente compreender as formas em vez de apenas repetir os contornos.', 'Pratique por períodos curtos e compare seus próprios trabalhos ao longo do tempo. Quando compartilhar estudos, identifique as referências usadas e respeite os artistas.'] },
  '/guias/mangas': { image: '/anime-media/53f8f9556db5cab63e17bccbdf6a052490fce031e0c6edb64c9cb8e27d2dc7ed.webp', title: 'Um guia para começar a ler mangá', paragraphs: ['Mangá é uma forma de narrativa em quadrinhos, com histórias para diferentes idades e interesses. Aventura, romance, esporte e mistério são apenas alguns dos caminhos para começar.', 'Muitas edições japonesas seguem a leitura da direita para a esquerda. Confira a orientação da edição escolhida e reserve tempo para observar os quadros e o ritmo da página.', 'No Brasil, procure edições oficiais em português e confira a numeração dos volumes. Se você já gosta de um anime, conhecer seu mangá pode ser uma boa primeira experiência.'] },
  '/guias/japao': { image: '/anime-media/e515b50166dd5b742db32e0250370a011eb4ea545612536cb3354b24a9db71ad.webp', title: 'Giro do Japão — muito além do anime', paragraphs: ['Os animes aproximam o público de diferentes aspectos da cultura japonesa: festivais, culinária, música e cotidiano aparecem como parte de muitas histórias.', 'Essas representações variam conforme o gênero e a intenção dos autores. Uma comédia escolar, uma fantasia histórica e um drama contemporâneo podem mostrar perspectivas muito diferentes.', 'Explore as obras com curiosidade, descubra os profissionais por trás delas e encontre novos temas para sua próxima leitura ou sessão de anime.'] },
  '/sobre': { title: 'Sobre o Central do Giro', paragraphs: ['O Central do Giro é um portal independente sobre animes e mangás em português do Brasil. Nosso objetivo é ajudar você a descobrir histórias e organizar os títulos que deseja acompanhar.', 'O catálogo, os destaques e as recomendações são apresentados dentro do próprio site. A seleção inicial é editorial e pode receber atualizações; rankings e notas são referências de descoberta, não uma votação de usuários deste portal.', 'Sua lista funciona neste navegador, sem necessidade de criar uma conta. Os personagens, títulos e ilustrações pertencem aos respectivos titulares.'] },
  '/ajuda': { title: 'Perguntas frequentes', paragraphs: ['Como buscar um título? Digite parte do nome na busca do cabeçalho. Você também pode explorar a temporada e os rankings.', 'Como salvar um anime? Abra sua página e escolha “Adicionar à minha lista”. Os títulos ficam salvos no navegador usado para acessá-los.', 'Posso assistir aos episódios aqui? O catálogo apresenta informações e recomendações. A disponibilidade de episódios depende dos serviços oficiais de distribuição no Brasil.', 'Minha lista é sincronizada? Ela fica neste navegador. A limpeza dos dados do site remove os títulos salvos.'] },
  '/privacidade': { title: 'Privacidade', paragraphs: ['A lista pessoal guarda somente os identificadores dos títulos escolhidos no armazenamento deste navegador. Você pode remover cada item na própria lista ou limpar os dados do site.', 'Quando configuradas pelo operador, estatísticas de acesso ajudam a compreender quais páginas são visitadas. A configuração respeita a preferência Do Not Track do navegador.', 'Os trailers são carregados pelo YouTube somente depois de você escolher reproduzir o vídeo. Esse serviço pode tratar dados conforme sua própria política. Não solicitamos senhas de serviços externos.'] },
  '/termos': { title: 'Termos de uso', paragraphs: ['O Central do Giro oferece conteúdo editorial e um catálogo de descoberta. A disponibilidade, as datas de lançamento e os nomes das obras podem variar por região e por edição.', 'As ilustrações e os títulos de obras pertencem aos seus respectivos titulares. A presença de uma obra no catálogo não representa vínculo oficial com o seu produtor ou distribuidor.', 'A lista pessoal é um recurso de organização neste navegador. Guarde uma cópia de seus títulos se precisar mantê-los ao trocar de dispositivo.'] },
};
const navigation = [
  { label: 'Anime', items: [['Buscar anime', '/explorar'], ['Animes da temporada', '/temporada'], ['Mais populares', '/ranking/populares'], ['Trailers', '/trailers'], ['Resenhas', '/resenhas'], ['Recomendações', '/recomendacoes']] },
  { label: 'Mangá', items: [['Explorar mangás', '/explorar?tipo=manga'], ['Guia de leitura', '/guias/mangas']] },
  { label: 'Comunidade', items: [['Minha lista', '/minha-lista'], ['Recomendações', '/recomendacoes'], ['Conversas sobre anime', '/discussoes']] },
  { label: 'Indústria', items: [['Notícias', '/noticias'], ['Artigos em destaque', '/destaques'], ['Giro do Japão', '/guias/japao']] },
  { label: 'Eventos', items: [['Guia da temporada', '/guias/temporada'], ['Aprenda a desenhar', '/guias/desenho']] },
  { label: 'Ajuda', items: [['Sobre o portal', '/sobre'], ['Perguntas frequentes', '/ajuda'], ['Privacidade', '/privacidade']] },
];
export const centralSitemapPaths = (anime: Entry[] = allAnime) => ['/', '/explorar', '/explorar?tipo=manga', '/temporada', '/episodios', '/trailers', '/noticias', '/destaques', '/resenhas', '/recomendacoes', '/ranking/populares', '/ranking/em-exibicao', '/ranking/aguardados', ...Object.keys(guides), ...anime.map(item => item.href), ...mangas.map(item => item.href), ...editorial.map(item => item.href), ...home.trailers.map(item => item.href)];

export function renderCentralGiro(req: Request, res: Response, data: PublicContent): boolean {
  if (data.site.domain !== 'centraldogiro.com') return false;
  const snapshot = data.central && data.central.rankings.length === 3 && data.central.rankings.every(group => group.length) && data.central.seasonal.length ? data.central : null;
  const animeId = (item: Entry) => item.href.split('/')[2]!;
  const seedById = new Map(allAnime.map(item => [animeId(item), item]));
  const liveEntry = (item: Entry): Entry => {
    const seed = seedById.get(animeId(item));
    return { ...item, href: seed?.href || item.href, summary: seed && summaries[seed.title] ? seed.summary : item.summary };
  };
  const animeEntries = [...new Map([...allAnime, ...(snapshot?.catalog.map(liveEntry) || [])].map(item => [animeId(item), item])).values()];
  const currentHome = snapshot ? { ...home, sourceDate: snapshot.sourceDate, seasonal: snapshot.seasonal.map(liveEntry), rankings: snapshot.rankings.map(group => group.map(liveEntry)) } : home;
  const seasonLabel = snapshot?.seasonLabel || 'Animes da temporada — outono japonês de 2026';
  const siteMangas: Entry[] = [...managedComics(data), ...mangas];
  const publishedNews: Entry[] = data.articles.filter(item => item.language === 'pt-BR').map(item => ({ title: item.title, href: '/articles/' + encodeURIComponent(item.slug), image: '', summary: item.summary, kind: 'Notícia', publishedAt: item.publishedAt }));
  const newsEntries: Entry[] = publishedNews.length ? publishedNews : home.news.map((item, i) => ({ ...item, title: copy.news[i]?.[0] || item.title, summary: copy.news[i]?.[1], publishedAt: '2026-11-29T12:00:00Z' }));
  const path = req.path.replace(/\/$/, '') || '/';
  if (path === '/api/content') { res.json(data); return true; }
  if (path === '/robots.txt') { res.type('text/plain').send(robotsTxt('centraldogiro.com')); return true; }
  if (path === '/sitemap.xml') { res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + [...new Set([...centralSitemapPaths(animeEntries), ...siteMangas.map(item => item.href), ...data.articles.map(a => '/articles/' + encodeURIComponent(a.slug))])].map(p => `<url><loc>${escapeXml('https://centraldogiro.com' + p)}</loc></url>`).join('') + '</urlset>'); return true; }
  const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
  const type = req.query.tipo === 'manga' ? 'manga' : 'anime';
  let page = 'home', title = 'Animes, Mangás e Comunidade', items: Entry[] = [], selected: Entry | undefined, paragraphs: string[] = [], noindex = false;
  if (path === '/explorar' || path === '/buscar') { page = 'browse'; title = q ? `Resultados para “${q}”` : type === 'manga' ? 'Explorar mangás' : 'Explorar animes'; items = (type === 'manga' ? siteMangas : animeEntries).filter(item => normalize(item.title).includes(normalize(q))); noindex = path === '/buscar' || !!q; }
  else if (path === '/temporada') { page = 'browse'; title = seasonLabel; items = currentHome.seasonal; }
  else if (path === '/episodios') { page = 'browse'; title = 'Episódios em destaque'; items = home.episodes; }
  else if (path === '/trailers') { page = 'browse'; title = 'Trailers de anime'; items = home.trailers; }
  else if (path.startsWith('/ranking/')) { const index = ['/ranking/em-exibicao','/ranking/aguardados','/ranking/populares'].indexOf(path); if (index >= 0) { page = 'browse'; title = ['Melhores animes em exibição','Animes mais aguardados','Animes mais populares'][index]!; items = currentHome.rankings[index]!; } else page = 'error'; }
  else if (['/noticias','/destaques','/resenhas'].includes(path)) { page = 'browse'; title = path === '/noticias' ? 'Notícias de anime e mangá' : path === '/destaques' ? 'Artigos em destaque' : 'Resenhas de anime'; items = path === '/noticias' ? newsEntries : editorial.filter(item => item.href.startsWith(path + '/')); }
  else if (path === '/recomendacoes') { page = 'recommendations'; title = 'Recomendações de anime'; }
  else if (path === '/minha-lista') { page = 'list'; title = 'Minha lista'; items = [...animeEntries, ...siteMangas, ...publishedNews, ...editorial, ...home.trailers]; noindex = true; }
  else if (guides[path]) { page = 'info'; title = guides[path]!.title; paragraphs = guides[path]!.paragraphs; }
  else if (path === '/discussoes') { page = 'discussions'; title = 'Conversas sobre anime'; }
  else if (path.startsWith('/discussoes/')) { const topic = copy.discussions.find(item => path === '/discussoes/' + item[3]); if (topic) { page = 'info'; title = topic[0]!; paragraphs = ['Uma boa conversa começa com pontos de vista diferentes. Ao pensar neste tema, considere sua própria experiência com animes, os gêneros que prefere e as histórias que mais chamaram sua atenção.', 'Explore as resenhas e as recomendações do portal para conhecer outras perspectivas. Compare estilos, épocas e propostas antes de escolher a próxima obra para sua lista.']; } else page = 'error'; }
  else if (path.startsWith('/articles/')) { const article = data.articles.find(a => path === '/articles/' + a.slug); if (article) { page = 'published'; selected = {title:article.title, href:path, image:'', summary:article.summary, body:[article.body]}; title = article.title; } else page = 'error'; }
  else if (path !== '/') { selected = [...animeEntries, ...siteMangas, ...editorial, ...home.trailers].find(item => item.href === path || (path.startsWith('/anime/') && item.href.startsWith('/anime/') && animeId(item) === path.split('/')[2])); if (selected) { page = 'detail'; title = selected.title; } else page = 'error'; }
  if (page === 'error') { res.status(404); title = 'Página não encontrada'; noindex = true; }
  const pageDescription = selected?.summary
    ? selected.summary
    : paragraphs.length ? paragraphs[0]!
    : items.length ? `Explore ${items.length} títulos em destaque no Central do Giro: ${items.slice(0, 2).map(item => item.title).join(' e ')} e organize sua próxima história em português do Brasil.`
    : 'Descubra animes e mangás, explore notícias e recomendações e organize sua próxima história no Central do Giro, em português do Brasil.';
  res.render('central/layout', { data, home: currentHome, seasonLabel, rankingSourceLabel: snapshot ? 'Dados: MyAnimeList' : 'Seleção editorial', catalogUpdatedAt: snapshot?.updatedAt || '', catalogUpdatedLabel: snapshot ? new Date(snapshot.updatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '', copy, navigation, newsEntries, newsDate: (date: string) => new Date(date).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }), page, title: clipTitle(title) + ' · Central do Giro', heading: title, description: descriptionText(pageDescription), canonical: 'https://centraldogiro.com' + (path === '/buscar' ? '/explorar' : path.startsWith('/anime/') && selected ? selected.href : path) + (['/explorar','/buscar'].includes(path) && type === 'manga' ? '?tipo=manga' : ''), q, type, items, selected, paragraphs, guideImage: guides[path]?.image || '', noindex, year: new Date().getUTCFullYear(), json: (value: unknown) => JSON.stringify(value).replace(/</g, '\u003c') });

  return true;
}

/** Attach before shared controllers. Reads only configured site content; never calls the reference site. */
export function centralGiroMiddleware(content: { read(host: string): Promise<PublicContent> }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!['GET', 'HEAD'].includes(req.method) || req.path === '/healthz') return next();
    const host = (req.headers.host || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
    const preview = (process.env.PREVIEW_HOST || process.env.NUXT_PREVIEW_HOST) === host && (process.env.PREVIEW_DOMAIN || process.env.NUXT_PREVIEW_DOMAIN) === 'centraldogiro.com';
    const dev = process.env.NODE_ENV !== 'production' && ['127.0.0.1','localhost'].includes(host) && (process.env.DEV_DOMAIN || process.env.NUXT_DEV_DOMAIN) === 'centraldogiro.com';
    if (host !== 'centraldogiro.com' && !preview && !dev) return next();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    try {
      const media = /^\/anime-media\/([a-f0-9]{64})\.webp$/.exec(req.path);
      if (media) {
        const base = process.env.API_BASE || process.env.NUXT_API_BASE || 'http://127.0.0.1:18081';
        const response = await fetch(new URL('/v1/public/central/media/' + media[1], base), { signal: AbortSignal.timeout(10_000) });
        if (response.status === 404) { res.status(404).end(); return; }
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/webp')) { res.status(503).end(); return; }
        const body = Buffer.from(await response.arrayBuffer());
        if (body.length > 2_000_000) { res.status(503).end(); return; }
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('ETag', '"' + media[1] + '"');
        res.type('image/webp').send(body); return;
      }
      if (!renderCentralGiro(req, res, await content.read(req.headers.host || ''))) next();
    }
    catch (error) {
      const status = (error as { getStatus?: () => number }).getStatus?.() || 503;
      res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Central do Giro</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}

