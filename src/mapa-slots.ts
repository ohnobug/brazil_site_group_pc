import { robotsTxt } from './seo';
import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import reference from './generated/mapa-home.json';
import { mapaArticleMedia } from './mapa-media';

const DOMAIN = 'mapadosslots.com.br';
function sourceKey(value: string) {
  try {const url = new URL(value); return url.hostname.toLowerCase() + url.pathname.replace(/_1(?=\.html$)/,'');} catch {return '';}
}
const referenceBySource = new Map(reference.articles.map(article=>[sourceKey(article.source),article]));
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const xml = (s: string) => s.replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const policies: Record<string, {title: string; paragraphs: string[]}> = {
  '/sobre': {title:'Sobre o Mapa dos Slots', paragraphs:[
    'O Mapa dos Slots é um portal independente para quem vive os games no Brasil. Reunimos notícias, análises, guias, vídeos e informações sobre jogos.',
    'A página inicial reúne uma edição de referência de 30 de novembro de 2026, com chamadas do Ali213 adaptadas ao português brasileiro. As reportagens disponíveis na íntegra são traduzidas para português do Brasil, com texto e imagens da publicação original e indicação da fonte. As demais chamadas apontam para a fonte específica e suas atualizações.',
    'Os conteúdos publicados pela administração aparecem de forma independente no portal. A navegação é gratuita e não exige cadastro.',
  ]},
  '/privacidade': {title:'Privacidade', paragraphs:[
    'O portal oferece navegação pública e pesquisa de conteúdo, sem exigir cadastro nem solicitar dados de pagamento. A busca usa os termos digitados para filtrar as publicações.',
    'A administração pode configurar anúncios e estatísticas de acesso. O serviço de estatísticas respeita a opção Do Not Track do navegador. Links externos seguem as políticas dos respectivos sites.',
    'As publicações têm finalidade informativa. Imagens, marcas e nomes de jogos pertencem aos respectivos titulares.',
  ]},
};

export function mapaSlotsMiddleware(content: {domain:(host: string)=>string; read:(host: string)=>Promise<PublicContent>}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!['GET', 'HEAD'].includes(req.method) || req.path === '/healthz') return next();
    try { if (content.domain(req.headers.host || '') !== DOMAIN) return next(); } catch { return next(); }
    if (req.path.startsWith('/mapa/media/live/')) return mapaArticleMedia(req,res);
    try {
      const data = await content.read(req.headers.host || '');
      const path = req.path.replace(/\/$/, '') || '/';
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0,120) : '';
      const sourceGroups = new Map<string, typeof data.articles>();
      for (const article of data.articles) {
        const key = sourceKey(article.sourceUrl || '') || 'article:' + article.slug;
        const group = sourceGroups.get(key) || [];
        group.push(article); sourceGroups.set(key, group);
      }
      const published = [...sourceGroups.values()].map(group => {
        // A completed source translation supersedes old headline-only snapshots, without deleting them.
        const a = group.find(article=>article.body.includes('/mapa/media/live/') || article.body.includes('Texto e imagens: Ali213')) || group[0]!;
        const original = referenceBySource.get(sourceKey(a.sourceUrl || ''));
        const first = group.reduce((old, article)=>article.publishedAt < old.publishedAt ? article : old);
        return {path:original?.path || '/articles/'+encodeURIComponent(first.slug),alias:'/articles/'+encodeURIComponent(a.slug),aliases:group.map(article=>'/articles/'+encodeURIComponent(article.slug)),title:a.title,category:original?.category || data.categories.find(c=>c.id===a.categoryId)?.slug || 'noticias',image:'',source:a.sourceUrl || '',capturedAt:a.publishedAt,summary:a.summary,body:a.body,published:true};
      });
      const byPath = new Map(published.map(a=>[a.path,a]));
      const all = [...published, ...reference.articles.filter(a=>!byPath.has(a.path)).map(a=>({...a,summary:'',body:'',published:false}))];
      const alias = published.find(a=>a.aliases.includes(path) && a.path!==path);
      if (alias) return res.redirect(301,alias.path);
      const categories = [...reference.categories, ...data.categories.filter(c=>!reference.categories.some(r=>r.slug===c.slug)).map(c=>({path:'/category/'+encodeURIComponent(c.slug),title:c.name,slug:c.slug}))];
      if (path === '/api/content') return res.json(data);
      if (path === '/robots.txt') return res.type('text/plain').send(robotsTxt(DOMAIN));
      if (path === '/sitemap.xml') {
        const paths = ['/',...Object.keys(policies),...categories.filter(c=>all.some(a=>a.category===c.slug)).map(c=>c.path),...published.map(a=>a.path)];
        return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(paths)].map(p=>`<url><loc>${xml('https://'+DOMAIN+p)}</loc></url>`).join('')+'</urlset>');
      }
      const story = all.find(a=>a.path===path);
      const category = categories.find(c=>c.path===path);
      let page = 'home', heading = 'Notícias, guias e jogos em destaque';
      let items = all;
      let paragraphs: string[] = [];
      if (path === '/buscar') { page='listing';heading='Resultados da busca';items=q?all.filter(a=>normalize(a.title+' '+a.summary).includes(normalize(q))):all; }
      else if (story) {page='story';heading=story.title;}
      else if (category) {page='listing';heading=category.title;items=all.filter(a=>a.category===category.slug);}
      else if (policies[path]) {page='info';heading=policies[path]!.title;paragraphs=policies[path]!.paragraphs;}
      else if (path !== '/') {page='error';heading='Página não encontrada';res.status(404);}
      const description = story?.summary || story?.title || 'Notícias de games, análises, guias, vídeos e jogos em destaque para o público brasileiro no Mapa dos Slots.';
      return res.render('mapa/layout', {data,reference,page,heading,items,paragraphs,story,q,categories,published,
        title:page==='home'?'Mapa dos Slots — Notícias, games e guias':heading+' | Mapa dos Slots', description,
        isHome:page==='home', noindex:path==='/buscar'||page==='error'||(page==='story'&&!story?.published)||(page==='listing'&&!items.length),canonical:'https://'+DOMAIN+path,
        json:(v: unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')});
    } catch (error) {
      const status = (error as {getStatus?:()=>number}).getStatus?.() || 503;
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Mapa dos Slots</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}
