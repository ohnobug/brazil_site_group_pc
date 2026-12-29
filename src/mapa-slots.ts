import { robotsTxt } from './seo';
import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import reference from './generated/mapa-home.json';
import { mapaArticleMedia } from './mapa-media';
import { createHash } from 'node:crypto';

export interface MapaPage { path:string; title:string; category:string; source:string; state:string; checkedAt:number|null; article:PublicContent['articles'][number]|null }

const DOMAIN = 'mapadosslots.com.br';
function sourceKey(value: string) {
  try {const url = new URL(value); return url.hostname.toLowerCase() + url.pathname.replace(/_1(?=\.html$)/,'');} catch {return '';}
}
const referenceBySource = new Map(reference.articles.map(article=>[sourceKey(article.source),article]));
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plainText = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const cleanSourceResidue = (s: string) => s
  .replace(/Ali213LMAO/gi, 'equipe editorial da fonte consultada')
  .replace(/Ali213(?:\.net)?/gi, 'equipe editorial da fonte consultada')
  .replace(/游侠网游|游侠网|游侠APP|游侠/gi, 'equipe editorial da fonte consultada');
const hasSourceResidue = (s: string) => /\b(?:Ali213|ali213\.net|游侠网|游侠网游|Ali213LMAO)\b/i.test(s);
const indexableArticle = (article: {title:string; summary?:string; body?:string; sourceUrl?:string; source?:string; published?:boolean}) => {
  const title = plainText(article.title || '');
  const summary = plainText(article.summary || '');
  const body = plainText(article.body || '');
  const hasSource = Boolean(article.sourceUrl || article.source);
  const minimumBody = hasSource ? 80 : 20;
  const minimumSummary = hasSource ? 10 : 0;
  return article.published !== false && title.length >= 12 && summary.length >= minimumSummary && body.length >= minimumBody && !hasSourceResidue(title + ' ' + summary + ' ' + body);
};
const xml = (s: string) => s.replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const policies: Record<string, {title: string; paragraphs: string[]}> = {
  '/sobre': {title:'Sobre o Mapa dos Slots', paragraphs:[
    'O Mapa dos Slots é um portal independente para quem vive os games no Brasil. Reunimos notícias, análises, guias, vídeos e informações sobre jogos.',
    'O portal reúne notícias, análises e guias de jogos em português do Brasil. Cada publicação informa quando foi revisada e, quando aplicável, apresenta a fonte consultada. Uma rotina de atualização verifica novos conteúdos e alterações a cada oito horas.',
    'Os conteúdos publicados pela administração aparecem de forma independente no portal. A navegação é gratuita e não exige cadastro.',
  ]},
  '/privacidade': {title:'Privacidade', paragraphs:[
    'O portal oferece navegação pública e pesquisa de conteúdo, sem exigir cadastro nem solicitar dados de pagamento. A busca usa os termos digitados para filtrar as publicações.',
    'A administração pode configurar anúncios e estatísticas de acesso. O serviço de estatísticas respeita a opção Do Not Track do navegador. Links externos seguem as políticas dos respectivos sites.',
    'As publicações têm finalidade informativa. Imagens, marcas e nomes de jogos pertencem aos respectivos titulares.',
  ]},
};

