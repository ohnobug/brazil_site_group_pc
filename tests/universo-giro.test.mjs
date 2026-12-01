import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url);
const express=require('express');
const {universoGiroMiddleware}=require('../dist/src/universo-giro.js');
const {ContentService}=require('../dist/src/content.service.js');
const ref=JSON.parse(fs.readFileSync('src/generated/universo-home.json','utf8'));
const data={site:{id:'universo',name:'Universo Giro',domain:'universogiro.com.br',language:'pt-BR',description:'Basquete',analyticsCode:'window.universoHomeAnalytics=true;',umami:{websiteId:'universo-tracker',scriptUrl:'https://stats.brasilgiro.com/script.js',domain:'universogiro.com.br'}},
 categories:[{id:'brasil',siteId:'universo',name:'Basquete brasileiro',slug:'brasileiro'}],
 articles:[{id:'local',slug:'publicacao-do-universo',title:'Basquete brasileiro no Universo',summary:'Cobertura publicada pelo painel',body:'<p>Texto integral do artigo publicado.</p>',categoryId:'brasil',publishedAt:'2026-11-30T08:00:00Z',language:'pt-BR'}],
 ads:[{id:'home-ad',name:'Anúncio Universo',kind:'image',placement:'home_top',imageUrl:'/universo/favicon.svg',linkUrl:'/sobre',sortOrder:0},{id:'article-ad',name:'Anúncio de artigo Universo',kind:'image',placement:'article_top',imageUrl:'/universo/favicon.svg',linkUrl:'/sobre',sortOrder:0}]};
let server,port;
before(async()=>{
 const app=express();app.set('view engine','ejs');app.set('views',path.resolve('views'));app.use(express.static(path.resolve('public')));
 const service=new ContentService();
 app.use(universoGiroMiddleware({domain:host=>service.domain(host),read:async host=>{
  if(host.endsWith(':404')){const error=new Error('disabled');error.getStatus=()=>404;throw error;}
  if(host.endsWith(':503'))throw new Error('offline');return data;
 }}));app.use((_req,res)=>res.status(418).send('another domain'));
 server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
function request(route='/',host='universogiro.com.br'){
 return new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path:route,headers:{Host:host}},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString(),headers:res.headers}));});req.on('error',reject);});
}
test('Universo homepage is Portuguese SSR with basketball layout, dated results and site-specific content',async()=>{
 const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);
 for(const text of ['Universo Giro','Melhores momentos','Notícias da NBA','NBA Cup','Brasil no basquete','Wembanyama faz história','Basquete brasileiro no Universo','Anúncio Universo','universo-tracker','universoHomeAnalytics','29 NOV 2026'])assert.ok(r.body.includes(text),text);
 assert.match(r.body,/canonical" href="https:\/\/universogiro.com.br\/"/);assert.match(r.body,/aria-controls="ug-nav" aria-expanded="false"/);
 assert.doesNotMatch(r.body,/__NUXT__|react-dom|tgwasm|quicktracking|googletagmanager|NBA中国|NBA官方/);
 assert.equal([...r.body.matchAll(/data-select-slide=/g)].length,5);
});
test('all Universo homepage routes and local media resolve, including directories and individual game pages',async()=>{
 const {body}=await request();const urls=[...new Set([...body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(x=>x[1].replaceAll('&amp;','&')))];
 assert.ok(urls.length>90);
 for(const url of urls)assert.equal((await request(url)).status,200,url);
 for(const entity of [...ref.teams,...ref.players,...ref.games,...ref.videos])assert.equal((await request(entity.path)).status,200,entity.path);
 for(const file of Object.keys(JSON.parse(fs.readFileSync('public/universo/sources.json','utf8')).assets))assert.ok(fs.existsSync('public'+file),file);
 assert.equal((await request('/index')).headers.location,'/');
});
test('search and category pages filter operator and reference content and escape markup',async()=>{
 let r=await request('/buscar?q=basquete%20brasileiro');assert.match(r.body,/1 resultado/);assert.match(r.body,/Basquete brasileiro no Universo/);
 r=await request('/buscar?q=zzznomatch987');assert.match(r.body,/Nenhum resultado encontrado/);
 r=await request('/buscar?q=%22%3E%3Cscript%3Ebad%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>bad/);assert.match(r.body,/noindex,follow/);
 r=await request('/category/brasileiro');assert.match(r.body,/Basquete brasileiro no Universo/);assert.doesNotMatch(r.body,/class="story-card"[^]*Wembanyama faz história/);
 r=await request('/videos');assert.match(r.body,/melhores momentos/);
});
test('published articles preserve body, schema and article ads; summaries and videos link to the specific official source',async()=>{
 let r=await request('/articles/publicacao-do-universo');assert.equal(r.status,200);assert.match(r.body,/Texto integral do artigo publicado/);assert.match(r.body,/NewsArticle/);assert.match(r.body,/Anúncio de artigo Universo/);assert.doesNotMatch(r.body,/universoHomeAnalytics/);
 for(const story of [ref.articles[0],ref.videos[0]]){r=await request(story.path);assert.equal(r.status,200);assert.ok(r.body.includes(story.source));assert.match(r.body,/portal independente/);assert.doesNotMatch(r.body,/universoHomeAnalytics/);}
});
test('Universo fails closed for disabled sites and upstream errors, returns local SEO and leaves other hosts alone',async()=>{
 for(const route of ['/missing','/articles/missing','/equipes/missing','/partidas/missing'])assert.equal((await request(route)).status,404);
 assert.equal((await request('/','universogiro.com.br:404')).status,404);assert.equal((await request('/','universogiro.com.br:503')).status,503);
 for(const host of ['brasilgiro.com','centraldogiro.com','jogosradar.com','faroldoslots.com.br','rotadosjogos.com.br','mapadosslots.com.br','exploraslots.com','universogiro.com.br.attacker.test'])assert.equal((await request('/',host)).status,418);
 let r=await request('/sitemap.xml');assert.match(r.body,/articles\/publicacao-do-universo/);assert.match(r.body,/partidas\//);assert.doesNotMatch(r.body,/www.nba.com|\/buscar/);
 r=await request('/robots.txt');assert.match(r.body,/universogiro.com.br\/sitemap.xml/);assert.doesNotMatch(r.body,/Disallow: \/buscar/);
});
