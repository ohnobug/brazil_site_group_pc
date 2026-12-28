import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url);
const express=require('express');
const {mapaSlotsMiddleware}=require('../dist/src/mapa-slots.js');
const {ContentService}=require('../dist/src/content.service.js');
const ref=JSON.parse(fs.readFileSync('src/generated/mapa-home.json','utf8'));
const data={site:{id:'mapa',name:'Mapa dos Slots',domain:'mapadosslots.com.br',language:'pt-BR',description:'Games',analyticsCode:'window.mapaHomeAnalytics=true;',umami:{websiteId:'mapa-tracker',scriptUrl:'https://stats.brasilgiro.com/script.js',domain:'mapadosslots.com.br'}},
 categories:[{id:'local',siteId:'mapa',name:'Jogos locais',slug:'local'}],
 articles:[{id:'local',slug:'local-news',title:'Notícia exclusiva do Mapa',summary:'Resumo publicado pela administração',body:'<p>Texto integral publicado pela administração.</p>',categoryId:'local',publishedAt:'2026-11-30T08:00:00Z',language:'pt-BR'}],
 ads:[{id:'home',name:'Anúncio inicial',kind:'image',placement:'home_top',imageUrl:'/mapa/favicon.svg',linkUrl:'/sobre',sortOrder:0},{id:'article',name:'Anúncio do artigo',kind:'image',placement:'article_top',imageUrl:'/mapa/favicon.svg',linkUrl:'/sobre',sortOrder:0}]};
