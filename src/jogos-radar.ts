import { clipTitle, descriptionText, robotsTxt } from './seo';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response, NextFunction } from 'express';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { ContentService } from './content.service';
import { managedBooks } from './managed-catalogs';
import type { PublicAd, PublicContent } from '../shared/types/content';

interface Book { id: string; slug?: string; title: string; author: string; category: string; categorySlug: string; summary: string; cover: string }
const books: Book[] = JSON.parse(readFileSync(join(process.cwd(), 'views/jogos/data/catalog.json'), 'utf8'));
const categories: string[] = JSON.parse(readFileSync(join(process.cwd(), 'views/jogos/data/categories.json'), 'utf8'));
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = (value: string) => normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clip = (value: string, max = 58) => value.length <= max ? value : value.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
const query = (req: Request, key: string) => typeof req.query[key] === 'string' ? String(req.query[key]).slice(0,100) : '';

function renderAds(ads: PublicAd[], placement: string): string {
  return ads.filter(ad=>ad.placement===placement).sort((a,b)=>a.sortOrder-b.sortOrder).map(ad=>{
    if(ad.kind==='code') return `<aside class="ad-slot" aria-label="Publicidade">${ad.code}</aside>`;
    if(!/^https?:\/\//i.test(ad.imageUrl) && !ad.imageUrl.startsWith('/')) return '';
    const image=`<img src="${escape(ad.imageUrl)}" alt="${escape(ad.name||'Publicidade')}" loading="lazy">`;
    return `<aside class="ad-slot" aria-label="Publicidade">${/^https?:\/\//i.test(ad.linkUrl)?`<a href="${escape(ad.linkUrl)}" target="_blank" rel="sponsored noopener">${image}</a>`:image}</aside>`;
  }).join('');
}
function model(data: PublicContent, req: Request) {
  const combined = [...managedBooks(data), ...books];
  return {data, literary:true, books: combined, categories: [...new Set([...categories, ...combined.map(book => book.category).filter(Boolean)])], slug, year:new Date().getUTCFullYear(), title:'Jogos Radar — Livros, romances e histórias para descobrir', description:'Descubra romances, fantasia, aventuras e autores em destaque. Explore os rankings e encontre sua próxima história no Jogos Radar.', canonical:`https://${data.site.domain}${req.path}`, ads:(placement:string)=>renderAds(data.ads||[],placement)};
}

/** Register before Nest's shared routes. Only the Jogos Radar host is handled here. */
export function registerJogosRadar(app: NestExpressApplication) {
  const content=app.get(ContentService);
  app.use(async (req:Request,res:Response,next:NextFunction)=>{
    let domain:string;
    try {domain=content.domain(req.headers.host||'');} catch {return next();}
    if(domain!=='jogosradar.com') return next();
    // Shared content API and health route keep their existing behavior.
    if(req.path==='/healthz'||req.path==='/api/content') return next();
    try {
      const data=await content.read(req.headers.host||'');
      const m=model(data,req);
      const books = m.books;
      const render=(view:string,extra:object={})=>res.set('Cache-Control','no-store').render('jogos/'+view,{...m,...extra});
      if(req.path==='/') return render('home');
      if(['/catalogo','/buscar'].includes(req.path)) {
        const q=query(req,'q'),category=query(req,'categoria'),author=query(req,'autor');
        const results=books.filter(book=>(!q||normalize(`${book.title} ${book.author} ${book.category}`).includes(normalize(q)))&&(!category||book.categorySlug===category)&&(!author||book.author===author));
        return render('catalog',{results,query:q,category,author,title:q?`Busca: ${q} — Jogos Radar`:'Catálogo de livros — Jogos Radar',canonical:category?`https://${data.site.domain}/catalogo?categoria=${encodeURIComponent(category)}`:`https://${data.site.domain}/catalogo`,noindex:req.path==='/buscar'||!!(q||author)||!results.length});
      }
      const bookMatch=req.path.match(/^\/livros\/([a-zA-Z0-9_-]+)\/?$/);
      if(bookMatch){const book=books.find(book=>(book.slug||book.id)===bookMatch[1]);if(book)return render('book',{book,title:`${clip(book.title)} — Jogos Radar`,description:descriptionText(book.summary||`Conheça ${book.title}, de ${book.author}: ${book.category} em português do Brasil. Descubra a obra e títulos parecidos no catálogo do Jogos Radar.`)});}
      const articleMatch=req.path.match(/^\/articles\/([^/]+)\/?$/);
      if(articleMatch){const article=data.articles.find(article=>article.slug===decodeURIComponent(articleMatch[1]));if(article)return render('article',{article,title:`${clipTitle(article.title)} — Jogos Radar`,description:article.summary});}
      if(['/autores','/sobre','/novidades','/privacidade','/estante'].includes(req.path)) return render('info',{route:req.path.slice(1),title:({'/autores':'Área do autor','/sobre':'Sobre nós','/novidades':'Novidades','/privacidade':'Privacidade','/estante':'Minha estante'}[req.path]||'Jogos Radar')+' — Jogos Radar',noindex:req.path==='/estante'});
      if(req.path==='/robots.txt') return res.type('text/plain').send(robotsTxt(data.site.domain));
      if(req.path==='/sitemap.xml') {
        const paths=['/','/catalogo','/sobre',...books.map(book=>`/livros/${book.slug||book.id}`),...data.articles.map(article=>`/articles/${encodeURIComponent(article.slug)}`)];
        return res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(path=>`<url><loc>${escape(`https://${data.site.domain}${path}`)}</loc></url>`).join('')}</urlset>`);
      }
      return res.status(404).render('jogos/error',{...m,title:'Página não encontrada — Jogos Radar',status:404});
    } catch(error) {
      const status=(error as {getStatus?:()=>number}).getStatus?.()||503;
      return res.status(status).type('html').send(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${status===404?'Página não encontrada':'Conteúdo temporariamente indisponível'}</title><body><main><h1>${status===404?'Página não encontrada':'Conteúdo temporariamente indisponível'}</h1><p>${status===404?'O site ou artigo não está disponível.':'Tente novamente em alguns instantes.'}</p><a href="/">Voltar ao início</a></main></body></html>`);
    }
  });
}
