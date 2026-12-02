import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import reference from './generated/cinetelaviva.json';
import { robotsTxt } from './seo';

const DOMAIN = 'cinetelaviva.com.br';
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const xml = (value: string) => value.replace(/[<>&"']/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[ch]!));
const policies: Record<string, { title: string; paragraphs: string[] }> = {
  '/sobre': { title: 'Sobre o Cine Tela Viva', paragraphs: [
    'O Cine Tela Viva é um portal independente em português do Brasil, dedicado a ajudar leitores brasileiros a acompanhar assuntos do país.',
    'A seleção inicial reúne breves resumos editoriais de referências públicas. Cada leitura identifica a fonte, a data informada por ela e um link para a reportagem original. Os resumos não substituem a cobertura completa.',
    'As notícias da Agência Brasil são republicadas com indicação da fonte, autoria e data original, conforme a política de reprodução da EBC. A coleta periódica exclui materiais com restrição de reprodução.',
    'O portal não é afiliado à BBC ou à EBC. As fotografias da seleção são creditadas à publicação de origem; marcas e direitos pertencem aos respectivos titulares.',
    'Artigos publicados pela administração aparecem na mesma lista. A seleção de referência foi consultada em 2 de dezembro de 2026 e não representa um serviço de notícias em tempo real.',
  ] },
  '/privacidade': { title: 'Privacidade e cookies', paragraphs: [
    'A leitura é pública e não exige cadastro. A busca usa o termo informado para encontrar conteúdos deste portal.',
    'Quando habilitadas, as estatísticas medem visitas e páginas consultadas, respeitando a preferência Do Not Track do navegador. O portal não solicita dados bancários ou senhas.',
    'Anúncios e páginas externas podem usar tecnologias próprias. Consulte as políticas de cada destino antes de compartilhar informações pessoais.',
  ] },
  '/politica-editorial': { title: 'Política editorial', paragraphs: [
    'Distinguimos artigos publicados pelo portal de resumos de referências externas. Um resumo sempre oferece acesso à fonte original e preserva a data de referência.',
    'Não apresentamos resumos como apuração própria, nem atribuímos autoria, avaliações ou horários de atualização que não possam ser verificados.',
    'Os conteúdos de referência têm finalidade informativa. Fotografias e vídeos mantêm o crédito da origem; vídeos são acessados na publicação responsável.',
  ] },
};

export function cineTelaVivaMiddleware(content: { domain: (host: string) => string; read: (host: string) => Promise<PublicContent> }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!['GET', 'HEAD'].includes(req.method) || req.path === '/healthz') return next();
    try { if (content.domain(req.headers.host || '') !== DOMAIN) return next(); } catch { return next(); }
    try {
      const data = await content.read(req.headers.host || '');
      const path = req.path.replace(/\/$/, '') || '/';
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120).trim() : '';
      const published = data.articles.map(article => ({
        ...article, path: '/articles/' + encodeURIComponent(article.slug), published: true,
        category: data.categories.find(c => c.id === article.categoryId)?.slug || 'brasil',
        label: data.categories.find(c => c.id === article.categoryId)?.name || 'Brasil',
        date: article.sourcePublishedAt || article.publishedAt, sourceLabel: article.sourceUrl?.startsWith('https://agenciabrasil.ebc.com.br/') ? 'Agência Brasil' : 'Cine Tela Viva', image: /<img\b[^>]*\bsrc=["'](https?:\/\/[^"'<>\s]+|\/[^/][^"'<>\s]*)["']/i.exec(article.body)?.[1] || '',
        alt: '', video: false, source: article.sourceUrl || '',
      })).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
      const curated = reference.articles.map(article => ({ ...article, published: false, sourceLabel: 'BBC', label: article.category === 'esporte' ? 'Esporte' : article.category === 'economia' ? 'Economia' : 'Política' }));
      const all = [...published, ...curated];
      const navigation = [...reference.categories, ...data.categories.map(c=>({slug:c.slug,title:c.name}))].filter((c,i,rows)=>rows.findIndex(row=>row.slug===c.slug)===i);
      let items = all;
      const story = all.find(a => a.path === path);
      const category = navigation.find(c => '/editoria/' + c.slug === path) || data.categories.map(c => ({ slug: c.slug, title: c.name })).find(c => '/editoria/' + c.slug === path);
      const policy = policies[path];
      let page = 'home', heading = 'Brasil';
      if (path === '/buscar') {
        page = 'search'; heading = 'Buscar no Cine Tela Viva';
        items = q ? all.filter(a => normalize(a.title + ' ' + a.summary + ' ' + a.label).includes(normalize(q))) : [];
      } else if (story) { page = 'story'; heading = story.title; }
      else if (policy) { page = 'info'; heading = policy.title; }
      else if (category) { page = 'category'; heading = category.title; items = category.slug === 'brasil' ? all : all.filter(a => a.category === category.slug); }
      else if (path === '/videos') { page = 'category'; heading = 'Vídeos'; items = all.filter(a => a.video); }
      else if (path === '/api/content') return res.json(data);
      else if (path === '/robots.txt') return res.type('text/plain').send(robotsTxt(DOMAIN));
      else if (path === '/sitemap.xml') {
        const urls = ['/', ...Object.keys(policies), ...published.map(a => a.path), ...reference.categories.filter(c => c.slug === 'brasil' || all.some(a => a.category === c.slug)).map(c => '/editoria/' + c.slug), ...data.categories.filter(c => published.some(a => a.category === c.slug)).map(c => '/editoria/' + c.slug)];
        return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + [...new Set(urls)].map(p => '<url><loc>' + xml('https://' + DOMAIN + p) + '</loc></url>').join('') + '</urlset>');
      } else if (path !== '/') { page = 'error'; heading = 'Página não encontrada'; res.status(404); }
      const rawPage = typeof req.query.pagina === 'string' ? req.query.pagina : '1';
      const pageNumber = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 0;
      const pages = Math.max(1, Math.ceil(items.length / 8));
      if (['home', 'search', 'category'].includes(page) && (pageNumber < 1 || pageNumber > pages)) { page = 'error'; heading = 'Página não encontrada'; res.status(404); }
      const isHome = page === 'home';
      const canonical = 'https://' + DOMAIN + path + (pageNumber > 1 && page !== 'error' ? '?pagina=' + pageNumber : '');
      const pageLink = (number: number) => path + '?' + new URLSearchParams({ ...(q ? { q } : {}), ...(number > 1 ? { pagina: String(number) } : {}) }).toString();
      const numbers = [...new Set([1,pageNumber-1,pageNumber,pageNumber+1,pages])].filter(n=>n>=1&&n<=pages).sort((a,b)=>a-b);
      const pageSlots:(number|null)[]=[]; for(const n of numbers){const prior=pageSlots.at(-1);if(typeof prior==='number'&&n-prior>1)pageSlots.push(null);pageSlots.push(n);}
      const description = story?.summary || 'Notícias e leituras sobre o Brasil. Política, economia e esporte em português brasileiro, com fontes e contexto.';
      return res.render('cinetelaviva/layout', { data, reference, navigation, pageSlots, page, heading, story, policy, category, q, isHome, pageNumber, pages, total: items.length, items: items.slice((pageNumber - 1) * 8, pageNumber * 8), pageLink,
        title: isHome ? 'Brasil — Cine Tela Viva' : heading + ' | Cine Tela Viva', description, canonical,
        noindex: ['search', 'error'].includes(page) || (page === 'story' && !story?.published) || (page === 'category' && !items.length),
        dateLabel: (value: string) => { const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T12:00:00Z' : value); return Number.isNaN(date.valueOf()) ? '' : date.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'short', year: 'numeric' }); },
        json: (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c'),
      });
    } catch (error) {
      const status = (error as { getStatus?: () => number }).getStatus?.() === 404 ? 404 : 503;
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Cine Tela Viva</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}
