import { robotsTxt } from './seo';
import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import reference from './generated/universo-home.json';
import { localAssetPath, marketFor, safeAdvertisementHref } from './market';

const DOMAIN = 'universogiro.com.br';
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const xml = (value: string) => value.replace(/[<>&"']/g, c => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;', "'":'&apos;' }[c]!));
interface Story {
  path: string; title: string; summary: string; category: string; image: string; date: string;
  kind: string; source?: string; sourceName?: string; duration?: string; body?: string;
}
const navigation = [
  { title:'Início', path:'/' }, { title:'Vídeos', path:'/videos' }, { title:'Notícias', path:'/noticias' },
  { title:'Equipes', path:'/equipes' }, { title:'Jogadores', path:'/jogadores' }, { title:'Jogos', path:'/partidas' },
  { title:'Classificação', path:'/classificacao' }, { title:'Estatísticas', path:'/estatisticas' }, { title:'NBA Cup', path:'/nba-cup' },
];
const policies: Record<string, { title:string; paragraphs:string[] }> = {
  '/sobre': { title:'Sobre o Universo Giro', paragraphs:[
    'O Universo Giro é um portal independente para quem acompanha basquete no Brasil. Reunimos notícias, jogos, vídeos e caminhos para conhecer as equipes e os jogadores da NBA.',
    'Nossa edição de referência foi preparada em 30 de novembro de 2026 a partir de informações públicas da NBA. Chamadas e resumos identificam a publicação de origem. Os placares correspondem à rodada indicada; esta edição não oferece atualização em tempo real. Novos conteúdos publicados pela administração aparecem na página inicial e na busca.',
    'O Universo Giro não é um site oficial da NBA e não tem vínculo institucional com a liga ou suas equipes. Nomes, marcas e imagens esportivas pertencem aos respectivos titulares.',
  ]},
  '/privacidade': { title:'Privacidade e cookies', paragraphs:[
    'A leitura do portal é pública e não exige cadastro. A pesquisa utiliza os termos informados para encontrar conteúdos desta edição e artigos publicados no portal.',
    'Quando configuradas pela administração, as estatísticas de acesso respeitam a opção Do Not Track do navegador. Publicidade e páginas externas podem usar serviços com políticas próprias.',
    'Os controles de menu, carrossel e navegação não dependem de cookies de terceiros. Não solicitamos senhas, dados de pagamento ou dados bancários.',
  ]},
};

export function universoGiroMiddleware(content: { domain:(host:string)=>string; read:(host:string)=>Promise<PublicContent> }) {
  return async (req:Request, res:Response, next:NextFunction) => {
    if (!['GET','HEAD'].includes(req.method) || req.path === '/healthz') return next();
    try { if (content.domain(req.headers.host || '') !== DOMAIN) return next(); } catch { return next(); }
    try {
      const data = await content.read(req.headers.host || '');
      const path = req.path.replace(/\/$/, '') || '/';
      if (path === '/index') return res.redirect(301, '/');
      if (path === '/api/content') return res.json(data);
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0,120) : '';
      const published: Story[] = data.articles.map(a=>({ path:'/articles/'+encodeURIComponent(a.slug),title:a.title,summary:a.summary,
        category:data.categories.find(c=>c.id===a.categoryId)?.slug || 'noticias',image:localAssetPath(a.image || a.imageUrl),date:a.publishedAt,kind:'published',body:a.body }));
      const stories: Story[] = [...published, ...reference.articles, ...reference.videos];
      const localCategory = data.categories.find(c=>path==='/category/'+encodeURIComponent(c.slug));
      let page = 'home', heading = 'O seu universo é o basquete';
      let items = stories, paragraphs:string[] = [];
      const story = stories.find(a=>a.path===path);
      const team = reference.teams.find(t=>t.path===path);
      const player = reference.players.find(p=>p.path===path);
      const game = reference.games.find(g=>g.path===path);
      if (story) { page='story';heading=story.title; }
      else if (team) { page='team';heading=team.name;items=stories.filter(a=>normalize(a.title+' '+a.summary).includes(normalize(team.name.split(' ').slice(-1)[0]!))); }
      else if (player) { page='player';heading=player.name;items=stories.filter(a=>normalize(a.title+' '+a.summary).includes(normalize(player.name.split(' ').slice(-1)[0]!))); }
      else if (game) { page='game';heading=`${game.away} x ${game.home}`; }
      else if (path === '/buscar') { page='listing';heading='Resultados da busca';items=q?stories.filter(a=>normalize(a.title+' '+a.summary+' '+a.category).includes(normalize(q))):stories; }
      else if (path === '/noticias') { page='listing';heading='Notícias';items=stories.filter(a=>a.kind!=='video'); }
      else if (path === '/videos') { page='listing';heading='Vídeos e melhores momentos';items=stories.filter(a=>a.kind==='video'); }
      else if (path === '/nba-cup' || path === '/especiais' || localCategory) {
        page='listing';heading=localCategory?.name || (path==='/nba-cup'?'NBA Cup':'Especiais');
        items=stories.filter(a=>a.category===(localCategory?.slug || path.slice(1)));
      } else if (path === '/brasil') { page='brasil';heading='O Brasil no universo do basquete'; }
      else if (path === '/equipes') {page='teams';heading='Equipes da NBA';}
      else if (path === '/jogadores') {page='players';heading='Jogadores: talento sem fronteiras';}
      else if (path === '/partidas') {page='games';heading='Jogos e resultados';}
      else if (path === '/classificacao') {page='standings';heading='Classificação da NBA';}
      else if (path === '/estatisticas') {page='stats';heading='Destaques da rodada';}
      else if (policies[path]) {page='info';heading=policies[path]!.title;paragraphs=policies[path]!.paragraphs;}
      else if (path === '/robots.txt') return res.type('text/plain').send(robotsTxt(DOMAIN));
      else if (path === '/sitemap.xml') {
        const urls=['/',...navigation.map(n=>n.path),'/brasil','/especiais',...Object.keys(policies),...published.map(s=>s.path),...reference.teams.map(t=>t.path),...reference.players.map(p=>p.path),...reference.games.map(g=>g.path),...data.categories.map(c=>'/category/'+encodeURIComponent(c.slug))];
        return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(urls)].map(p=>`<url><loc>${xml('https://'+DOMAIN+p)}</loc></url>`).join('')+'</urlset>');
      } else if (path !== '/') {page='error';heading='Página não encontrada';res.status(404);}
      const description=story?.summary || 'Notícias de basquete, vídeos, equipes e resultados da NBA em português no Universo Giro. Um portal independente para a torcida brasileira.';
      return res.render('universo/layout', {data,reference,navigation,path,page,heading,items,paragraphs,story,team,player,game,q,published,pageMarket:marketFor(data.site.language,data.site.domain),marketFor,safeAdvertisementHref,localAssetPath,fallbackImage:'/images/editorial-fallback.svg',
        title:page==='home'?'Universo Giro — Basquete, NBA e a paixão brasileira':heading+' | Universo Giro',description,
        canonical:'https://'+DOMAIN+path,isHome:page==='home',noindex:path==='/buscar'||page==='error'||(page==='story'&&story?.kind!=='published')||(page==='listing'&&!items.length),
        teamByAbbr:(abbr:string)=>reference.teams.find(t=>t.abbr===abbr),
        date:(value:string)=>{const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'}).format(d);},
        json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c')});
    } catch (error) {
      const status=(error as {getStatus?:()=>number}).getStatus?.() || 503;
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Universo Giro</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}