// The content service reuses a snapshot until refresh. Rebuild the derived
// collections only on a new snapshot, keeping request-specific data separate.
function makeIndex(data: PublicContent) {
  const sourceGroups = new Map<string, typeof data.articles>();
  for (const article of data.articles) {
    const key = sourceKey(article.sourceUrl || '') || 'article:' + article.slug;
    const group = sourceGroups.get(key) || [];
    group.push(article); sourceGroups.set(key, group);
  }
  const published = [...sourceGroups.values()].map(group => {
    // A completed source translation supersedes old headline-only snapshots, without deleting them.
    const a = group.find(article=>article.id==='col-'+createHash('sha256').update(data.site.id+':mapa-page:'+article.sourceUrl).digest('hex').slice(0,40)) || [...group].sort((left,right)=>plainText(right.body).length-plainText(left.body).length)[0]!;
    const original = referenceBySource.get(sourceKey(a.sourceUrl || ''));
    const first = group.reduce((old, article)=>article.publishedAt < old.publishedAt ? article : old);
    const owned = a.id==='col-'+createHash('sha256').update(data.site.id+':mapa-page:'+a.sourceUrl).digest('hex').slice(0,40);
    return {path:original?.path || (owned && a.sourceUrl?'/conteudo/'+createHash('sha256').update(a.sourceUrl).digest('hex').slice(0,16):'/articles/'+encodeURIComponent(first.slug)),alias:'/articles/'+encodeURIComponent(a.slug),aliases:group.map(article=>'/articles/'+encodeURIComponent(article.slug)),title:cleanSourceResidue(a.title),category:original?.category || data.categories.find(c=>c.id===a.categoryId)?.slug || 'noticias',image:'',source:a.sourceUrl || '',capturedAt:a.publishedAt,summary:cleanSourceResidue(a.summary),body:cleanSourceResidue(a.body),published:true};
  });
  const indexable = published.filter(indexableArticle);
  const byPath = new Map(published.map(a=>[a.path,a]));
  const all = [...published, ...reference.articles.filter(a=>!byPath.has(a.path)).map(a=>({...a,summary:'',body:'',published:false}))];
  const records = data.articles.map(a => ({...a}));
  const labels = data.categories.map(c => ({...c}));
  const siteId = data.site.id;
  const current = () => siteId === data.site.id &&
    labels.length === data.categories.length && labels.every((c,i) =>
      c.id === data.categories[i].id && c.slug === data.categories[i].slug) &&
    records.length === data.articles.length && records.every((a,i) => {
      const b = data.articles[i];
      return a.id === b.id && a.slug === b.slug && a.categoryId === b.categoryId &&
        a.sourceUrl === b.sourceUrl && a.publishedAt === b.publishedAt &&
        a.title === b.title && a.summary === b.summary && a.body === b.body;
    });
  return { published, indexable, all, current };
}

