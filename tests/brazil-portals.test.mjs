import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url),express=require('express');
const {brazilPortalsMiddleware,slotEntries,designEntries}=require('../dist/src/brazil-portals.js');
const domains=['jogopixelbr.com.br','telaflixbrasil.com.br'];let server,port,offline=false;
before(async()=>{const app=express();app.set('views',path.resolve('views'));app.set('view engine','ejs');app.use(express.static(path.resolve('public')));app.use(brazilPortalsMiddleware({domain:h=>h.split(':')[0],read:async host=>{if(offline)throw new Error('unavailable');return {site:{id:host,domain:host,name:host,language:'pt-BR',umami:{websiteId:'id-'+host,domain:host,scriptUrl:'https://stats.example.test/script.js'}},articles:[{id:'article',title:'Leitura publicada',slug:'leitura',summary:'Texto editorial publicado no painel.',body:'<p>Artigo de '+host+'</p>'}],categories:[],ads:[]};}}));app.use((_q,r)=>r.status(418).send('other host'));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;});
after(()=>new Promise(resolve=>server.close(resolve)));
const get=(host,url='/')=>new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port,path:url,headers:{Host:host}},r=>{let body='';r.on('data',b=>body+=b);r.on('end',()=>resolve({status:r.statusCode,body,headers:r.headers}));}).on('error',reject));
test('New portals render Portuguese SSR, independent identity, tracking and real local media',async()=>{
 for(const [i,host] of domains.entries()){const r=await get(host);assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);assert.ok(r.body.includes('https://'+host+'/'));assert.ok(r.body.includes('id-'+host));assert.ok(!r.body.includes('id-'+domains[1-i]));assert.match(r.body,/<h1>/);assert.equal((r.body.match(/data-entry=/g)||[]).length,8);for(const g of i?designEntries:slotEntries){assert.ok(fs.statSync('public/'+host+'/images/'+g.id+'.webp').size>500);assert.ok(g.summary.length>70);}}
});
test('Home internal links and assets, entry pages, source links, articles and sitemap are complete',async()=>{
 for(const host of domains){const home=await get(host);const links=[...new Set([...home.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];for(const link of links)assert.equal((await get(host,link)).status,200,host+link);const site=await get(host,'/sitemap.xml');assert.equal(site.status,200);const urls=[...site.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);for(const p of urls){const r=await get(host,p);assert.equal(r.status,200,p);assert.ok(r.body.includes('href="https://'+host+p+'"'));}assert.match((await get(host,'/noticia/leitura')).body,new RegExp('Artigo de '+host));}
});
test('SSR search, combined filters, sorting, accents, empty results and escaping work',async()=>{
 const host=domains[0];const filtered=await get(host,'/buscar?tema=carnaval&provedor=Spinomenal');assert.equal((filtered.body.match(/data-entry=/g)||[]).length,1);assert.match(filtered.body,/Reels of Rio/);assert.match(filtered.body,/noindex,follow/);const sorted=await get(host,'/buscar?ordem=az');assert.ok(sorted.body.indexOf('data-entry="brazil-carnival"')<sorted.body.indexOf('data-entry="reels-of-rio"'));assert.match((await get(host,'/buscar?q=noneZZZZ')).body,/Nenhum jogo por aqui/);const unsafe=await get(domains[1],'/buscar?q=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E');assert.doesNotMatch(unsafe.body,/<script>alert/);assert.match(unsafe.body,/Nenhum projeto encontrado/);assert.match((await get(domains[1],'/buscar?q=dire%C3%A7%C3%A3o')).body,/PirateChest/);
});
test('Unknown paths, cross-site entries, shared endpoints and unavailable upstream are isolated',async()=>{
 for(const host of domains){assert.equal((await get(host,'/none')).status,404);assert.equal((await get(host,'/categoria/not-real')).status,404);assert.equal((await get(host,'/healthz')).status,418);assert.equal((await get(host,'/api/content')).status,418);assert.equal((await get(host,'/sobre/')).status,301);assert.match((await get(host,'/salvos')).body,/noindex,follow/);assert.doesNotMatch((await get(host,'/sitemap.xml')).body,/salvos|buscar/);}
 assert.equal((await get(domains[0],'/projeto/bozo-br')).status,404);assert.equal((await get(domains[1],'/jogo/reels-of-rio')).status,404);assert.equal((await get('brasilgiro.com')).status,418);offline=true;try{assert.equal((await get(domains[0])).status,503);assert.equal((await get(domains[1])).status,503);}finally{offline=false;}
});
