import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const require=createRequire(import.meta.url);
const express=require('express');
const {exploraGifsMiddleware}=require('../dist/src/explora-gifs.js');
const gifs=JSON.parse(fs.readFileSync('src/generated/explora-gifs.json','utf8'));
let server,port;
const data={site:{id:'explora',domain:'exploraslots.com',name:'Explora Slots',language:'pt-BR',description:'',analyticsCode:'window.exploraAnalytics=true;',umami:null},categories:[],ads:[],articles:[]};
before(async()=>{
 const app=express();app.set('view engine','ejs');app.set('views',path.resolve('views'));app.use(express.static(path.resolve('public')));
 app.use(exploraGifsMiddleware({domain:host=>host.split(':')[0],read:async host=>{if(host.endsWith(':503'))throw new Error('unavailable');return data;}}));
 app.use((_req,res)=>res.status(418).send('other domain'));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});port=server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
const request=(route='/',host='exploraslots.com')=>new Promise((resolve,reject)=>{
 const req=http.get({host:'127.0.0.1',port,path:route,headers:{Host:host}},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));});req.on('error',reject);
});
test('Explora is a Portuguese SSR GIF portal with real local media and progressive playback',async()=>{
 const r=await request();assert.equal(r.status,200);assert.match(r.body,/<html lang="pt-BR">/);assert.match(r.body,/GIFs para cada reação/);assert.equal((r.body.match(/class="gif-card"/g)||[]).length,12);
 assert.match(r.body,/Reproduzir GIFs/);assert.match(r.body,/exploraAnalytics/);assert.doesNotMatch(r.body,/src="https?:/);assert.match(r.body,/canonical" href="https:\/\/exploraslots.com\/"/);
 assert.ok(gifs.length>=24);
 for(const gif of gifs){assert.ok(gif.frames>1);assert.match(fs.readFileSync('public'+gif.image).subarray(0,6).toString(),/^GIF8[79]a$/);assert.ok(fs.statSync('public'+gif.poster).size>100);assert.ok(gif.description.length>25);}
});
test('GIF navigation, filters and pagination resolve independently without fabricated pages',async()=>{
 const home=await request();const links=[...new Set([...home.body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(m=>m[1].replaceAll('&amp;','&')))];
 for(const link of links){const r=await request(link);assert.ok([200,301].includes(r.status),link);}
 const second=await request('/gifs?page=2');assert.equal(second.status,200);assert.match(second.body,/canonical" href="https:\/\/exploraslots.com\/gifs\?page=2"/);assert.match(second.body,/Página 2/);
 assert.equal((await request('/gifs')).status,301);
 for(const route of ['/gifs?page=0','/gifs?page=999','/gifs?page=abc','/tags/inexistente','/gifs/650642/extra','/missing'])assert.equal((await request(route)).status,404,route);
});
test('search handles Portuguese accents, empty results and escaped input',async()=>{
 const r=await request('/buscar?q=APROVA%C3%87%C3%83O');assert.equal(r.status,200);assert.match(r.body,/name="robots" content="noindex,follow"/);assert.ok((r.body.match(/class="gif-card"/g)||[]).length>0);
 assert.match((await request('/buscar?q=UniqueNothing123')).body,/Nenhum GIF encontrado/);
 assert.doesNotMatch((await request('/buscar?q=%3Cscript%3Ebad%3C%2Fscript%3E')).body,/<script>bad/);
});
test('GIF detail has attribution, valid ImageObject, download and related reactions',async()=>{
 const r=await request('/gifs/'+gifs[0].id);assert.equal(r.status,200);assert.match(r.body,/Baixar GIF/);assert.match(r.body,/Copiar link/);assert.match(r.body,/Fonte consultada/);assert.ok(r.body.includes(gifs[0].source));
 const schemas=[...r.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));assert.ok(schemas.some(s=>s['@type']==='ImageObject'&&s.encodingFormat==='image/gif'));
 assert.match(r.body,/exploraAnalytics/);
 const sitemap=await request('/sitemap.xml');assert.ok(sitemap.body.includes('/gifs?page=2'));assert.ok(sitemap.body.includes('/gifs/'+gifs[0].id));assert.doesNotMatch(sitemap.body,/\/buscar|wifflegif/);
 assert.equal((await request('/','brasilgiro.com')).status,418);assert.equal((await request('/','exploraslots.com:503')).status,503);
});

test('collected GIFs expand the catalog, search, detail and sitemap beyond three pages',async()=>{
 data.gifs=Array.from({length:120},(_,i)=>({id:'col-test-'+i,title:'Gatinho novo '+i,description:'Um gatinho em um momento divertido.',tags:['gatos','fofura'],width:320,height:240,frames:2,bytes:5120,sha256:'test',source:'https://source.example.org/gif/'+i,image:'/explora/media/live/col-test-'+i+'.gif',poster:'/explora/media/live/col-test-'+i+'.webp'}));
 data.gifs.push({...data.gifs[0],id:'duplicate-seed',source:gifs[0].source});
 try{
  const home=await request();assert.equal(home.status,200);assert.match(home.body,/150 GIFs/);assert.match(home.body,/Página 1 de 13/);
  const eighth=await request('/gifs?page=8');assert.equal(eighth.status,200);assert.match(eighth.body,/Página 8 de 13/);assert.match(eighth.body,/gif-pagination-gap/);
  const pagination=eighth.body.match(/<nav class="gif-pagination"[\s\S]*?<\/nav>/)[0];assert.ok((pagination.match(/<a /g)||[]).length<=9);
  assert.equal((await request('/gifs?page=13')).status,200);assert.equal((await request('/gifs?page=14')).status,404);
  assert.match((await request('/buscar?q=Gatinho%20novo')).body,/120 GIFs/);
  assert.match((await request('/gifs/col-test-0')).body,/Um gatinho em um momento divertido/);
  const sitemap=await request('/sitemap.xml');assert.ok(sitemap.body.includes('/gifs?page=13'));assert.ok(sitemap.body.includes('/gifs/col-test-119'));
  assert.equal((await request('/explora/media/live/nonexistent.gif')).status,404);
 }finally{delete data.gifs;}
});
