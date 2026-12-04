import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url),express=require('express');
const {benchmarkSitesMiddleware,benchmarkSites}=require('../dist/src/benchmark-sites.js');
const packets=['benchmark-batch1-2026-12-04','benchmark-batch2-2026-12-04'].map(name=>JSON.parse(fs.readFileSync('reports/'+name+'/seed.json','utf8')));
const seed={sites:packets.flatMap(x=>x.sites),categories:packets.flatMap(x=>x.categories),articles:packets.flatMap(x=>x.articles)};
let server,port,offline=false;
const dataFor=host=>{const domain=host==='registered-example.com.br'?benchmarkSites[0].temporaryDomain:host;const design=benchmarkSites.find(s=>s.temporaryDomain===domain);const site=seed.sites.find(s=>s.id===design?.id);return site?{site:{...site,domain:host},articles:seed.articles.filter(a=>a.siteId===site.id).map(a=>({...a,publishedAt:a.updatedAt})),categories:seed.categories.filter(c=>c.siteId===site.id),ads:[]}: {site:{id:'old-site',domain:host,name:'Existing portal'},articles:[],categories:[],ads:[]};};
before(async()=>{const app=express();app.set('views',path.resolve('views'));app.set('view engine','ejs');app.use(express.static('public'));app.use(benchmarkSitesMiddleware({read:async host=>{if(offline)throw Object.assign(new Error('upstream unavailable'),{status:503});return dataFor(host);}}));app.use((_q,r)=>r.status(418).send('existing route'));app.use((error,_q,r,_next)=>r.status(error.status||503).send('upstream unavailable'));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;});
after(()=>new Promise(resolve=>server.close(resolve)));
const get=(host,url='/')=>new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port,path:url,headers:{Host:host}},r=>{let body='';r.on('data',b=>body+=b);r.on('end',()=>resolve({status:r.statusCode,body,headers:r.headers}));}).on('error',reject));
test('ten independent SSR designs use managed identity and do not expose competitor references',async()=>{
 for(const site of benchmarkSites){const r=await get(site.temporaryDomain);assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);assert.match(r.body,new RegExp('theme-'+site.key));assert.match(r.body,new RegExp('data-benchmark="'+site.kind+'"'));assert.ok(r.body.includes(site.name));assert.ok(!r.body.includes(site.reference));assert.match(r.body,/noindex,follow/);for(const article of seed.articles.filter(a=>a.siteId===site.id))assert.ok(r.body.includes(article.title),article.title);}
});
test('internal home links, categories, articles, artwork and legal pages resolve for all five sites',async()=>{
 for(const site of benchmarkSites){const host=site.temporaryDomain,home=await get(host);const paths=[...new Set([...home.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];for(const url of paths)assert.equal((await get(host,url)).status,200,host+url);const map=await get(host,'/sitemap.xml');assert.equal(map.status,200);for(const m of map.body.matchAll(/<loc>(.*?)<\/loc>/g)){const url=new URL(m[1]);assert.equal((await get(host,url.pathname)).status,200,url.pathname);}}
});
test('a newly bound domain keeps its template by site ID and uses the new canonical domain',async()=>{const r=await get('registered-example.com.br');assert.equal(r.status,200);assert.match(r.body,/theme-nexo/);assert.match(r.body,/canonical" href="https:\/\/registered-example.com.br\/"/);assert.doesNotMatch(r.body,/noindex,follow/);});
test('site article isolation, changed public content, search, escaping and 404 behave correctly',async()=>{
 for(const site of benchmarkSites){const host=site.temporaryDomain;const own=seed.articles.find(a=>a.siteId===site.id);assert.match((await get(host,'/guia/'+own.slug)).body,new RegExp(own.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));assert.match((await get(host,'/buscar?q=noneZZZZ')).body,/Uma nova busca/);assert.doesNotMatch((await get(host,'/buscar?q=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E')).body,/<script>alert/);assert.equal((await get(host,'/guia/unknown-slug')).status,404);assert.equal((await get(host,'/colecao/unknown')).status,404);assert.equal((await get(host,'/guias?pagina=99')).status,404);assert.equal((await get(host,'/guias?pagina=abc')).status,404);assert.match((await get(host,'/robots.txt')).body,/Disallow: \//);}
 assert.equal((await get('brasilgiro.com')).status,418);assert.equal((await get(benchmarkSites[0].temporaryDomain,'/healthz')).status,418);offline=true;try{assert.equal((await get(benchmarkSites[0].temporaryDomain)).status,503);}finally{offline=false;}
});
