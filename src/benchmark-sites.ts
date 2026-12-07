import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import firstBatch from './generated/benchmark-batch1.json';
import secondBatch from './generated/benchmark-batch2.json';
import sourceMedia from './generated/benchmark-media.json';
import {renderExpandedBenchmark} from './benchmark-expanded';

const catalog = [...firstBatch, ...secondBatch];

export const benchmarkSites = catalog;
const text = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const safe = (value: string) => value.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const query = (req: Request,name: string) => typeof req.query[name]==='string'?String(req.query[name]).slice(0,180):'';
const number = (value: unknown) => value===undefined?1:typeof value==='string'&&/^[1-9]\d*$/.test(value)?Number(value):0;
export function benchmarkSitesMiddleware(content: { read(host: string): Promise<PublicContent> }) {
 return async (req: Request,res: Response,next: NextFunction) => {
  if(req.method!=='GET'||req.path==='/healthz'||req.path.startsWith('/api/'))return next();
  let data: PublicContent;
  try {data=await content.read(req.headers.host||'');}catch(error){return next(error);}
  const design=catalog.find(site=>site.id===data.site.id);
  if(!design)return next();
  if(renderExpandedBenchmark(req,res,data,design))return;
  // Newly imported source-scale records remain hidden until their home is published.
  data={...data,articles:data.articles.filter(a=>!a.id.startsWith('bench_x_')&&!a.id.startsWith('bench_full_home_'))};
  const media=(sourceMedia as Record<string,{hero:{src:string;alt:string};secondary:{src:string;alt:string};articles:Record<string,{src:string;alt:string}>}>)[design.id];
  const pathname=req.path;
  if(pathname.length>1&&pathname.endsWith('/'))return res.redirect(301,pathname.slice(0,-1)+(req.url.includes('?')?req.url.slice(req.url.indexOf('?')):''));
  const articles=data.articles.map(a=>{
   const first=/<img[^>]+src=["']([^"']+)["']/i.exec(a.body||'')?.[1];
   const captured=media.articles[a.id]||media.articles[a.slug]||media.hero;
   const image=first&&(/^(https?:\/\/|\/(?!\/))/.test(first))?first:captured.src;
   return {...a,image,imageAlt:captured.alt,href:'/guia/'+a.slug,category:data.categories.find(c=>c.id===a.categoryId)?.name||'Guias',minutes:Math.max(2,Math.ceil((a.body||'').replace(/<[^>]+>/g,' ').split(/\s+/).length/180))};
  });
  const categories=data.categories.map(c=>({...c,href:'/colecao/'+c.slug,count:articles.filter(a=>a.categoryId===c.id).length}));
  const preview=/\.(test|invalid)$/.test(data.site.domain);
  let page='home',heading=design.headline,title=data.site.name,description=data.site.description||design.intro,items=articles,selected:typeof articles[number]|null=null,status=200;
  const q=query(req,'q'),pageNumber=number(req.query.pagina);
  if(pathname==='/guias') {page='listing';heading='Guias para a sua próxima descoberta';}
  else if(pathname==='/buscar'){page='listing';heading=q?'Resultados para “'+q+'”':'Encontre o seu próximo assunto';items=q?articles.filter(a=>text(a.title+' '+a.summary+' '+a.category).includes(text(q))):articles;}
  else if(pathname.startsWith('/colecao/')){page='listing';const category=categories.find(c=>c.slug===pathname.slice(9));if(category){heading=category.name;description=category.name+' · '+data.site.name;items=articles.filter(a=>a.categoryId===category.id);}else status=404;}
  else if(pathname.startsWith('/guia/')){page='article';selected=articles.find(a=>a.slug===pathname.slice(6))||null;if(selected){heading=selected.title;description=selected.summary;}else status=404;}
  else if(['/sobre','/privacidade','/termos'].includes(pathname)){page='information';heading=pathname==='/sobre'?'Sobre '+data.site.name:pathname==='/privacidade'?'Privacidade':'Termos de uso';}
  else if(pathname!=='/'&&!['/robots.txt','/sitemap.xml'].includes(pathname))status=404;
  const paths=['/','/guias','/sobre','/privacidade','/termos',...categories.map(c=>c.href),...articles.map(a=>a.href)];
  if(pathname==='/robots.txt')return res.type('text/plain').send(preview?'User-agent: *\nDisallow: /\n':`User-agent: *\nAllow: /\nDisallow: /buscar\nSitemap: https://${data.site.domain}/sitemap.xml\n`);
  if(pathname==='/sitemap.xml')return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+safe('https://'+data.site.domain+p)+'</loc></url>').join('')+'</urlset>');
  if(!pageNumber||pageNumber>Math.max(1,Math.ceil(items.length/12)))status=404;
  if(status===404){page='error';heading='Esta página não está por aqui';description='Volte à biblioteca para encontrar um guia ou uma coleção.';}
  if(page!=='home')title=heading+' · '+data.site.name;
  const total=items.length,pages=Math.max(1,Math.ceil(total/12));
  const pageHref=(n:number)=>{const p=new URLSearchParams();if(q)p.set('q',q);if(n>1)p.set('pagina',String(n));return pathname+(p.size?'?'+p:'');};
  return res.status(status).render('benchmarks/layout',{data,site:data.site,design,media,articles,categories,page,heading,title,description,selected,items:page==='listing'?items.slice((pageNumber-1)*12,pageNumber*12):items,q,pathname,total,pages,pageNumber,pageHref,preview,
   canonical:'https://'+data.site.domain+pathname+(pageNumber>1?'?pagina='+pageNumber:''),noindex:preview||status===404||pathname==='/buscar'||!articles.length,
   date:(date:string)=>{const d=new Date(date);return Number.isNaN(+d)?'':d.toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'});},
   year:new Date().getUTCFullYear(),json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c'),
   ads:(placement:string)=>(data.ads||[]).filter(a=>a.placement===placement).sort((a,b)=>a.sortOrder-b.sortOrder),
  });
 };
}
