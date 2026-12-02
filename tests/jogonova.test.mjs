import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const require=createRequire(import.meta.url),express=require('express');
const {jogoNovaMiddleware,jogoNovaGames,legacyGameDestinations}=require('../dist/src/jogonova.js');
const data={site:{id:'pixeltela',domain:'pixeltelabr.com',name:'PixelTela BR',language:'pt-BR',description:'Jogos online',analyticsCode:'window.pixelAnalytics=true;',umami:null},articles:[],categories:[],ads:[]};
let server,port,offline=false;
before(async()=>{const app=express();app.set('view engine','ejs');app.set('views',path.resolve('views'));app.use(express.static(path.resolve('public')));app.use(jogoNovaMiddleware({domain:h=>h.split(':')[0],read:async()=>{if(offline)throw new Error('offline');return data;}}));app.use((_q,r)=>r.status(418).send('other domain'));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;});
after(async()=>new Promise(resolve=>server.close(resolve)));
const request=(route='/',host='pixeltelabr.com')=>new Promise((resolve,reject)=>{http.get({host:'127.0.0.1',port,path:route,headers:{Host:host}},r=>{let body='';r.on('data',x=>body+=x);r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,body}));}).on('error',reject);});
test('PixelTela is Portuguese SSR with real thumbnails, search and scoped tracking',async()=>{const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);assert.match(r.body,/pixel<span>tela/);assert.match(r.body,/canonical" href="https:\/\/pixeltelabr.com\/"/);assert.match(r.body,/window.pixelAnalytics/);assert.equal(jogoNovaGames.length,48);assert.equal(jogoNovaGames.filter(g=>g.local).length,0);for(const g of jogoNovaGames){assert.ok(fs.statSync('public'+g.image).size>100);assert.ok(g.description.length>25);if(!g.local)assert.match(g.source,/^https:\/\/poki.com\/br\/g\//);}});
test('All homepage paths and assets resolve, category and search handle accents and escapes',async()=>{const r=await request();const links=[...new Set([...r.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];for(const link of links){const page=await request(link);assert.equal(page.status,200,link);}const search=await request('/buscar?q=A%C3%87%C3%83O');assert.match(search.body,/Cryzen.io/);assert.match(search.body,/noindex,follow/);assert.match((await request('/buscar?q=none-unknown-123')).body,/Nenhum jogo encontrado/);assert.doesNotMatch((await request('/buscar?q=%3Cscript%3Ebad%3C%2Fscript%3E')).body,/<script>bad/);assert.match((await request('/categoria/2-jogadores')).body,/Tic Tac Toe Ultimate/);assert.equal((await request('/jogo/no-such-game')).status,404);assert.equal((await request('/categoria/no-such-category')).status,404);});
test('Every game entry opens Poki directly and old game pages redirect without an open redirect',async()=>{
 for(const route of ['/','/categoria/puzzle','/categoria/2-jogadores','/buscar?q=drive']){
  const page=await request(route);assert.equal(page.status,200,route);
  const cards=[...page.body.matchAll(/<a class="game-card"([^>]+)>/g)];assert.ok(cards.length>0,route);
  for(const [,attrs] of cards){assert.match(attrs,/href="https:\/\/poki\.com\/br\/g\/[^"?]+"/);assert.match(attrs,/target="_blank"/);assert.match(attrs,/rel="noopener noreferrer"/);}
  assert.doesNotMatch(page.body,/href="\/jogo\/|data-engine=|games\.js|Jogar aqui mesmo|ORIGINAL PIXELTELA/);
 }
 for(const game of jogoNovaGames){const response=await request('/jogo/'+game.id);assert.equal(response.status,302,game.id);assert.equal(response.headers.location,game.source);}
 for(const [id,destination] of Object.entries(legacyGameDestinations)){const response=await request('/jogo/'+id);assert.equal(response.status,302,id);assert.equal(response.headers.location,destination);}
 const attemptedOverride=await request('/jogo/drive-mad?url=https://example.org');assert.equal(attemptedOverride.headers.location,'https://poki.com/br/g/drive-mad');
 for(const p of ['/favoritos','/recentes']){const page=await request(p);assert.match(page.body,/noindex,follow/);const config=JSON.parse(page.body.match(/id="game-catalog">([\s\S]*?)<\/script>/)[1]);assert.equal(config.length,48);assert.ok(config.every(game=>game.source.startsWith('https://poki.com/br/g/')));}
 for(const p of ['/sobre','/ajuda','/privacidade']){const page=await request(p);assert.doesNotMatch(page.body,/jogos locais|rodam aqui mesmo|página do jogo|originais PixelTela/);}
});
test('Sitemap contains canonical games and categories, other sites and failures stay isolated',async()=>{const r=await request('/sitemap.xml');assert.equal(r.status,200);assert.doesNotMatch(r.body,/\/jogo\//);assert.ok(r.body.includes('/categoria/puzzle'));assert.doesNotMatch(r.body,/\/buscar|\/favoritos|\/recentes/);assert.equal((await request('/','brasilgiro.com')).status,418);assert.equal((await request('/healthz')).status,418);assert.equal((await request('/api/content')).status,418);assert.equal((await request('/jogo/2048/')).status,301);offline=true;try{assert.equal((await request()).status,503);}finally{offline=false;}});
