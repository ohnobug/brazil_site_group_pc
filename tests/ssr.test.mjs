import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { createApp } = require('../dist/src/main.js');
const { ContentService } = require('../dist/src/content.service.js');
let api, app, port;
const counts = new Map();
let unavailable = false;
const siteData = domain => ({
  site: { id: domain.replace(/\W/g,'-'), name: domain==='brasilgiro.com'?'Brasil Giro':'Site '+domain, domain, language:'pt-BR', description:'Conteúdo de '+domain,
    analyticsCode: 'window.__homeAnalytics = true;', umami:{websiteId:'test-website',scriptUrl:'https://stats.brasilgiro.com/script.js',domain}},
  categories:[{id:'local',siteId:'site',name:'Local',slug:'local'}],
  catalogs:{cars:[{id:'admin-car',slug:'carro-admin',title:'Carro da administração',brand:'Marca local',vehicleType:'SUV',powertrain:'electric',imageUrl:'',summary:'Ficha gerida no painel'}],novels:[{id:'admin-novel',slug:'obra-admin',title:'Romance da administração',author:'Autora local',category:'Fantasia',imageUrl:'',summary:'Apresentação gerida no painel'}],comics:[{id:'admin-comic',slug:'manga-admin',title:'Mangá da administração',author:'Autor local',imageUrl:'',summary:'Sinopse gerida no painel'}]},
  articles:[{id:'article',title:'Artigo de '+domain,slug:'teste-publicado',categoryId:'local',summary:'Resumo publicado',body:'<p>Conteúdo publicado no servidor.</p>',language:'pt-BR',publishedAt:'2026-11-30T09:00:00Z'}],
  ads:[{id:'ad',name:'Anúncio de '+domain,placement:'home_top',kind:'image',imageUrl:'https://example.com/ad.png',linkUrl:'https://example.com/',code:'',sortOrder:0}],
});
before(async () => {
  process.env.NODE_ENV='test';
  api=http.createServer((req,res)=> {
    const domain=new URL(req.url,'http://local').searchParams.get('domain');
    counts.set(domain,(counts.get(domain)||0)+1);
    if(domain==='missing.example.com') {res.writeHead(404).end();return;}
    if(unavailable||domain==='offline.example.com') {res.writeHead(503).end();return;}
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify(siteData(domain)));
  });
  await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));
  process.env.API_BASE='http://127.0.0.1:'+api.address().port;
  app=await createApp(); await app.listen(0,'127.0.0.1');port=app.getHttpServer().address().port;
});
after(async()=>{await app?.close();await new Promise(resolve=>api.close(resolve));});
function request(path='/',host='brasilgiro.com') {
  return new Promise((resolve,reject)=> {
    const req=http.get({host:'127.0.0.1',port,path,headers:{Host:host}},res=> {
      let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));
    });req.on('error',reject);
  });
}
test('automotive homepage is full Portuguese SSR with SEO, ads and isolated analytics',async()=> {
  const r=await request();assert.equal(r.status,200);assert.match(r.headers['content-type'],/html/);
  assert.match(r.body,/<html lang="pt-BR">/);assert.match(r.body,/Salão de Guangzhou 2026/);assert.match(r.body,/Nissan Sylphy/);
  assert.match(r.body,/canonical" href="https:\/\/brasilgiro.com\/"/);assert.match(r.body,/application\/ld\+json/);
  assert.match(r.body,/Artigo de brasilgiro.com/);assert.match(r.body,/Anúncio de brasilgiro.com/);
  assert.match(r.body,/data-once="analytics:/);assert.match(r.body,/site-tracker/);
  assert.doesNotMatch(r.body,/__NUXT__|nuxt-pc|createApp\(|react-dom/);assert.equal(r.headers['cache-control'],'no-store');
});
test('every automotive home internal link and local asset resolves',async()=> {
  const {body}=await request();
  const links=[...new Set([...body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];
  for(const path of links) {const result=await request(path);assert.equal(result.status,200,path+' should resolve');}
});

test('enabled admin metadata reaches each domain catalog, detail and sitemap',async()=> {
  for (const [domain, listing, detail, title] of [
    ['brasilgiro.com','/carros','/carros/admin-car','Carro da administração'],
    ['jogosradar.com','/catalogo','/livros/admin-novel','Romance da administração'],
    ['centraldogiro.com','/explorar?tipo=manga','/manga/admin-comic','Mangá da administração'],
  ]) {
    for (const path of [listing, detail]) { const r=await request(path,domain); assert.equal(r.status,200,domain+path); assert.ok(r.body.includes(title),domain+path); assert.doesNotMatch(r.body,/<img[^>]+src=""/); }
    assert.ok((await request('/sitemap.xml',domain)).body.includes(detail));
  }
});
test('search and filters return matching HTML, escape input and preserve useful empty state',async()=> {
  let r=await request('/carros?marca=Audi');assert.match(r.body,/Audi A6L/);assert.doesNotMatch(r.body,/class="catalog-card[^]*Nissan Sylphy/);
  r=await request('/carros?tipo=SUV');assert.match(r.body,/Toyota RAV4/);
  r=await request('/buscar?q=rob%C3%B3tica');assert.match(r.body,/XPeng IRON/);
  r=await request('/buscar?q=ZZZ_NONEXISTENT');assert.match(r.body,/Nenhum resultado encontrado/);
  r=await request('/buscar?q=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>alert\(1\)/);assert.match(r.body,/noindex,follow/);
});
test('published articles and editorial detail have full text and Article schema',async()=> {
  let r=await request('/articles/teste-publicado');assert.equal(r.status,200);assert.match(r.body,/Conteúdo publicado no servidor/);assert.match(r.body,/NewsArticle/);assert.match(r.body,/__homeAnalytics/);
  r=await request('/articles/audi-q9');assert.equal(r.status,200);assert.match(r.body,/Audi Q9/);
  r=await request('/articles/does-not-exist');assert.equal(r.status,404);
  r=await request('/carros/car-1');assert.equal(r.status,200);assert.match(r.body,/Nissan Sylphy/);
  r=await request('/carros/not-a-car');assert.equal(r.status,404);
});
test('unknown hosts fail closed and all other public domains retain their own content',async()=> {
  for(const host of ['exploraslots.com','faroldoslots.com.br','rotadosjogos.com.br','universogiro.com.br','mapadosslots.com.br']) {
    const r=await request('/',host);assert.equal(r.status,200);assert.match(r.body,new RegExp('Artigo de '+host.replaceAll('.','\\.')));assert.doesNotMatch(r.body,/Salão de Guangzhou/);
  }
  assert.equal((await request('/','missing.example.com')).status,404);assert.equal((await request('/','invalid_host')).status,404);assert.equal((await request('/','offline.example.com')).status,503);
});
test('Central do Giro and Jogos Radar render their own domain templates in the shared Nest runtime',async()=> {
  for(const [host,marker] of [['centraldogiro.com','Central do Giro'],['jogosradar.com','Jogos Radar']]) {
    const r=await request('/',host);assert.equal(r.status,200);assert.ok(r.body.includes(marker),host);assert.doesNotMatch(r.body,/Salão de Guangzhou/);assert.doesNotMatch(r.body,/__NUXT__|react-dom|vue.runtime/);
    const sitemap=await request('/sitemap.xml',host);assert.equal(sitemap.status,200);assert.ok(sitemap.body.includes(host));
    const links=[...new Set([...r.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];
    for(const path of links) {const result=await request(path,host);assert.equal(result.status,200,host+path+' should resolve');}
  }
});
test('production cache deduplicates requests by domain and never masks expired upstream failures',async()=> {
  const content=app.get(ContentService);const originalNow=Date.now;let now=originalNow();Date.now=()=>now;process.env.NODE_ENV='production';
  try {
    await Promise.all([content.read('cache-a.example.com'),content.read('cache-a.example.com'),content.read('cache-b.example.com')]);
    await content.read('cache-a.example.com');assert.equal(counts.get('cache-a.example.com'),1);assert.equal(counts.get('cache-b.example.com'),1);
    now+=61_000;unavailable=true;await assert.rejects(content.read('cache-a.example.com'),error=>error.getStatus()===503);
  } finally {unavailable=false;Date.now=originalNow;process.env.NODE_ENV='test';}
});
test('robots, sitemap and health are served without a browser',async()=> {
  const robots=await request('/robots.txt');assert.equal(robots.status,200);assert.match(robots.body,/Sitemap: https:\/\/brasilgiro.com\/sitemap.xml/);
  const sitemap=await request('/sitemap.xml');assert.equal(sitemap.status,200);assert.match(sitemap.body,/articles\/audi-q9/);assert.match(sitemap.body,/carros\/car-1/);
  const health=await request('/healthz','localhost');assert.equal(health.status,200);assert.equal(JSON.parse(health.body).renderer,'nestjs-ssr');
});
test('all catalog assets exist locally',()=> {
  const catalog=JSON.parse(fs.readFileSync(new URL('../src/generated/catalog.json',import.meta.url),'utf8'));
  for(const item of [...catalog.cars,...catalog.brands,...catalog.editorials])assert.ok(fs.existsSync(new URL('../public'+item.image,import.meta.url)),item.image);
});
