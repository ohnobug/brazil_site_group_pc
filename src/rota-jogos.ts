import { robotsTxt } from './seo';
import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import reference from './generated/rota-home.json';
import { localAssetPath, marketFor, safeAdvertisementHref } from './market';

const DOMAIN = 'rotadosjogos.com.br';
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const escapeXml = (text: string) => text.replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const policies: Record<string, {title:string; paragraphs:string[]}> = {
  '/sobre': {title:'Sobre o Rota dos Jogos', paragraphs:[
    'O Rota dos Jogos é um portal independente de informação, economia e mercados, com editorias para acompanhar os assuntos do Brasil e do mundo.',
    'A página inicial reúne uma edição de chamadas editoriais de referência e conteúdos publicados pela administração do portal. Cada chamada de referência identifica sua fonte e a data da captura na página de leitura. O portal não tem vínculo institucional com a publicação de origem.',
    'Os textos têm finalidade informativa. As publicações não representam aconselhamento financeiro ou recomendação de investimento.',
  ]},
  '/privacidade': {title:'Privacidade e cookies', paragraphs:[
    'O portal oferece navegação pública, sem exigir cadastro. Não solicitamos senhas, dados bancários ou informações de pagamento.',
    'Quando configurado pela administração, o serviço de estatísticas do portal mede acessos e páginas visitadas. O rastreador respeita a configuração Do Not Track do navegador. Anúncios ou links externos podem adotar políticas próprias.',
    'A pesquisa usa somente os termos digitados para apresentar resultados. O menu e os controles de navegação não dependem de cookies de terceiros.',
  ]},
};

export function rotaJogosMiddleware(content: {domain:(host:string)=>string; read:(host:string)=>Promise<PublicContent>}) {
  return async (req:Request, res:Response, next:NextFunction) => {
    if (!['GET','HEAD'].includes(req.method) || req.path === '/healthz') return next();
    try { if (content.domain(req.headers.host || '') !== DOMAIN) return next(); } catch { return next(); }
    try {
      const data = await content.read(req.headers.host || '');
      const path = req.path.replace(/\/$/,'') || '/';
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0,120) : '';
      const published = data.articles.map(a => ({path:'/articles/'+encodeURIComponent(a.slug), title:a.title, category:data.categories.find(c=>c.id===a.categoryId)?.slug || 'noticias', image:localAssetPath(a.image || a.imageUrl), published:true}));
      const all = [...published, ...reference.articles.map(a=>({...a,published:false}))];
      const category = reference.categories.find(c=>c.path===path) || data.categories.map(c=>({path:'/category/'+encodeURIComponent(c.slug), title:c.name, slug:c.slug})).find(c=>c.path===path);
      const resource = reference.pages.find(p=>p.path===path);
      const editorial = reference.articles.find(a=>a.path===path);
      const article = data.articles.find(a=>'/articles/'+encodeURIComponent(a.slug)===path);
      const urls = ['/',...Object.keys(policies),...reference.categories.filter(c=>all.some(a=>a.category===c.slug)).map(c=>c.path),...reference.pages.map(p=>p.path),...published.map(a=>a.path),...data.categories.filter(c=>all.some(a=>a.category===c.slug)).map(c=>'/category/'+encodeURIComponent(c.slug))];
      if (path === '/api/content') return res.json(data);
      if (path === '/robots.txt') return res.type('text/plain').send(robotsTxt(DOMAIN));
      if (path === '/sitemap.xml') return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(urls)].map(p=>`<url><loc>${escapeXml('https://'+DOMAIN+p)}</loc></url>`).join('')+'</urlset>');
      let page='home', heading='Informação que acompanha o seu mundo';
      let items=all, paragraphs:string[]=[];
      if (path === '/buscar') {
        page='search'; heading='Resultados da busca';
        items=q ? all.filter(a=>normalize(a.title+' '+a.category).includes(normalize(q))) : all;
      } else if (article) { page='article';heading=article.title; }
      else if (editorial) { page='editorial';heading=editorial.title; }
      else if (policies[path]) { page='info';heading=policies[path]!.title;paragraphs=policies[path]!.paragraphs; }
      else if (category) {
        page='category';heading=category.title;
        const matching=all.filter(a=>a.category===category.slug);
        items=matching;
      } else if (resource) {
        page='resource';heading=resource.title;
        paragraphs=['Conhecimento para organizar suas decisões e entender melhor a relação entre economia, tecnologia e finanças pessoais.',
          'Explore as leituras selecionadas a seguir. Compare diferentes fontes, confira as datas das informações e considere seus objetivos antes de tomar decisões.'];
        items=all.filter(a=>['minhas-financas','onde-investir','conteudos'].includes(a.category));
      } else if (path !== '/') {page='error';heading='Página não encontrada';res.status(404);}
      const description = article?.summary || (editorial ? 'Chamada editorial de referência: '+editorial.title : 'Notícias, economia, mercados e finanças no Rota dos Jogos.');
      return res.render('rota/layout', {data,reference,page,heading,items,paragraphs,article,articleImage:article ? localAssetPath(article.image || article.imageUrl) : '',editorial,resource,q,marketFor,safeAdvertisementHref,localAssetPath,fallbackImage:'/images/editorial-fallback.svg',
        title:page==='home'?'Rota dos Jogos — Informação, economia e mercados':heading+' | Rota dos Jogos',
        description,canonical:'https://'+DOMAIN+path,isHome:page==='home',noindex:page==='search'||page==='error'||page==='editorial'||(page==='category'&&!items.length),
        json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c')});
    } catch (error) {
      const status=(error as {getStatus?:()=>number}).getStatus?.() || 503;
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Rota dos Jogos</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}
