import type {Request,Response,NextFunction} from 'express';
import {NotFoundException,ServiceUnavailableException} from '@nestjs/common';
import {ContentService} from '../content.service';
import type {PublicContent,PublicAd} from '../../shared/types/content';
import {homeSections} from './home-sections';
export interface ScreenWork {id:string;slug:string;title:string;originalTitle:string;kind:string;summary:string;posterUrl:string;backdropUrl:string;year:number|null;durationSeconds:number;director:string;cast:string[];genres:string[];country:string;audio:string;sourceUrl:string;license:string;featured:boolean;sortOrder?:number;episodeCount:number;updatedAt:string}
export interface ScreenEpisode {id:string;title:string;season:number;number:number;url?:string;subtitles?:{label:string;language:string;url:string}[]}
interface Catalog {items:ScreenWork[];total:number;page:number;pageSize:number;genres:string[];years:number[]}
interface Detail {work:ScreenWork;episodes:ScreenEpisode[]}
interface Playback extends Detail {episode:ScreenEpisode;previous:ScreenEpisode|null;next:ScreenEpisode|null}
const domain='cinejogora.com';
const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const xml=escape;
const labels:Record<string,string>={movie:'Filme',series:'Série',animation:'Animação',variety:'Variedades'};
export function safeMediaUrl(value:unknown){if(typeof value!=='string'||/[\s\\]/.test(value))return false;if(value.startsWith('/')&&!value.startsWith('//'))return true;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
function youtube(value:string){try{const u=new URL(value);let id='';if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.searchParams.get('v')||u.pathname.match(/^\/embed\/([\w-]+)$/)?.[1]||'';else if(u.hostname==='youtu.be')id=u.pathname.slice(1);return /^[\w-]{11}$/.test(id)?'https://www.youtube-nocookie.com/embed/'+id+'?rel=0':null;}catch{return null;}}
function ads(data:PublicContent,placement:string){return (data.ads||[]).filter(row=>row.placement===placement).map((row:PublicAd)=>row.kind==='code'?`<aside class="cine-ad" aria-label="Publicidade">${row.code}</aside>`:safeMediaUrl(row.imageUrl)?`<aside class="cine-ad" aria-label="Publicidade">${/^https:\/\//.test(row.linkUrl)?`<a href="${escape(row.linkUrl)}" rel="sponsored noopener" target="_blank">`:''}<img src="${escape(row.imageUrl)}" alt="${escape(row.name)}" loading="lazy">${/^https:\/\//.test(row.linkUrl)?'</a>':''}</aside>`:'').join('');}
export function cineJogoraMiddleware(content:ContentService){
 async function get<T>(path:string,params:Record<string,string>={}):Promise<T>{try{const url=new URL('/v1/public/media'+path,process.env.API_BASE||process.env.NUXT_API_BASE||'http://127.0.0.1:18081');url.search=new URLSearchParams({domain,...params}).toString();const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(response.status===404)throw new NotFoundException();if(!response.ok)throw new Error();return await response.json() as T;}catch(error){if(error instanceof NotFoundException)throw error;throw new ServiceUnavailableException();}}
 async function configuredHero():Promise<(Detail&{adId:string})|null>{
  try{
   const url=new URL('/v1/public/advertisements',process.env.API_BASE||process.env.NUXT_API_BASE||'http://127.0.0.1:18081');url.search=new URLSearchParams({domain,placement:'home_hero'}).toString();
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6000)});if(!response.ok)return null;
   const value=await response.json() as {items:PublicAd[]};
   for(const ad of value.items){
    if(ad.placement!=='home_hero'||ad.kind!=='image'||!safeMediaUrl(ad.imageUrl))continue;
    let slug='';try{const target=new URL(ad.linkUrl);if(target.hostname!==domain||target.username||target.password)continue;slug=target.pathname.match(/^\/obra\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1]||'';}catch{continue;}
    if(!slug)continue;
    try{const detail=await get<Detail>('/'+encodeURIComponent(slug));return {...detail,work:{...detail.work,backdropUrl:ad.imageUrl},adId:ad.id};}catch(error){if(error instanceof NotFoundException)continue;throw error;}
   }
  }catch{}
  return null;
 }
 return async(req:Request,res:Response,next:NextFunction)=>{
  try{if(content.domain(req.headers.host||'')!==domain)return next();}catch{return next();}
  if(['/healthz','/api/content'].includes(req.path))return next();
  let data:PublicContent|undefined;
  try{
   data=await content.read(req.headers.host||'');
   const q=typeof req.query.q==='string'?req.query.q.slice(0,200):'',genre=typeof req.query.genero==='string'?req.query.genero.slice(0,100):'',year=typeof req.query.ano==='string'&&/^\d{4}$/.test(req.query.ano)?req.query.ano:'',sort=['latest','year','title'].includes(String(req.query.ordem))?String(req.query.ordem):'featured';
   const page=Number(req.query.pagina||1);if(!Number.isSafeInteger(page)||page<1||page>10000)return res.redirect(302,req.path);
   const categories:Record<string,{title:string;kind?:string;genre?:string}>={'/filmes':{title:'Filmes',kind:'movie'},'/series':{title:'Séries',kind:'series'},'/animacoes':{title:'Animações',genre:'Animação'},'/variedades':{title:'Variedades',kind:'variety'},'/catalogo':{title:'Todos os títulos'},'/buscar':{title:q?'Resultados para “'+q+'”':'Buscar títulos'},'/destaques':{title:'Em destaque'}};
   let kind=categories[req.path]?.kind||'';const selectedGenre=genre||categories[req.path]?.genre||'';
   const parameters:Record<string,string>={page:String(page),limit:'24',q,sort,...(kind?{kind}:{}),...(selectedGenre?{genre:selectedGenre}:{}),...(year?{year}:{})};
   const pageHref=(number:number)=>{const values=new URLSearchParams();if(q)values.set('q',q);if(genre)values.set('genero',genre);if(year)values.set('ano',year);if(sort!=='featured')values.set('ordem',sort);if(number>1)values.set('pagina',String(number));return req.path+(values.size?'?'+values:'');};
   const canonical='https://'+domain+req.path+(page>1?'?pagina='+page:'');
   const model={data,title:'CineJogora · Filmes e séries para descobrir',description:'Encontre filmes, séries e animações para assistir. Explore histórias, descubra novos títulos e organize sua próxima sessão no CineJogora.',canonical,pathname:req.path,q,genre,year,sort,page,labels,pageHref,safeMediaUrl,ads:(placement:string)=>ads(data!,placement),json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c'),kindLabel:(value:string)=>labels[value]||'Filme',duration:(seconds:number)=>seconds?Math.max(1,Math.round(seconds/60))+' min':'',noindex:!!Object.keys(req.query).length||req.path==='/buscar'||req.path==='/minha-lista',schema:null as unknown};
   const render=(view:string,values:Record<string,unknown>={})=>res.set('Cache-Control','no-store').render('cinejogora.com/'+view,{...model,...values});
   if(req.path==='/robots.txt')return res.type('text/plain').send('User-agent: *\nAllow: /\nSitemap: https://'+domain+'/sitemap.xml\n');
   if(req.path==='/sitemap.xml'){let all:ScreenWork[]=[];for(let p=1;p<=100;p++){const catalog=await get<Catalog>('',{page:String(p),limit:'100'});all.push(...catalog.items);if(p*100>=catalog.total)break;}const urls=['/','/catalogo','/filmes','/series','/animacoes','/variedades','/sobre','/privacidade',...all.map(row=>'/obra/'+row.slug)];return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(path=>'<url><loc>https://'+domain+xml(path)+'</loc></url>').join('')+'</urlset>');}
   if(req.path==='/'){
    const [first,detail]=await Promise.all([get<Catalog>('',{limit:'100'}),configuredHero()]);
    const pages=await Promise.all([
     ...Array.from({length:Math.max(0,Math.min(3,Math.ceil(first.total/100))-1)},(_,index)=>get<Catalog>('',{limit:'100',page:String(index+2)})),
     get<Catalog>('',{limit:'100',sort:'latest'}),
    ]);
    const catalog={...first,items:[...new Map([first,...pages].flatMap(page=>page.items).map(item=>[item.id,item])).values()]};
    const hero=detail?.work;
    return render('home',{catalog,hero,heroAdId:detail?.adId||'',heroPlay:hero&&detail?.episodes[0]?'/assistir/'+hero.slug+'/'+detail.episodes[0].id:'',rows:homeSections(catalog.items)});
   }
   if(req.path==='/inicio/mais'){
    const catalog=await get<Catalog>('',{page:String(page),limit:'24',sort:'latest'});
    const items=catalog.items.map(({slug,title,kind,year,genres,posterUrl,episodeCount})=>({slug,title,kind,year,genres,posterUrl,episodeCount}));
    return res.set('Cache-Control','no-store').json({items,nextPage:page*catalog.pageSize<catalog.total?page+1:null});
   }
   if(categories[req.path]){const catalog=await get<Catalog>('',parameters);if(page>1&&!catalog.items.length)return res.status(404).render('cinejogora.com/error',{...model,status:404,title:'Página não encontrada',noindex:true});return render('catalog',{catalog,heading:categories[req.path].title,title:categories[req.path].title+' · CineJogora'});}
   if(req.path==='/minha-lista')return render('list',{title:'Minha lista · CineJogora'});
   if(req.path==='/sobre'||req.path==='/privacidade')return render('info',{title:(req.path==='/sobre'?'Sobre':'Privacidade')+' · CineJogora',privacy:req.path==='/privacidade'});
   const match=req.path.match(/^\/(obra|assistir)\/([a-z0-9-]+)(?:\/([\w-]+))?\/?$/);
   if(match){const slug=match[2];if(match[1]==='assistir'&&!match[3])return res.redirect(302,'/obra/'+slug);if(match[1]==='obra'&&match[3])throw new NotFoundException();const detail=await get<Detail|Playback>('/'+slug+(match[1]==='assistir'?'/episodes/'+encodeURIComponent(match[3]):''));const work=detail.work;const related=(await get<Catalog>('',{limit:'12'})).items.filter(row=>row.id!==work.id).slice(0,6);const schema={'@context':'https://schema.org','@type':work.kind==='series'?'TVSeries':'Movie',inLanguage:'pt-BR',name:work.title,description:work.summary,image:work.posterUrl?new URL(work.posterUrl,'https://'+domain).href:undefined,url:'https://'+domain+'/obra/'+slug,dateCreated:work.year?String(work.year):undefined,director:work.director?{'@type':'Person',name:work.director}:undefined,genre:work.genres};
    if(match[1]==='assistir'){const playback=detail as Playback;if(!safeMediaUrl(playback.episode.url))throw new ServiceUnavailableException();return render('watch',{...playback,related,embed:youtube(playback.episode.url!),title:work.title+' · '+playback.episode.title+' · CineJogora',description:work.summary,noindex:true});}
    return render('detail',{...detail,related,title:work.title+' · CineJogora',description:work.summary.slice(0,160),schema});
   }
   return res.status(404).render('cinejogora.com/error',{...model,status:404,title:'Página não encontrada',noindex:true});
  }catch(error){const status=error instanceof NotFoundException?404:503;if(data)return res.status(status).render('cinejogora.com/error',{data,title:status===404?'Título não encontrado':'CineJogora temporariamente indisponível',description:'',canonical:'https://'+domain+req.path,status,pathname:req.path,q:'',noindex:true,schema:null,json:JSON.stringify});return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>CineJogora</title><h1>Conteúdo temporariamente indisponível</h1></html>');}
 };
}
