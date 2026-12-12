import express from 'express';
import type {Request,Response,NextFunction} from 'express';
import {join} from 'node:path';
import generated from './generated/indonesia-batch3.json';
import {ContentService} from './content.service';
import type {PublicContent} from '../shared/types/content';

type Profile={id:string;key:string;domain:string;language:string;marker:string;entries:{id:string;path:string;sourcePath:string}[]};
const profiles=Object.values(generated) as unknown as Profile[];
const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
type Reader={read(host:string):Promise<PublicContent>};
/** One process is pinned to one site. Management and persistence stay in the central API. */
export function createSiteApp(domain:string,options:{content?:Reader;rich?:boolean}={}){
 const profile=profiles.find(p=>p.domain===domain);
 if(!profile)throw Error('SITE_DOMAIN must identify one configured Indonesian site');
 const app=express(),reader=options.content||new ContentService();
 const content:Reader={read:async()=>{const value=await reader.read(profile.domain);if(value.site.id!==profile.id||value.site.domain!==profile.domain)throw Error('Pinned site response mismatch');return value;}};
 app.disable('x-powered-by');app.set('views',join(process.cwd(),'views'));app.set('view engine','ejs');
 app.get('/healthz',(_req,res)=>res.json({status:'ok',domain:profile.domain}));
 app.use((req:Request,res:Response,next:NextFunction)=>{
  const host=(req.headers.host||'').toLowerCase().replace(/:\d+$/,'');
  if(![profile.domain,'www.'+profile.domain].includes(host))return res.status(421).type('text').send('Domain tidak sesuai dengan kontainer ini.');
  if(!['GET','HEAD'].includes(req.method))return res.status(405).set('Allow','GET, HEAD').end();
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('Cache-Control','no-store');
  if(host==='www.'+profile.domain)return res.redirect(301,'https://'+profile.domain+req.originalUrl);
  next();
 });
 app.use('/nusantara3/source/'+profile.key,express.static(join(process.cwd(),'public/nusantara3/source',profile.key),{index:false,dotfiles:'deny',maxAge:'1h',fallthrough:false}));
 app.use('/nusantara3/editorial',express.static(join(process.cwd(),'public/nusantara3/editorial'),{index:false,dotfiles:'deny',maxAge:'1d',fallthrough:false}));
 app.get('/nusantara3/site.css',(_req,res)=>res.sendFile('site-v2.css',{root:join(process.cwd(),'public/nusantara3')}));
 app.get('/nusantara3/brands/'+profile.key+'.svg',(_req,res)=>res.sendFile(profile.key+'.svg',{root:join(process.cwd(),'public/nusantara3/brands')}));
 if(options.rich!==false&&process.env.SITE_VIEW!=='basic'){
  try{const rich=require('./nusantara3') as {nusantara3Middleware:(r:Reader)=>express.RequestHandler};app.use(rich.nusantara3Middleware(content));}
  catch(error){if((error as NodeJS.ErrnoException).code!=='MODULE_NOT_FOUND')throw error;}
 }
 app.use(async(req:Request,res:Response,next:NextFunction)=>{
  try{
   if(req.path.startsWith('/nusantara3/'))return res.status(404).type('text').send('Berkas tidak ditemukan.');
   const data=await content.read(profile.domain);
   if(!data.articles.some(a=>a.id===profile.marker))return res.status(503).set('Retry-After','60').send('Konten sedang disiapkan.');
   const entry=profile.entries.find(e=>e.path===req.path||e.sourcePath===req.path);
   if(entry&&req.path!=='/'){const a=data.articles.find(a=>a.id===entry.id);if(a)return res.redirect(302,'/articles/'+encodeURIComponent(a.slug));}
   const match=req.path.match(/^\/articles\/([^/]+)$/),article=match?data.articles.find(a=>a.slug===decodeURIComponent(match[1])):undefined;
   if(req.path==='/robots.txt')return res.type('text').send('User-agent: *\nAllow: /\nSitemap: https://'+profile.domain+'/sitemap.xml\n');
   if(req.path==='/sitemap.xml')return res.type('application/xml').send('<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...data.articles.map(a=>'/articles/'+encodeURIComponent(a.slug))].map(p=>'<url><loc>https://'+profile.domain+escape(p)+'</loc></url>').join('')+'</urlset>');
   if(req.path!=='/'&&!article)return res.status(404).type('text').send('Halaman tidak ditemukan.');
   const title=article?.title||data.site.name;
   const tracking=data.site.umami?.domain===profile.domain?'<script defer src="'+escape(data.site.umami.scriptUrl)+'" data-website-id="'+escape(data.site.umami.websiteId)+'" data-domains="'+profile.domain+'" data-do-not-track="true"></script>':'';
   return res.type('html').send('<!doctype html><html lang="id-ID"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+'</title><link rel="canonical" href="https://'+profile.domain+escape(req.path)+'">'+tracking+'<style>body{max-width:72rem;margin:auto;padding:24px;font:17px/1.7 system-ui;color:#162d29;background:#f4f5ed}a{color:#13564c}img{max-width:100%;height:auto}table{display:block;max-width:100%;overflow:auto}li{margin:12px 0}</style></head><body><header><a href="/">'+escape(data.site.name)+'</a><p>Untuk pembaca di Indonesia · Bahasa Indonesia · Asia/Jakarta</p></header><main><h1>'+escape(title)+'</h1>'+(article?article.body:'<p>'+escape(data.site.description)+'</p><ul>'+data.articles.map(a=>'<li><a href="/articles/'+encodeURIComponent(a.slug)+'">'+escape(a.title)+'</a></li>').join('')+'</ul>')+'</main></body></html>');
  }catch(error){next(error);}
 });
 app.use((error:unknown,_req:Request,res:Response,_next:NextFunction)=>{const code=(error as {getStatus?:()=>number;status?:number})?.getStatus?.()||(error as {status?:number})?.status||503;res.status(code===404?404:503).type('text').send(code===404?'Halaman tidak ditemukan.':'Informasi sementara tidak tersedia.');});
 return app;
}
if(require.main===module){createSiteApp(process.env.SITE_DOMAIN||'').listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0');}