let server,port;
const pipelinePages=new Map();
before(async()=>{
 const app=express();app.set('view engine','ejs');app.set('views',path.resolve('views'));app.use(express.static(path.resolve('public')));
 const service=new ContentService();app.use(mapaSlotsMiddleware({domain:h=>service.domain(h),mapaPage:async(_host,key)=>pipelinePages.get(key)||null,read:async h=>{if(h.endsWith(':404')){const e=new Error('disabled');e.getStatus=()=>404;throw e;}if(h.endsWith(':503'))throw new Error('offline');return data;}}));
 app.use((_req,res)=>res.status(418).send('other domain'));
 server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
function request(route='/',host='mapadosslots.com.br',method='GET'){
 return new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path:route,method,headers:{Host:host}},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString(),headers:res.headers}));});req.on('error',reject);req.end();});
}
test('Mapa serves all eight reference sections in full SSR with own identity and backend integration',async()=>{
 const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);
 for(const value of ['Mapa dos Slots','Últimas notícias','Jogos em destaque','Vídeos','Notícia exclusiva do Mapa','Anúncio inicial','mapa-tracker','mapaHomeAnalytics'])assert.ok(r.body.includes(value),value);
 assert.doesNotMatch(r.body,/[\u4e00-\u9fff]/);
 assert.equal([...r.body.matchAll(/class="mapa-editorial-slot /g)].length,8);
 for(let i=1;i<=8;i++)assert.ok(r.body.includes('section section'+i));
 assert.match(r.body,/canonical" href="https:\/\/mapadosslots.com.br\/"/);
 assert.doesNotMatch(r.body,/__NUXT__|ali-sso|realtime_hits|hm.baidu|onclick=|onfocus=/);
 assert.equal([...r.body.matchAll(/class="s1-toggle"/g)].length,1);
 assert.doesNotMatch(r.body,/<(?:script|img|link)[^>]*(?:src|href)="(?:https?:)?\/\/[^" ]*ali213/);
});
test('every Mapa homepage link and local asset resolves; reference stylesheet assets are local',async()=>{
 const r=await request();const urls=[...new Set([...r.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(x=>x[1].replaceAll('&amp;','&')))];
 assert.ok(urls.length>1100);
 for(let i=0;i<urls.length;i+=12)await Promise.all(urls.slice(i,i+12).map(async url=>assert.equal((await request(url,'mapadosslots.com.br','HEAD')).status,200,url)));
 for(const local of Object.values(JSON.parse(fs.readFileSync('public/mapa/sources.json','utf8')).assets))assert.ok(fs.existsSync('public'+local),local);
 const css=fs.readFileSync('public/mapa/reference.css','utf8');assert.doesNotMatch(css,/url\((?:https?:)?\/\//);
 for(const [,url] of css.matchAll(/url\(([^)]+)\)/g))assert.ok(fs.existsSync('public'+url),url);
});
test('Mapa search and categories filter independently and escape search input',async()=>{
 let r=await request('/buscar?q='+encodeURIComponent('Notícia exclusiva'));assert.match(r.body,/1 resultados/);assert.match(r.body,/Notícia exclusiva do Mapa/);
 r=await request('/buscar?q=zzznomatch4382');assert.match(r.body,/Nenhum resultado encontrado/);
 r=await request('/buscar?q=%22%3E%3Cscript%3Ebad%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>bad/);assert.match(r.body,/noindex,follow/);
 r=await request('/category/local');assert.match(r.body,/Notícia exclusiva do Mapa/);assert.match(r.body,/1 resultados/);
});
test('Mapa published articles render full bodies; unfinished routes show local preparation without external body CTAs',async()=>{
 let r=await request('/articles/local-news');assert.equal(r.status,200);assert.match(r.body,/Texto integral publicado pela administração/);assert.match(r.body,/NewsArticle/);assert.match(r.body,/Anúncio do artigo/);assert.match(r.body,/mapaHomeAnalytics/);
 const story=ref.articles.find(a=>a.image);r=await request(story.path);assert.equal(r.status,200);assert.match(r.body,/Conteúdo em preparação/);assert.doesNotMatch(r.body,/Abrir publicação original|Leia a publicação original|consulte a fonte original/);assert.match(r.body,/noindex,follow/);assert.match(r.body,/mapaHomeAnalytics/);
});
test('Mapa is host isolated and fails closed; SEO only includes local valid routes',async()=>{
 for(const route of ['/missing','/articles/missing','/conteudo/missing','/category/missing'])assert.equal((await request(route)).status,404);
 assert.equal((await request('/','mapadosslots.com.br:404')).status,404);assert.equal((await request('/','mapadosslots.com.br:503')).status,503);
 for(const host of ['brasilgiro.com','centraldogiro.com','jogosradar.com','faroldoslots.com.br','rotadosjogos.com.br','exploraslots.com','universogiro.com.br','mapadosslots.com.br.attacker.test'])assert.equal((await request('/',host)).status,418);
 let r=await request('/sitemap.xml');assert.match(r.body,/articles\/local-news/);assert.doesNotMatch(r.body,/ali213.net|\/buscar/);
 r=await request('/robots.txt');assert.match(r.body,/mapadosslots.com.br\/sitemap.xml/);assert.doesNotMatch(r.body,/Disallow: \/buscar/);
});

test('full translated sources enrich existing detail URLs with one canonical route',async()=>{
 const story=ref.articles.find(a=>a.path==='/conteudo/fb667641f6f815d5');assert.ok(story);
 const imported={id:'col-'+ 'a'.repeat(40),slug:'col-'+ 'a'.repeat(40),title:'Monster Hunter Wilds: pré-carregamento no Switch 2',summary:'A edição de Hong Kong custa HKD 223.',body:'<p>Primeiro parágrafo completo.</p><img src="/mapa/media/live/sample.png" alt="Imagem original"><p>Último parágrafo completo.</p><p>Fonte original: Ali213</p>',sourceUrl:story.source,publishedAt:'2026-12-01T00:00:00Z',language:'pt-BR'};
 data.articles.push(imported);
 try {
  let r=await request(story.path);assert.equal(r.status,200);assert.match(r.body,/Primeiro parágrafo completo/);assert.match(r.body,/Último parágrafo completo/);assert.match(r.body,/Fonte consultada/);assert.match(r.body,/Português do Brasil/);assert.match(r.body,/NewsArticle/);assert.doesNotMatch(r.body,/noindex|Leia a publicação original|Ali213/);
  assert.ok(r.body.includes('rel="canonical" href="https://mapadosslots.com.br'+story.path+'"'));
  assert.doesNotMatch(r.body,/<p class="mapa-deck">/);assert.match(r.body,/mapa\/article.css/);assert.match(r.body,/isBasedOn/);
  r=await request('/articles/'+imported.slug);assert.equal(r.status,301);assert.equal(r.headers.location,story.path);
  r=await request('/sitemap.xml');assert.ok(r.body.includes(story.path));assert.ok(!r.body.includes('/articles/'+imported.slug));
  r=await request('/buscar?q='+encodeURIComponent(imported.title));assert.match(r.body,/1 resultados/);
 } finally {data.articles.pop();}
});

test('article image proxy validates identifiers and cannot escape its Mapa host',async()=>{
 assert.equal((await request('/mapa/media/live/invalid/no.png')).status,404);
 assert.equal((await request('/mapa/media/live/invalid/no.png','faroldoslots.com.br')).status,418);
});

test('pipeline delivers source topics and newly discovered pages as local Portuguese SSR',async()=>{
 const original=ref.articles.find(a=>a.path==='/conteudo/6a5849af16fbadeb');
 for(const key of ['6a5849af16fbadeb','aaaaaaaaaaaaaaaa']){
  pipelinePages.set(key,{path:'/conteudo/'+key,title:'Phantom Blade Zero',category:'jogos',source:original.source,state:'published',checkedAt:1796157887,article:{id:'full-topic',slug:'full-topic',title:'Phantom Blade Zero: guia completo',summary:'Informações completas',body:'<p>Primeiro parágrafo do original traduzido.</p><p>Último parágrafo com as informações completas.</p>',publishedAt:'2026-12-01T00:00:00Z',language:'pt-BR'}});
  try{const r=await request('/conteudo/'+key);assert.equal(r.status,200);assert.match(r.body,/Primeiro parágrafo do original traduzido/);assert.match(r.body,/Último parágrafo/);assert.doesNotMatch(r.body,/noindex|Conteúdo em preparação|Abrir publicação original/);assert.ok(r.body.includes('canonical" href="https://mapadosslots.com.br/conteudo/'+key+'"'));}
  finally{pipelinePages.delete(key);}
 }
});

test('complete source bodies replace duplicate headline snapshots while preserving old article addresses',async()=>{
 const story=ref.articles.find(a=>a.path==='/conteudo/178b3481b0c8fd72');
 const placeholder={id:'thin',slug:'thin',title:'Old title-only snapshot',summary:'',body:'<p>Legacy placeholder.</p>',sourceUrl:story.source,publishedAt:'2026-12-02T00:00:00Z',language:'pt-BR'};
 const full={...placeholder,id:'full',slug:'full',title:'Palworld complete source',summary:'Texto completo com contexto, detalhes e informações úteis para leitores brasileiros.',body:'<p>'+('Complete original text with context and verified details. '.repeat(12))+'</p><p>Texto e imagens da equipe editorial da fonte consultada.</p>',publishedAt:'2026-12-01T00:00:00Z'};
 data.articles.push(placeholder,full);
 try{
  let r=await request(story.path);assert.match(r.body,/Complete original text/);assert.doesNotMatch(r.body,/Legacy placeholder/);
  for(const slug of ['thin','full']){r=await request('/articles/'+slug);assert.equal(r.status,301);assert.equal(r.headers.location,story.path);}
  r=await request('/buscar?q=Palworld%20complete%20source');assert.match(r.body,/1 resultados/);
  placeholder.sourceUrl=full.sourceUrl='https://www.ali213.net/news/html/2026-12/9999999.html';
  placeholder.publishedAt='2026-11-30T00:00:00Z';
  r=await request('/articles/thin');assert.equal(r.status,200);assert.match(r.body,/Complete original text/);
  r=await request('/articles/full');assert.equal(r.status,301);assert.equal(r.headers.location,'/articles/thin');
 }finally{data.articles.splice(-2);}
});
