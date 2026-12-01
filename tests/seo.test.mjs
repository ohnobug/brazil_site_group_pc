import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {createApp}=require('../dist/src/main.js');
const {ContentService}=require('../dist/src/content.service.js');
const {robotsTxt,descriptionText}=require('../dist/src/seo.js');
const sites={
  'exploraslots.com':'Explora Slots','centraldogiro.com':'Central do Giro','jogosradar.com':'Jogos Radar','brasilgiro.com':'BrasilGiro',
  'faroldoslots.com.br':'Farol dos Slots','rotadosjogos.com.br':'Rota dos Jogos','universogiro.com.br':'Universo Giro','mapadosslots.com.br':'Mapa dos Slots'
};
let app,port;
const originalRead=ContentService.prototype.read;
before(async()=>{
  ContentService.prototype.read=async function(host){
    const domain=this.domain(host);
    return {site:{id:domain,name:sites[domain],domain,language:'pt-BR',description:'',analyticsCode:'',umami:null},categories:[],ads:[],
      articles:domain==='exploraslots.com'?[]:[{id:'seo',slug:'seo-article',title:'Texto publicado <seguro>',summary:'Uma leitura publicada pela redação.',body:'<p>Conteúdo editorial completo para leitura no portal.</p>',publishedAt:'2026-11-30T08:00:00Z',language:'pt-BR'}]};
  };
  app=await createApp();await app.listen(0,'127.0.0.1');port=app.getHttpServer().address().port;
});
after(async()=>{await app?.close();ContentService.prototype.read=originalRead;});
const request=(domain,path='/')=>new Promise((resolve,reject)=>{
  const req=http.get({host:'127.0.0.1',port,path,headers:{Host:domain}},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));});req.on('error',reject);
});
test('robots lets crawlers see noindex and descriptions stay concise',()=>{
  const robots=robotsTxt('example.com');assert.match(robots,/Disallow: \/api\//);assert.doesNotMatch(robots,/Disallow: \/buscar/);
  assert.equal(descriptionText('<p>Uma   leitura</p>'),'Uma leitura');assert.ok(descriptionText('palavra '.repeat(50)).length<=160);
});
test('all eight portals expose one canonical and a valid, separate identity graph',async()=>{
  for(const [domain,name] of Object.entries(sites)){
    const r=await request(domain);assert.equal(r.status,200,domain);
    assert.equal((r.body.match(/rel="canonical"/g)||[]).length,1,domain);
    assert.doesNotMatch(r.body, /<body[^>]*</); assert.match(r.body, /<body[^>]*>\s*<div class="brazil-edition"/);
    assert.match(r.body, /Edição Brasil/); assert.match(r.body, /Português \(Brasil\)/); assert.match(r.body, /<html lang="pt-BR">/);
    assert.ok(r.body.includes(`href="https://${domain}/"`),domain);
    const graphs=[...r.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
    const graph=graphs.find(g=>g['@graph']);assert.ok(graph,domain);
    assert.ok(graph['@graph'].some(x=>x['@type']==='Organization'&&x.name===name&&x.url===`https://${domain}/`));
    assert.match(r.body,/<meta name="twitter:card"/);assert.match(r.body,domain==='faroldoslots.com.br'?/\/farol\/site.css/:domain==='exploraslots.com'?/\/explora\/site.css/:domain==='mapadosslots.com.br'?/\/mapa\/magazine.css/:/\/design\/portals.css/);
  }
});
test('search is noindex but crawlable, and the complete GIF collection is indexable',async()=>{
  for(const domain of Object.keys(sites)){
    const search=await request(domain,'/buscar?q=SEO');assert.equal(search.status,200,domain);assert.match(search.body,/name="robots" content="noindex,follow"/,domain);
    const robots=await request(domain,'/robots.txt');assert.doesNotMatch(robots.body,/Disallow: \/buscar/,domain);
  }
  assert.doesNotMatch((await request('exploraslots.com')).body,/name="robots" content="noindex,follow"/);
  assert.ok((await request('exploraslots.com','/sitemap.xml')).body.includes('<loc>https://exploraslots.com/</loc>'));
});
test('reference-only story summaries stay readable but are not submitted for indexing',async()=>{
  for(const [domain,file] of [['rotadosjogos.com.br','rota'],['universogiro.com.br','universo'],['mapadosslots.com.br','mapa']]){
    const reference=JSON.parse(fs.readFileSync(`src/generated/${file}-home.json`,'utf8'));
    const path=reference.articles[0].path;
    const detail=await request(domain,path);assert.equal(detail.status,200);assert.match(detail.body,/name="robots" content="noindex,follow"/,domain);
    const sitemap=await request(domain,'/sitemap.xml');assert.ok(!sitemap.body.includes(`https://${domain}${path}</loc>`),domain);
    assert.ok(sitemap.body.includes(`https://${domain}/articles/seo-article</loc>`),domain);
    const own=await request(domain,'/articles/seo-article');assert.equal(own.status,200);assert.doesNotMatch(own.body,/name="robots" content="noindex/);assert.match(own.body,/NewsArticle/);
  }
});
