import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),express=require('express');
const {benchmarkSitesMiddleware,benchmarkSites}=require('../dist/src/benchmark-sites.js');
const metadata=require('../src/generated/benchmark-expansion.json');
const seed=require('../reports/benchmark-expansion-2026-12-07/seed.json');
let server,port,unpublished='';
before(async()=>{const app=express();app.set('views',path.resolve('views'));app.set('view engine','ejs');app.enable('view cache');app.use(express.static('public'));app.use(benchmarkSitesMiddleware({read:async host=>{const design=benchmarkSites.find(s=>s.temporaryDomain===host);if(!design)return {site:{id:'outside',domain:host},articles:[],categories:[]};return {site:{...seed.sites.find(s=>s.id===design.id),domain:host},categories:seed.categories.filter(c=>c.siteId===design.id),articles:seed.articles.filter(a=>a.siteId===design.id&&a.id!==unpublished).map(a=>({...a,publishedAt:a.updatedAt})),ads:[]};}}));app.use((_q,r)=>r.status(418).send('outside'));app.use((e,_q,r,_n)=>r.status(500).send(e.stack));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;});
after(()=>new Promise(resolve=>server.close(resolve)));
const get=(host,url='/')=>new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port,path:url,headers:{Host:host}},r=>{let body='';r.on('data',c=>body+=c);r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,body}));}).on('error',reject));
test('every captured source route renders its own published content and local image',async()=>{
 let checked=0;for(const site of benchmarkSites){for(const entry of metadata[site.id].entries){const r=await get(site.temporaryDomain,entry.path);assert.equal(r.status,200,site.domain+entry.path+' '+r.body.slice(0,300));assert.ok(r.body.includes('theme-'+site.key));assert.ok(r.body.includes('lang="pt-BR"'));assert.ok(r.body.includes('https://'+site.temporaryDomain+entry.path));assert.ok(!r.body.includes(site.reference));assert.doesNotMatch(r.body,/<img[^>]+src="\/benchmarks\/art\//);assert.ok(r.body.includes(entry.image),entry.path);checked++;}}assert.equal(checked,1720);
});
test('catalog and guide pagination, search and source families stay usable at source scale',async()=>{
 const s=benchmarkSites[0],host=s.temporaryDomain,r=await get(host,'/guias');assert.equal(r.status,200);assert.match(r.body,/rel="next"/);assert.equal((await get(host,'/guias?pagina=2')).status,200);assert.equal((await get(host,'/guias?pagina=9999')).status,404);assert.equal((await get(host,'/guias?pagina=abc')).status,404);assert.match((await get(host,'/buscar?q=zzzzNONEXISTENT')).body,/Uma nova busca/);assert.doesNotMatch((await get(host,'/buscar?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E')).body,/<script>alert/);assert.match((await get(host,'/catalogo?estudio=PG%20Soft')).body,/Wild Bandito/);assert.match((await get(host,'/provedor-pg.html')).body,/Wild Bandito/);assert.equal((await get(host,'/guia/none')).status,404);
});
test('legacy links redirect to the corresponding new page, while absent publications stay absent',async()=>{
 const site=benchmarkSites[9],entry=metadata[site.id].entries.find(e=>e.aliases.length&&e.kind!=='home');const legacy=await get(site.temporaryDomain,entry.aliases[0]);assert.equal(legacy.status,301);assert.equal(legacy.headers.location,entry.path);unpublished=entry.id;try{assert.equal((await get(site.temporaryDomain,entry.path)).status,404);const sitemap=await get(site.temporaryDomain,'/sitemap.xml');assert.ok(!sitemap.body.includes(entry.path));}finally{unpublished='';}assert.equal((await get('unrelated.com.br')).status,418);
});
test('expanded site maps expose the complete owned route set, without source hosts or search pages',async()=>{
 for(const s of benchmarkSites){const map=await get(s.temporaryDomain,'/sitemap.xml');assert.equal(map.status,200);const urls=[...map.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);assert.equal(urls.length,new Set(urls).size);assert.ok(urls.every(u=>new URL(u).hostname===s.temporaryDomain));assert.ok(!urls.some(u=>u.includes('/buscar')));assert.ok(urls.length>=metadata[s.id].entries.length);}
});
test('home navigation, source images and policy links resolve across every portal',async()=>{
 for(const site of benchmarkSites){const home=await get(site.temporaryDomain);const links=[...new Set([...home.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];for(const link of links){const r=await get(site.temporaryDomain,link);assert.ok([200,301,302].includes(r.status),site.domain+link+' '+r.status);}}
});
