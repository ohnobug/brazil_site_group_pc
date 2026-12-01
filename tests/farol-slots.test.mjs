import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const express = require('express');
const { farolSlotsMiddleware } = require('../dist/src/farol-slots.js');
const { ContentService } = require('../dist/src/content.service.js');
const content = {
  site:{id:'farol-test',name:'Farol dos Slots',domain:'faroldoslots.com.br',language:'pt-BR',description:'Comparação de cassinos',analyticsCode:'window.farolHomeAnalytics=true;',umami:{websiteId:'farol-test',scriptUrl:'https://stats.brasilgiro.com/script.js',domain:'faroldoslots.com.br'}},
  categories:[],articles:[{id:'article',title:'Atualização editorial',slug:'atualizacao-editorial',summary:'Uma notícia local.',body:'<p>Conteúdo publicado no painel.</p>',categoryId:'news',publishedAt:'2026-11-30T12:00:00Z',language:'pt-BR'}],
  ads:[{id:'ad',name:'Anúncio do portal',placement:'home_top',kind:'image',imageUrl:'/farol/avatar.svg',linkUrl:'/sobre',code:'',sortOrder:0}],
};
let server,port;
before(async()=>{
  const app=express(); app.set('view engine','ejs');app.set('views',path.resolve('views'));
  app.use(express.static(path.resolve('public')));
  const service=new ContentService();
  app.use(farolSlotsMiddleware({domain:host=>service.domain(host),read:async host=>{
    if(host==='faroldoslots.com.br:404'){const e=new Error('disabled');e.getStatus=()=>404;throw e;}
    if(host==='faroldoslots.com.br:503')throw new Error('upstream');
    return content;
  }}));
  app.use((_req,res)=>res.status(418).send('other-site'));
  server=await new Promise(resolve=>{const handle=app.listen(0,'127.0.0.1',()=>resolve(handle));});port=server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
function request(route='/',host='faroldoslots.com.br'){
 return new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path:route,headers:{Host:host}},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString(),headers:res.headers}));});req.on('error',reject);});
}
test('Farol serves the complete 50-row comparison as HTML with local identity, canonical and analytics',async()=>{
 const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);
 assert.equal([...r.body.matchAll(/class="zms-sctablerow2"/g)].length,50);
 assert.match(r.body,/Cassinos online: ofertas e condições/);assert.match(r.body,/Farol dos Slots/);assert.match(r.body,/50 Rodadas Grátis Sem Depósito/);
 assert.match(r.body,/canonical" href="https:\/\/faroldoslots.com.br\/"/);assert.match(r.body,/application\/ld\+json/);
 assert.match(r.body,/farolHomeAnalytics/);assert.match(r.body,/farol-test/);assert.match(r.body,/Anúncio do portal/);assert.match(r.body,/Atualização editorial/);
 assert.doesNotMatch(r.body,/zamsino\.com|Erik King|Zamedia|plausible|data-urid|__NUXT__|react-dom|jquery/i);
 assert.match(r.body,/aria-controls="farol-introduction" aria-expanded="false"/);
 assert.match(r.body,/id="loadmore"[^>]*aria-expanded="false"[^>]*aria-controls="cassinos"/);
 assert.match(r.body,/<noscript><style>.*display:flex!important/);
 const alias=await request('/br/brazil/');assert.equal(alias.status,200);assert.match(alias.body,/canonical" href="https:\/\/faroldoslots.com.br\/"/);
});
test('all homepage links and rendered assets resolve within this deployment',async()=>{
 const r=await request();const urls=[...new Set([...r.body.matchAll(/(?:href|src|srcset)="(\/[^" ]*)"/g)].map(x=>x[1].replaceAll('&amp;','&').split('#')[0]||'/'))];
 assert.ok(urls.length>130,`only ${urls.length} URLs`);
 for(const url of urls){const result=await request(url);assert.equal(result.status,200,url);}
});
test('JOGAR leads to local offer information and search is safe and useful',async()=>{
 let r=await request('/cassinos/flagman');assert.equal(r.status,200);assert.match(r.body,/Condições da oferta/);assert.match(r.body,/link do parceiro/);assert.doesNotMatch(r.body,/farolHomeAnalytics/);
 r=await request('/buscar?q=Flagman');assert.equal(r.status,200);assert.equal([...r.body.matchAll(/class="zms-sctablerow2"/g)].length,1);assert.match(r.body,/noindex,follow/);
 r=await request('/buscar?q=NoResultUnique9876');assert.match(r.body,/Nenhum cassino encontrado/);
 r=await request('/buscar?q=%22%3E%3Cscript%3Ebad%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>bad/);
 r=await request('/articles/atualizacao-editorial');assert.equal(r.status,200);assert.match(r.body,/Conteúdo publicado no painel/);assert.doesNotMatch(r.body,/farolHomeAnalytics/);
});
test('unknown paths, disabled sites and upstream failure return correct statuses without taking over other domains',async()=>{
 assert.equal((await request('/missing-page')).status,404);
 assert.equal((await request('/cassinos/missing')).status,404);
 assert.equal((await request('/','faroldoslots.com.br:404')).status,404);
 assert.equal((await request('/','faroldoslots.com.br:503')).status,503);
 for(const host of ['brasilgiro.com','jogosradar.com','centraldogiro.com','exploraslots.com','rotadosjogos.com.br','universogiro.com.br','mapadosslots.com.br','faroldoslots.com.br.attacker.test'])assert.equal((await request('/',host)).status,418,host);
});
test('sitemap and robots describe local canonical pages only',async()=>{
 const sitemap=await request('/sitemap.xml');assert.equal(sitemap.status,200);assert.match(sitemap.body,/faroldoslots.com.br\/cassinos\/flagman/);assert.match(sitemap.body,/atualizacao-editorial/);assert.doesNotMatch(sitemap.body,/zamsino|\/br\/brazil|\/buscar/);
 const robots=await request('/robots.txt');assert.doesNotMatch(robots.body,/Disallow: \/buscar/);assert.match(robots.body,/Sitemap: https:\/\/faroldoslots.com.br\/sitemap.xml/);
});
