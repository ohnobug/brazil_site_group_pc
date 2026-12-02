import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url);
const express=require('express');
const {cineTelaVivaMiddleware}=require('../dist/src/cinetelaviva.js');
const {ContentService}=require('../dist/src/content.service.js');
const ref=JSON.parse(fs.readFileSync('src/generated/cinetelaviva.json','utf8'));
const data={site:{id:'viva',name:'Cine Tela Viva',domain:'cinetelaviva.com.br',language:'pt-BR',description:'Brasil',analyticsCode:'window.vivaAnalytics=true;',umami:{websiteId:'viva-tracker',scriptUrl:'https://stats.brasilgiro.com/script.js',domain:'cinetelaviva.com.br'}},categories:[{id:'cultura',slug:'cultura',name:'Cultura'}],articles:[{id:'viva-article',slug:'cultura-brasileira',title:'Cultura brasileira no portal',summary:'Publicação da administração.',body:'<p>Reportagem integral do portal.</p>',categoryId:'cultura',publishedAt:'2026-12-02T08:00:00Z'}],ads:[{id:'ad',placement:'home_top',name:'Anúncio Viva',kind:'image',imageUrl:'/cinetelaviva/favicon.svg',linkUrl:'/sobre',sortOrder:0}]};
let server,port;
before(async()=>{
 const app=express();app.set('view engine','ejs');app.set('views',path.resolve('views'));app.use(express.static(path.resolve('public')));
 const service=new ContentService();app.use(cineTelaVivaMiddleware({domain:h=>service.domain(h),read:async h=>{if(h.endsWith(':404')){const e=new Error('disabled');e.getStatus=()=>404;throw e;}if(h.endsWith(':503'))throw new Error('offline');return data;}}));
 app.use((_req,res)=>res.status(418).send('other domain'));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
const request=(route='/',host='cinetelaviva.com.br')=>new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path:route,headers:{Host:host}},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString(),headers:res.headers}));});req.on('error',reject);});
test('Viva serves Portuguese SSR, operator articles, source credits, ads and its own tracker',async()=>{
 const r=await request();assert.equal(r.status,200);for(const text of ['lang="pt-BR"','Brasil — Cine Tela Viva','Cultura brasileira no portal','Neymar','Fonte: BBC','Edição Brasil','Anúncio Viva','viva-tracker','vivaAnalytics','https://cinetelaviva.com.br/'])assert.ok(r.body.includes(text),text);
 assert.doesNotMatch(r.body,/__NUXT__|react-dom|BBC Reith|BBC News<\/title>/);
 const urls=[...new Set([...r.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(x=>x[1].replaceAll('&amp;','&')))];for(const url of urls)assert.equal((await request(url)).status,200,url);
 for(const row of ref.articles){assert.equal((await request(row.path)).status,200,row.path);assert.ok(fs.existsSync('public'+row.image));}
});
test('Viva search is accent-insensitive, escaped and noindex; category, videos and pagination are real filters',async()=>{
 let r=await request('/buscar?q=oposicao');assert.match(r.body,/1 resultado/);assert.match(r.body,/Flávio Bolsonaro anuncia oposição/);assert.match(r.body,/noindex,follow/);
 r=await request('/buscar?q=%22%3E%3Cscript%3Ebad%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>bad/);assert.match(r.body,/Nenhum resultado encontrado/);
 r=await request('/editoria/esporte');assert.match(r.body,/Neymar/);assert.doesNotMatch(r.body,/Macron/);
 r=await request('/editoria/cultura');assert.match(r.body,/Cultura brasileira no portal/);assert.doesNotMatch(r.body,/Neymar/);
 r=await request('/videos');assert.match(r.body,/O trajeto de Flávio/);assert.doesNotMatch(r.body,/Neymar/);
 r=await request('/?pagina=2');assert.equal(r.status,200);assert.doesNotMatch(r.body,/Neymar/);assert.match(r.body,/canonical" href="https:\/\/cinetelaviva.com.br\/\?pagina=2/);
 assert.equal((await request('/?pagina=999')).status,404);assert.equal((await request('/?pagina=0')).status,404);
});
test('Viva full articles have body and schema, reference readings identify their source without invented reporting',async()=>{
 let r=await request('/articles/cultura-brasileira');assert.match(r.body,/Reportagem integral/);assert.match(r.body,/NewsArticle/);assert.doesNotMatch(r.body,/vivaAnalytics/);
 r=await request(ref.articles[0].path);assert.ok(r.body.includes(ref.articles[0].source));assert.match(r.body,/breve seleção editorial/);assert.match(r.body,/noindex,follow/);assert.doesNotMatch(r.body,/"@type":"NewsArticle"/);
 r=await request('/sitemap.xml');assert.match(r.body,/articles\/cultura-brasileira/);assert.doesNotMatch(r.body,/\/leitura\/|\/buscar/);r=await request('/robots.txt');assert.match(r.body,/cinetelaviva.com.br\/sitemap.xml/);
});
test('Viva isolates its domain, fails closed and returns 404 for unknown paths',async()=>{
 for(const host of ['cinejogora.com','brasilgiro.com','centraldogiro.com','cinetelaviva.com.br.attacker.test'])assert.equal((await request('/',host)).status,418);
 assert.equal((await request('/','cinetelaviva.com.br:404')).status,404);assert.equal((await request('/','cinetelaviva.com.br:503')).status,503);
 for(const route of ['/missing','/leitura/missing','/editoria/missing'])assert.equal((await request(route)).status,404);
});
test('Viva supports a large published library with bounded pagination and original source dates',async()=>{
 const original=[...data.articles];
 try{
  data.articles.push(...Array.from({length:100},(_,i)=>({id:'library-'+i,slug:'noticia-'+i,title:'Notícia do Brasil '+i,summary:'Texto da biblioteca de notícias.',body:'<p>Reportagem em português.</p>',categoryId:'cultura',publishedAt:'2026-12-02T12:00:00Z',sourcePublishedAt:'2026-11-20T12:00:00-03:00',sourceUrl:'https://agenciabrasil.ebc.com.br/cultura/noticia/2026-11/noticia-'+i})));
  const r=await request('/?pagina=7');assert.equal(r.status,200);const pagination=r.body.match(/<nav class="pagination"[^]*?<\/nav>/)?.[0];assert.ok(pagination);assert.ok([...pagination.matchAll(/<a /g)].length<=7);assert.match(pagination,/Página 7/);assert.match(pagination,/pagination-edge/);assert.match(r.body,/Agência Brasil/);assert.match(r.body,/20 de nov/);
  assert.equal((await request('/?pagina=14')).status,200);assert.equal((await request('/?pagina=15')).status,404);
 }finally{data.articles.splice(0,data.articles.length,...original);}
});
