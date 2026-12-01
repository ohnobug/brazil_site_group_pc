import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const express=require('express');
const {rotaJogosMiddleware}=require('../dist/src/rota-jogos.js');
const {ContentService}=require('../dist/src/content.service.js');
const content={
 site:{id:'rota-test',name:'Rota dos Jogos',domain:'rotadosjogos.com.br',language:'pt-BR',description:'Economia e mercados',analyticsCode:'window.rotaHomeAnalytics=true;',umami:{websiteId:'rota-tracker',scriptUrl:'https://stats.brasilgiro.com/script.js',domain:'rotadosjogos.com.br'}},
 categories:[{id:'local',siteId:'rota-test',slug:'noticias',name:'Notícias do portal'}],
 articles:[{id:'local-article',title:'Atualização exclusiva Rota',slug:'atualizacao-rota',categoryId:'local',summary:'Resumo do painel',body:'<p>Conteúdo publicado na administração do Rota.</p>',publishedAt:'2026-11-30T12:00:00Z',language:'pt-BR'}],
 ads:[{id:'ad',name:'Anúncio do Rota',placement:'home_top',kind:'image',imageUrl:'/rota/favicon.svg',linkUrl:'/sobre',code:'',sortOrder:0}],
};
let server,port;
before(async()=>{
 const app=express();app.set('view engine','ejs');app.set('views',path.resolve('views'));app.use(express.static(path.resolve('public')));
 const service=new ContentService();app.use(rotaJogosMiddleware({domain:host=>service.domain(host),read:async host=>{
  if(host.endsWith(':404')){const e=new Error('disabled');e.getStatus=()=>404;throw e;}
  if(host.endsWith(':503'))throw new Error('offline');return content;
 }}));app.use((_req,res)=>res.status(418).send('another domain'));
 server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
function request(route='/',host='rotadosjogos.com.br'){
 return new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path:route,headers:{Host:host}},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString(),headers:res.headers}));});req.on('error',reject);});
}
test('Rota homepage includes complete reference structure, isolated branding, published content, ads and analytics',async()=>{
 const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);
 for(const marker of ['Rota dos Jogos','Em alta','Colunistas','Stories','Minhas Finanças','Bolsa, juros e dólar sob efeito Trabuco','Atualização exclusiva Rota','Anúncio do Rota','rotaHomeAnalytics','rota-tracker'])assert.ok(r.body.includes(marker),marker);
 assert.match(r.body,/canonical" href="https:\/\/rotadosjogos.com.br\/"/);assert.match(r.body,/aria-controls="rota-menu" aria-expanded="false"/);
 assert.doesNotMatch(r.body,/https?:\/\/(?:www\.)?infomoney|googletagmanager|firebase|react-dom|__NUXT__|Infostocks|03\.082\.929/);
 assert.equal([...r.body.matchAll(/data-ds-component="web-stories-card"/g)].length,10);
});
test('every Rota homepage internal navigation and resource resolves; font files are present',async()=>{
 const {body}=await request();const urls=[...new Set([...body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(x=>x[1].replaceAll('&amp;','&')))];assert.ok(urls.length>200);
 for(const url of urls)assert.equal((await request(url)).status,200,url);
 const css=fs.readFileSync('public/rota/reference.css','utf8');assert.doesNotMatch(css,/url\(https?:/);
 for(const [,url] of css.matchAll(/url\((\/rota\/[^)]+)\)/g))assert.ok(fs.existsSync('public'+url),url);
});
test('unfilled reference ad slots never leave permanent loading cards or blank banners',async()=>{
 const {body}=await request();
 assert.ok(!/data-ds-component="[^"]*skeleton|data-ads-type=|data-ds-component="ad"/.test(body),'no imported empty ad slots or loading skeletons');
 const cards=[...body.matchAll(/<article[^>]*data-rota-component="editorial-fill"[^>]*>([\s\S]*?)<\/article>/g)];
 assert.equal(cards.length,2);
 for(const [,card] of cards){
  const image=card.match(/src="(\/rota\/assets\/[^" ]+)"/);assert.ok(image,'replacement card has a real local image');
  assert.equal((await request(image[1])).status,200);
  const link=card.match(/href="(\/[^" ]+)"/);assert.ok(link);assert.equal((await request(link[1])).status,200);
  assert.match(card,/<h[23][^>]*>[^<]+/);
 }
 assert.match(body,/Anúncio do Rota/,'configured portal ads continue to render');
});
test('Rota search and categories filter reference and newly published articles without executing input',async()=>{
 let r=await request('/buscar?q=exclusiva');assert.match(r.body,/1 resultado/);assert.match(r.body,/Atualização exclusiva Rota/);
 r=await request('/buscar?q=dolar');assert.match(r.body,/dólar/);
 r=await request('/buscar?q=zzznomatch9876');assert.match(r.body,/Nenhum resultado encontrado/);
 r=await request('/buscar?q=%22%3E%3Cscript%3Ebad%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>bad/);assert.match(r.body,/noindex,follow/);
 r=await request('/category/noticias');assert.match(r.body,/Atualização exclusiva Rota/);assert.doesNotMatch(r.body,/class="rota-kicker">mercados/);
 r=await request('/mercados');assert.match(r.body,/Mercados/);assert.doesNotMatch(r.body,/class="rota-kicker">politica/);
});
test('reference calls identify their source; published articles retain full body and Article schema',async()=>{
 const reference=JSON.parse(fs.readFileSync('src/generated/rota-home.json','utf8'));
 let r=await request(reference.articles[0].path);assert.equal(r.status,200);assert.match(r.body,/Ler reportagem no InfoMoney/);assert.match(r.body,/portal independente/);assert.doesNotMatch(r.body,/rotaHomeAnalytics/);
 r=await request('/articles/atualizacao-rota');assert.equal(r.status,200);assert.match(r.body,/Conteúdo publicado na administração do Rota/);assert.match(r.body,/NewsArticle/);assert.doesNotMatch(r.body,/rotaHomeAnalytics/);
});
test('Rota respects disabled sites, errors, domain isolation and local SEO endpoints',async()=>{
 for(const route of ['/not-a-page','/articles/not-found'])assert.equal((await request(route)).status,404);
 assert.equal((await request('/','rotadosjogos.com.br:404')).status,404);assert.equal((await request('/','rotadosjogos.com.br:503')).status,503);
 for(const host of ['brasilgiro.com','faroldoslots.com.br','centraldogiro.com','jogosradar.com','exploraslots.com','universogiro.com.br','mapadosslots.com.br','rotadosjogos.com.br.attacker.test'])assert.equal((await request('/',host)).status,418,host);
 const sitemap=await request('/sitemap.xml');assert.equal(sitemap.status,200);assert.match(sitemap.body,/articles\/atualizacao-rota/);assert.doesNotMatch(sitemap.body,/infomoney\.com|\/buscar/);
 const robots=await request('/robots.txt');assert.doesNotMatch(robots.body,/Disallow: \/buscar/);assert.match(robots.body,/rotadosjogos.com.br\/sitemap.xml/);
});
