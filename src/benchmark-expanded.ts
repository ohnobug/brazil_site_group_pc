import type {Request,Response} from 'express';
import type {PublicArticle,PublicContent} from '../shared/types/content';
import raw from './generated/benchmark-expansion.json';
import liveDirections from './generated/live-design-directions.json';

type Entry={id:string;path:string;aliases:string[];kind:string;group:string;games:string[];title:string;slug:string;image:string;imageAlt:string;intent:string;term:string;focus:string;words:number;sourceWords:number};
type Profile={key:string;headline:string;intro:string;marker:string;groups:Record<string,string>;entries:Entry[];games:{key:string;name:string;path:string;image:string;provider?:string}[]};
const catalog=raw as unknown as Record<string,Profile>;
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const xml=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const query=(req:Request,key:string)=>typeof req.query[key]==='string'?String(req.query[key]).slice(0,180):'';
const groupSlugs:Record<string,string>={games:'jogos',guides:'guias',concepts:'glossario',comparisons:'comparativos',mobile:'no-celular',offers:'condicoes-e-ofertas',help:'ajuda',studios:'estudios',collections:'colecoes',editorial:'revista'};
const pg=new Set(['wild-bandito','cash-mania','ganesha-gold','fortune-ox','fortune-tiger','fortune-rabbit','fortune-mouse','fortune-snake','fortune-dragon','lucky-neko','mahjong-ways','mahjong-ways-2','treasures-of-aztec','songkran-splash','jungle-delight','caishen-wins','diner-delights','pinata-wins']);
const pp=new Set(['fruit-party','sweet-bonanza','sweet-bonanza-1000','gates-of-olympus','gates-of-olympus-1000','sugar-rush','big-bass-bonanza','wolf-gold','starlight-princess','the-dog-house','aztec-gems','jokers-jewels']);
const knownProvider=(game:string)=>pg.has(game)?'PG Soft':pp.has(game)?'Pragmatic Play':['le-bandit','chaos-crew','le-zeus'].includes(game)?'Hacksaw Gaming':['book-of-dead','fire-joker'].includes(game)?'Play’n GO':['super-ace','money-coming','mega-ace','fortune-gems','charge-buffalo','boxing-king'].includes(game)?'TaDa Gaming':'';
export function renderExpandedBenchmark(req:Request,res:Response,data:PublicContent,design:{id:string;key:string;name:string}){
 const savedProfile=catalog[data.site.id];
 // The home record is published last, after all content and routes pass validation.
 if(!savedProfile||!data.articles.some(a=>a.id===savedProfile.marker))return false;
 const profile={...savedProfile,intro:data.site.description||savedProfile.intro};
 const provider=(game:string)=>profile.games.find(g=>g.key===game)?.provider||knownProvider(game);
 const published=new Map(data.articles.map(a=>[a.id,a]));
 const entries=profile.entries.filter(e=>published.has(e.id)).map(e=>{
  const a=published.get(e.id)!;
  const category=data.categories.find(c=>c.id===a.categoryId);
  return {...e,...a,path:e.path,image:e.image,imageAlt:e.imageAlt,title:a.title,minutes:Math.max(1,Math.ceil(a.body.replace(/<[^>]+>/g,' ').split(/\s+/).length/190)),category:category?.name||profile.groups[e.group]||'Guias',categoryPath:category?'/colecao/'+category.slug:'/guias'};
 });
 type Story=typeof entries[number];
 const content=entries.filter(e=>e.kind!=='home'&&e.kind!=='policy'),games=entries.filter(e=>e.kind==='game');
 const groups=data.categories.map(c=>({id:c.id,key:c.id.replace('bench_cat_'+profile.key+'_',''),name:c.name,path:'/colecao/'+c.slug,count:content.filter(e=>e.categoryId===c.id).length})).filter(g=>g.count>0);
 const policy=(privacy:boolean)=>entries.find(e=>e.kind==='policy'&&(/privacidade/.test(e.path)===privacy));
 const path=req.path,q=query(req,'q'),studio=query(req,'estudio'),game=query(req,'jogo'),kind=query(req,'tipo');
 const pageRaw=query(req,'pagina'),pageNumber=!pageRaw?1:/^[1-9]\d*$/.test(pageRaw)?Number(pageRaw):0,pageSize=18;
 const preview=/\.(test|invalid)$/.test(data.site.domain);
 const aliases=new Map(profile.entries.flatMap(e=>e.aliases.map(a=>[a,e.path] as const)));
 for(const [old,target] of [['/index.html','/'],['/privacidade',policy(true)?.path],['/termos',policy(false)?.path]] as const)if(target&&old!==target)aliases.set(old,target);
 if(aliases.has(path)&&aliases.get(path)!==path){res.redirect(301,aliases.get(path)!);return true;}
 const direct=entries.find(e=>e.path===path);
 let page='listing',selected:Story|null=null,items=content,heading='Toda a biblioteca',description=profile.intro,status=200;
 if(path==='/'){page='home';selected=direct||null;heading=profile.headline;}
 else if(path==='/catalogo'){items=games.length?games:content;heading=games.length?'Catálogo de jogos':'Biblioteca de guias';}
 else if(path==='/guias'){items=content.filter(e=>!['game','collection','studio'].includes(e.kind));heading='Guias, conceitos e perguntas';}
 else if(path==='/revista'){items=content.filter(e=>e.kind!=='game');heading='Revista da biblioteca';}
 else if(path==='/buscar'){heading=q?'Resultados para “'+q+'”':'Encontre um assunto';items=q?content.filter(e=>clean(e.title+' '+e.summary+' '+e.category+' '+e.games.join(' ')).includes(clean(q))):content;}
 else if(path==='/sobre'){page='about';heading='Sobre a '+data.site.name;selected=entries.find(e=>e.kind==='home')||null;}
 else if(path==='/privacidade'&&!policy(true)){page='privacy';heading='Privacidade e dados de navegação';description='Informações sobre leitura, busca e estatísticas deste portal.';}
 else if(path.startsWith('/colecao/')){
  const group=groups.find(g=>g.path===path);
  if(group){heading=group.name;items=content.filter(e=>e.categoryId===group.id);}
  else{
   const old=data.categories.find(c=>path==='/colecao/'+c.slug);
   if(old){res.redirect(301,/celular/.test(old.slug)?'/colecao/no-celular':'/guias');return true;}
   status=404;
  }
 }
 else if(path==='/sitemap.xml'){
  const paths=[...new Set(['/','/catalogo','/guias','/revista','/sobre',...(!policy(true)?['/privacidade']:[]),...groups.map(g=>g.path),...entries.map(e=>e.path)])];
  res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+xml('https://'+data.site.domain+p)+'</loc></url>').join('')+'</urlset>');return true;
 }
 else if(path==='/robots.txt'){res.type('text/plain').send(preview?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nDisallow: /buscar\nSitemap: https://'+data.site.domain+'/sitemap.xml\n');return true;}
 else if(direct){
  selected=direct;heading=direct.title;description=direct.summary;
  if(direct.kind==='collection'||direct.kind==='studio'){
   page='collection';items=direct.games.length?content.filter(e=>e.id!==direct.id&&e.games.some(g=>direct.games.includes(g))):content.filter(e=>e.kind!=='collection');
   if(direct.kind==='studio'){
    const name=/pg/.test(path)?'PG Soft':/pragmatic/.test(path)?'Pragmatic Play':/tada/.test(path)?'TaDa Gaming':/spribe/.test(path)?'Spribe':/bgaming/.test(path)?'BGaming':'';
    const keys=games.filter(g=>provider(g.games[0])===name).flatMap(g=>g.games);
    items=content.filter(e=>e.games.some(g=>keys.includes(g)));
   }
   const seed=Number.parseInt(direct.id.slice(-6),16)||direct.words;
   if(items.length&&/20\d\d/.test(path)){const start=seed%items.length;items=[...items.slice(start),...items.slice(0,start)].slice(0,12);}
  }else page=direct.kind==='game'?'game':'article';
 }
 else status=404;
 if(studio){const keys=games.filter(g=>clean(provider(g.games[0]))===clean(studio)).flatMap(g=>g.games);items=items.filter(e=>e.games.some(g=>keys.includes(g)));}
 if(game)items=items.filter(e=>e.games.includes(game));
 if(kind)items=items.filter(e=>e.kind===kind);
 const total=items.length,pages=Math.max(1,Math.ceil(total/pageSize));
 if(!pageNumber||pageNumber>pages)status=404;
 if(pageNumber>1&&!['listing','collection'].includes(page))status=404;
 if(status===404){page='error';heading='Esta página não está na biblioteca';description='Volte ao catálogo ou procure um assunto pela busca.';}
 const pagination=(n:number)=>{const params=new URLSearchParams();for(const [k,v] of Object.entries({q,estudio:studio,jogo:game,tipo:kind,pagina:n>1?String(n):''}))if(v)params.set(k,v);return path+(params.size?'?'+params:'');};
 const related=selected?content.filter(e=>e.id!==selected.id&&(selected.games.length?e.games.some(g=>selected.games.includes(g)):e.group===selected.group)).slice(0,8):[];
 const studios=[...new Set(games.map(g=>provider(g.games[0])).filter(Boolean))];
 const candidates=content.filter(e=>['guide','mobile','concept'].includes(e.kind));
 const byGame=new Map<string,Story[]>();for(const item of candidates){const key=item.games[0]||item.group;const list=byGame.get(key)||[];list.push(item);byGame.set(key,list);}
 const readingPicks:Story[]=[];for(let round=0;round<5;round++)for(const list of byGame.values())if(list[round])readingPicks.push(list[round]);
 if(!readingPicks.length)readingPicks.push(...content.filter(e=>!['game','collection','studio'].includes(e.kind)));
 const title=path==='/'?data.site.name+' · Jogos, guias e conceitos':heading+' · '+data.site.name;
 res.status(status).render('benchmarks/expanded/layout',{site:data.site,design,profile,visual:(liveDirections as Record<string,{mode:string;tone:string;frame:string;font:string}>)[profile.key],entries,stories:content,readingPicks,games,groups,studios,provider,page,selected,items:items.slice((pageNumber-1)*pageSize,pageNumber*pageSize),heading,title,description,related,q,studio,game,kind,total,pages,pageNumber,pagination,path,preview,
  canonical:'https://'+data.site.domain+path+(pageNumber>1?'?pagina='+pageNumber:''),noindex:preview||status===404||path==='/buscar'||!!studio||!!game||!!kind,
  privacyPath:policy(true)?.path||'/privacidade',termsPath:policy(false)?.path||'/termos',
  date:(value:string)=>{const d=new Date(value);return Number.isNaN(+d)?'':d.toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'});},
  json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c'),
  ads:(placement:string)=>(data.ads||[]).filter(a=>a.placement===placement).sort((a,b)=>a.sortOrder-b.sortOrder),year:new Date().getUTCFullYear()
 });
 return true;
}
