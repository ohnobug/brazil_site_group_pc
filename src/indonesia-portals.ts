import type {Request,Response,NextFunction} from 'express';
import type {PublicArticle,PublicContent} from '../shared/types/content';
import generated from './generated/indonesia-portals.json';
import liveDirections from './generated/live-design-directions.json';
import {indonesiaIndexDecision,indonesiaRobots,publicationDate} from './indonesia-seo';

type Entry={id:string;path:string;sourcePath:string;sourceUrl:string;kind:string;group:string;title:string;gameName:string;provider:string;image:string;sourceWords:number;sourceParagraphs:number};
type Profile={id:string;key:string;name:string;domain:string;reference:string;marker:string;layout:number;palette:number;sourcePages:number;groups:Record<string,{name:string;slug:string}>;entries:Entry[]};
const profiles=generated as unknown as Record<string,Profile>;
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const input=(req:Request,name:string)=>typeof req.query[name]==='string'?String(req.query[name]).slice(0,200):'';
const xml=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));

export function indonesiaPortalsMiddleware(content:{read(host:string):Promise<PublicContent>}){
 return async(req:Request,res:Response,next:NextFunction)=>{
  if(req.method!=='GET'||req.path==='/healthz'||req.path.startsWith('/api/'))return next();
  // Select by the owned host first; other websites keep their original middleware.
  const requested=(req.headers.host||'').split(':')[0].toLowerCase();
  const known=Object.values(profiles).some(p=>p.domain===requested||p.key+'.indonesia.test'===requested);
  if(!known)return next();
  let data:PublicContent;try{data=await content.read(req.headers.host||'');}catch(error){return next(error);}
  const profile=profiles[data.site.id];if(!profile)return next();
  if(!data.articles.some(a=>a.id===profile.marker))return res.status(503).set('Retry-After','60').type('html').send('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="robots" content="noindex"><title>'+profile.name+'</title><h1>'+profile.name+'</h1><p>Konten sedang disiapkan. Silakan kembali sebentar lagi.</p></html>');
  const native=new Map(data.articles.map(a=>[a.id,a]));
  const entries=profile.entries.filter(e=>native.has(e.id)).map(e=>({...e,...native.get(e.id)!,path:e.path,image:e.image,provider:e.provider,kind:e.kind,group:e.group,minutes:Math.max(1,Math.ceil(native.get(e.id)!.body.replace(/<[^>]+>/g,' ').split(/\s+/).length/190))}));
  type Story=typeof entries[number];
  const articles=entries.filter(e=>e.kind!=='home'),games=articles.filter(e=>e.kind==='game');
  const eligible=(entry:typeof entries[number])=>indonesiaIndexDecision(entry.id).indexable;
  const groups=data.categories.map(c=>({id:c.id,name:c.name,path:'/kategori/'+c.slug,count:articles.filter(e=>e.categoryId===c.id).length})).filter(c=>c.count);
  const studios=[...new Set(games.map(g=>g.provider).filter(Boolean))];
  const aliases=new Map(entries.map(e=>[e.sourcePath,e.path]));
  for(const e of entries){if(e.sourcePath.endsWith('/'))aliases.set(e.sourcePath+'index.html',e.path);if(e.sourcePath.endsWith('.html'))aliases.set(e.sourcePath.replace(/\.html$/,''),e.path);}
  aliases.set('/index.html','/');
  const route=req.path;
  if(aliases.has(route)&&aliases.get(route)!==route)return res.redirect(301,aliases.get(route)!);
  const q=input(req,'q'),studio=input(req,'studio'),type=input(req,'jenis');
  const raw=input(req,'halaman'),pageNumber=raw?/^[1-9]\d*$/.test(raw)?Number(raw):0:1,size=18;
  let page='list',heading='Semua halaman',description=data.site.description||'',selected:Story|undefined,items=articles,status=200;
  const direct=entries.find(e=>e.path===route);
  if(route==='/'){page='home';selected=direct;heading=data.site.name;}
  else if(route==='/permainan'){heading=games.length?'Daftar permainan':'Jelajahi koleksi';items=games.length?games:articles;}
  else if(route==='/panduan'){heading='Panduan dan informasi';items=articles.filter(e=>e.kind!=='game');}
  else if(route==='/promosi'){heading='Informasi bonus dan promosi';items=articles.filter(e=>e.kind==='bonus');}
  else if(route==='/cari'){heading=q?'Hasil pencarian: '+q:'Cari di '+data.site.name;items=q?articles.filter(e=>clean(e.title+' '+e.summary+' '+e.gameName+' '+e.provider).includes(clean(q))):articles;}
  else if(route==='/tentang'){page='about';heading='Tentang '+data.site.name;}
  else if(route==='/privasi-situs'){page='privacy';heading='Privasi situs dan statistik kunjungan';}
  else if(route==='/peta-situs'){page='directory';heading='Peta arsip '+data.site.name;}
  else if(route.startsWith('/kategori/')){const group=groups.find(g=>g.path===route);if(group){heading=group.name;items=articles.filter(e=>e.categoryId===group.id);}else status=404;}
  else if(route==='/sitemap.xml'){
   const eligibleEntries=entries.filter(eligible);
   const paths=[...new Set(['/','/tentang','/privasi-situs',...(games.slice(0,size).some(eligible)?['/permainan']:[]),...eligibleEntries.map(e=>e.path)])];
   return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>{const date=publicationDate(eligibleEntries.find(e=>e.path===p)?.publishedAt);return '<url><loc>'+xml('https://'+data.site.domain+p)+'</loc>'+(date?'<lastmod>'+date+'</lastmod>':'')+'</url>';}).join('')+'</urlset>');
  }else if(route==='/robots.txt')return res.type('text/plain').send(indonesiaRobots(data.site.domain));
  else if(direct){page='article';selected=direct;heading=direct.title;description=direct.summary;}
  else status=404;
  if(studio)items=items.filter(e=>clean(e.provider)===clean(studio));
  if(type)items=items.filter(e=>e.kind===type);
  const total=items.length,pages=Math.max(1,Math.ceil(total/size));
  if(!pageNumber||pageNumber>pages||pageNumber>1&&page!=='list')status=404;
  if(status===404){page='error';heading='Halaman tidak ditemukan';description='Buka koleksi atau gunakan pencarian untuk menemukan informasi yang Anda butuhkan.';}
  const pagination=(n:number)=>{const params=new URLSearchParams();for(const [key,value] of Object.entries({q,studio,jenis:type,halaman:n>1?String(n):''}))if(value)params.set(key,value);return route+(params.size?'?'+params:'');};
  const related=selected?articles.filter(e=>e.id!==selected!.id&&(e.group===selected!.group||selected!.provider&&e.provider===selected!.provider)).slice(0,6):[];
  const privacy=entries.find(e=>/privacidade/.test(e.sourcePath)),terms=entries.find(e=>/termos/.test(e.sourcePath));
  const visibleItems=items.slice((pageNumber-1)*size,pageNumber*size);
  const noindex=status===404||route==='/cari'||!!studio||!!type||data.site.domain.endsWith('.test')||(page==='article'&&!!selected&&!eligible(selected))||(page==='list'&&(route!=='/permainan'||!visibleItems.some(eligible)))||page==='directory';
  if(noindex)res.setHeader('X-Robots-Tag','noindex, follow');
  const canonical='https://'+data.site.domain+route+(pageNumber>1?'?halaman='+pageNumber:'');
  const pageTitle=route==='/'?data.site.name+' · Arsip permainan dari '+profile.reference:(page==='article'?'Arsip terjemahan: ':'')+heading+' · '+data.site.name;
  if(route==='/')description='Arsip Bahasa Indonesia dari '+profile.reference+': '+entries.length+' halaman, termasuk '+games.length+' permainan. Sumber ditangkap pada 4 Desember 2026; informasi lama dipisahkan dari penawaran yang berlaku saat ini.';
  const structuredData=page==='article'&&selected?{'@context':'https://schema.org','@type':'Article',headline:selected.title,url:canonical,mainEntityOfPage:canonical,inLanguage:'id',description:description.slice(0,300),datePublished:selected.publishedAt,isBasedOn:selected.sourceUrl,translationOfWork:{'@type':'CreativeWork',url:selected.sourceUrl,inLanguage:'pt-BR'}}:{'@context':'https://schema.org','@type':page==='home'?'WebSite':'CollectionPage',name:pageTitle,url:canonical,inLanguage:'id',description:description.slice(0,300)};
  return res.status(status).render('indonesia/layout',{site:data.site,profile,visual:(liveDirections as Record<string,{mode:string;tone:string;frame:string;font:string}>)[profile.key],entries,articles,games,groups,studios,page,heading,description,selected,items:items.slice((pageNumber-1)*size,pageNumber*size),total,pages,pageNumber,pagination,q,studio,type,related,
   canonical,title:pageTitle,noindex,structuredData,
   sourcePrivacy:privacy?.path,sourceTerms:terms?.path,
   ads:(placement:string)=>(data.ads||[]).filter(a=>a.placement===placement).sort((a,b)=>a.sortOrder-b.sortOrder),
   json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c'),year:new Date().getUTCFullYear(),
   date:(value:string)=>new Date(value).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'})});
 };
}