export function mapaSlotsMiddleware(content: {domain:(host: string)=>string; read:(host: string)=>Promise<PublicContent>; mapaPage?:(host:string,key:string)=>Promise<MapaPage|null>}) {
  const snapshots = new WeakMap<PublicContent, ReturnType<typeof makeIndex>>();
  const getIndex = (data: PublicContent) => {
    const hit = snapshots.get(data);
    if (hit?.current()) return hit;
    const built = makeIndex(data);
    snapshots.set(data, built);
    return built;
  };
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!['GET', 'HEAD'].includes(req.method) || req.path === '/healthz') return next();
    try { if (content.domain(req.headers.host || '') !== DOMAIN) return next(); } catch { return next(); }
    if (req.path.startsWith('/mapa/media/live/')) return mapaArticleMedia(req,res);
    const earlyPath = req.path.replace(/\/$/, '') || '/';
    if (earlyPath === '/robots.txt') return res.type('text/plain').send(robotsTxt(DOMAIN));
    try {
      // Detail pages use the single-page API and never fetch the full archive snapshot.
      const keyMatch = earlyPath.match(/^\/conteudo\/([a-f0-9]{16})$/);
      if (keyMatch && content.mapaPage) {
        const detail = await content.mapaPage(req.headers.host || '', keyMatch[1]);
        if (!detail) return res.status(404).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Página não encontrada</title><h1>Página não encontrada</h1><p>O conteúdo solicitado não está disponível.</p><a href="/">Voltar ao início</a></html>');
        const data: PublicContent = {site: {id:DOMAIN,name:'Mapa dos Slots',domain:DOMAIN,language:'pt-BR',description:'Notícias, guias e jogos em português do Brasil.'}, articles:[], categories:[], ads:[]};
        const story = detail.article ? {path:detail.path,title:cleanSourceResidue(detail.article.title),category:detail.category,image:'',source:detail.source,capturedAt:detail.article.publishedAt,summary:cleanSourceResidue(detail.article.summary),body:cleanSourceResidue(detail.article.body),published:true} : {path:detail.path,title:detail.title || 'Conteúdo em preparação',category:detail.category,image:'',source:detail.source,capturedAt:new Date((detail.checkedAt || Date.now()/1000)*1000).toISOString(),summary:'',body:'',published:false};
        const categories = reference.categories;
        return res.render('mapa/layout', {data,reference,page:'story',heading:story.title,items:[],paragraphs:[],story,q:'',categories,published:story.published?[story]:[],pipelineState:detail.state,title:story.title+' | Mapa dos Slots',description:story.summary || story.title,isHome:false,noindex:!story.published,canonical:'https://'+DOMAIN+detail.path,json:(v: unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')});
      }      const data = await content.read(req.headers.host || '');
      const path = req.path.replace(/\/$/, '') || '/';
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0,120) : '';
      const { published, indexable, all } = getIndex(data);
      const alias = published.find(a=>a.aliases.includes(path) && a.path!==path);
      if (alias) return res.redirect(301,alias.path);
      const categories = [...reference.categories, ...data.categories.filter(c=>!reference.categories.some(r=>r.slug===c.slug)).map(c=>({path:'/category/'+encodeURIComponent(c.slug),title:c.name,slug:c.slug}))];
      if (path === '/api/content') return res.json(data);
      if (path === '/sitemap.xml') {
        const paths = ['/',...Object.keys(policies),...categories.filter(c=>indexable.some(a=>a.category===c.slug)).map(c=>c.path),...indexable.map(a=>a.path)];
        return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(paths)].map(p=>`<url><loc>${xml('https://'+DOMAIN+p)}</loc></url>`).join('')+'</urlset>');
      }
      let story = all.find(a=>a.path===path);
      let pipelineState = '';
      if (/^\/conteudo\/[a-f0-9]{16}$/.test(path) && content.mapaPage) {
        const detail = await content.mapaPage(req.headers.host || '',path.slice('/conteudo/'.length));
        if (detail) {
          if (detail.path!==path) return res.redirect(301,detail.path);
          pipelineState = detail.state;
          if (detail.article) story = {path:detail.path,title:cleanSourceResidue(detail.article.title),category:detail.category,image:'',source:detail.source,capturedAt:detail.article.publishedAt,summary:cleanSourceResidue(detail.article.summary),body:cleanSourceResidue(detail.article.body),published:true};
          else if (!story) story = {path:detail.path,title:detail.title || 'Conteúdo em preparação',category:detail.category,image:'',source:detail.source,capturedAt:new Date((detail.checkedAt || Date.now()/1000)*1000).toISOString(),summary:'',body:'',published:false};
        }
      }
      const category = categories.find(c=>c.path===path);
      let page = 'home', heading = 'Notícias, guias e jogos em destaque';
      let items = all;
      let paragraphs: string[] = [];
      if (path === '/buscar') { page='listing';heading='Resultados da busca';items=q?indexable.filter(a=>normalize(a.title+' '+a.summary).includes(normalize(q))):indexable; }
      else if (story) {page='story';heading=story.title;}
      else if (category) {page='listing';heading=category.title;items=indexable.filter(a=>a.category===category.slug);}
      else if (policies[path]) {page='info';heading=policies[path]!.title;paragraphs=policies[path]!.paragraphs;}
      else if (path !== '/') {page='error';heading='Página não encontrada';res.status(404);}
      const description = story?.summary || story?.title || 'Notícias de games, análises, guias, vídeos e jogos em destaque para o público brasileiro no Mapa dos Slots.';
      return res.render('mapa/layout', {data,reference,page,heading,items,paragraphs,story,q,categories,published:indexable,pipelineState,
        title:page==='home'?'Mapa dos Slots — Notícias, games e guias':heading+' | Mapa dos Slots', description,
        isHome:page==='home', noindex:path==='/buscar'||page==='error'||(page==='story'&&(!story?.published||(!indexable.some(a=>a.path===story?.path) && !indexableArticle({...story, sourceUrl:story?.source}))))||(page==='listing'&&!items.length),canonical:'https://'+DOMAIN+path,
        json:(v: unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')});
    } catch (error) {
      const status = (error as {getStatus?:()=>number}).getStatus?.() || 503;
      if ((req.path.replace(/\/$/, '') || '/') === '/sitemap.xml') {
        return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://'+DOMAIN+'/</loc></url><url><loc>https://'+DOMAIN+'/sobre</loc></url><url><loc>https://'+DOMAIN+'/privacidade</loc></url></urlset>');
      }
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Mapa dos Slots</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}

