import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const express = require('express');
const centralHome = require('../src/generated/central-home.json');
const { centralGiroMiddleware } = require('../dist/src/central-giro.js');
let server, port;
const content = {
  site: { id: 'central-test', name: 'Central do Giro', domain: 'centraldogiro.com', language: 'pt-BR', description: 'Animes e mangás', analyticsCode: 'window.centralHomeAnalytics=true;', umami: { domain: 'centraldogiro.com', scriptUrl: 'https://stats.brasilgiro.com/script.js', websiteId: 'central-test' } },
  articles: [{ id: 'article', title: 'Artigo independente', slug: 'artigo-independente', summary: 'Resumo local', categoryId: 'anime', body: '<p>Texto integral publicado no servidor.</p>', publishedAt: '2026-11-30T10:00:00Z', language: 'pt-BR' }], categories: [], ads: [],
};
before(async () => {
  const app = express();
  app.set('view engine', 'ejs'); app.set('views', path.resolve('views'));
  app.use(express.static(path.resolve('public')));
  app.use(centralGiroMiddleware({ read: async () => content }));
  app.use((_req,res) => res.status(418).send('other-site'));
  server = await new Promise(resolve => { const handle=app.listen(0,'127.0.0.1',()=>resolve(handle)); });
  port = server.address().port;
});
after(async () => { await new Promise(resolve => server.close(resolve)); });
function request(route='/',host='centraldogiro.com') {
  return new Promise((resolve,reject) => { const req=http.get({ host:'127.0.0.1',port,path:route,headers:{Host:host}},res=>{const parts=[];res.on('data',c=>parts.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts).toString()}));});req.on('error',reject); });
}
test('independent home contains complete Portuguese SSR and no reference-site connection',async()=>{
  assert.deepEqual(centralHome.rankings.map(items => items.length), [5, 5, 10]);
  const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);assert.match(r.body,/Seu próximo anime começa aqui/);assert.match(r.body,/Kusuriya no Hitorigoto/);assert.match(r.body,/Notícias de anime e mangá/);assert.match(r.body,/Artigo independente/);assert.match(r.body,/canonical" href="https:\/\/centraldogiro.com\/"/);assert.match(r.body,/application\/ld\+json/);assert.doesNotMatch(r.body,/myanimelist|mxj\.|__NUXT__|react-dom|cdn\.myanime/i);assert.equal(r.headers['cache-control'],'no-store');assert.match(r.body,/centralHomeAnalytics/);
});
test('every homepage internal navigation and asset resolves locally',async()=>{
  const r=await request();const paths=[...new Set([...r.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];assert.ok(paths.length>40);
  for(const route of paths){const result=await request(route);assert.equal(result.status,200,route);assert.doesNotMatch(result.body,/https?:\/\/(?:cdn\.|mxj\.)?myanimelist\.net/i);}
});
test('search is server-rendered, accent-insensitive, safely escaped, with useful empty results',async()=>{
  let r=await request('/buscar?q=One%20Piece');assert.equal(r.status,200);assert.match(r.body,/1 título encontrado/);assert.match(r.body,/noindex,follow/);
  r=await request('/buscar?q=NothingUnique9876');assert.match(r.body,/Nenhum título encontrado/);
  r=await request('/buscar?q=%22%3E%3Cscript%3Ebad%3C%2Fscript%3E');assert.doesNotMatch(r.body,/<script>bad/);
  r=await request('/explorar?tipo=manga');assert.match(r.body,/Explorar mangás/);
});

test('published Portuguese news feeds the home news section and news index with actual publication dates',async()=>{
  const home=await request();
  const news=home.body.split('<h2>Notícias de anime e mangá</h2>')[1].split('</section>')[0];
  assert.match(news,/Artigo independente/);
  assert.match(news,/datetime="2026-11-30T10:00:00Z"/);
  assert.match(news,/cg-news-item--text/);
  assert.doesNotMatch(news,/29 nov\. 2026/);
  const index=await request('/noticias');
  assert.equal(index.status,200);
  assert.match(index.body,/Artigo independente/);
  assert.match(index.body,/href="\/articles\/artigo-independente"/);
});
test('detail, list, trailer and published pages remain independent and return correct status',async()=>{
  let r=await request('/anime/21/One_Piece');assert.equal(r.status,200);assert.match(r.body,/Monkey D\. Luffy/);assert.match(r.body,/data-save=/);
  r=await request('/minha-lista');assert.match(r.body,/sem precisar de cadastro/);assert.match(r.body,/noindex,follow/);
  r=await request('/trailers/1');assert.equal(r.status,200);assert.match(r.body,/data-video="https:\/\/www\.youtube-nocookie\.com/);assert.doesNotMatch(r.body,/<iframe/);
  r=await request('/articles/artigo-independente');assert.match(r.body,/Texto integral publicado no servidor/);assert.match(r.body,/centralHomeAnalytics/);
  assert.equal((await request('/nonexistent')).status,404);assert.equal((await request('/ranking/nonexistent')).status,404);
});
test('sitemap contains independent local pages and middleware preserves other domains',async()=>{
  const r=await request('/sitemap.xml');assert.equal(r.status,200);assert.match(r.body,/centraldogiro.com\/anime\/21\/One_Piece/);assert.match(r.body,/artigo-independente/);assert.doesNotMatch(r.body,/myanimelist/i);
  assert.equal((await request('/','brasilgiro.com')).status,418);assert.equal((await request('/','jogosradar.com')).status,418);
});
