import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{regionPortalsMiddleware}=require('../dist/src/region-portals.js');
const profiles=Object.values(require('../src/generated/region-portals.json'));
async function run(profile,path='/',query={},published=true,extra=[],method='GET'){
 const data={site:{id:profile.id,domain:profile.domain,language:profile.language,description:'Regional information'},articles:published?[...profile.entries.map(e=>({...e,body:'<p>Native article.</p>',summary:'Native summary',slug:'entry-'+e.id,categoryId:'guide',publishedAt:'2026-12-08T00:00:00Z',language:profile.language})),...extra]:[],categories:[]};
 const result={code:200,headers:{}};
 const res={status(n){result.code=n;return this},set(k,v){result.headers[k]=v;return this},setHeader(k,v){result.headers[k]=v},send(s){result.body=s;return this},type(s){result.type=s;return this},render(view,m){result.view=view;result.model=m;return this},redirect(n,location){result.code=n;result.location=location;return this}};
 await regionPortalsMiddleware({read:async()=>data})({method,path,originalUrl:path,headers:{host:profile.domain},query},res,()=>{result.next=true});return result;
}
test('every Philippine domain explicitly targets the Philippines in the document and schema',async()=>{
 const ph=profiles.filter(p=>p.country==='PH');assert.equal(ph.length,30);
 for(const p of ph){const r=await run(p);assert.equal(r.code,200);assert.equal(r.model.profile.language,'en-PH');assert.match(r.model.description,/Philippines/);assert.equal(r.model.schema.publisher.areaServed.name,'Philippines');assert.equal(r.model.schema.audience.geographicArea.name,'Philippines');assert.equal(r.model.profile.timezone,'Asia/Manila');}
});
test('Bangladesh pages keep their own language and audience',async()=>{
 for(const p of profiles.filter(p=>p.country==='BD')){const r=await run(p);assert.equal(r.model.profile.language,'bn-BD');assert.match(r.model.ui.audience,/বাংলাদেশ/);assert.equal(r.model.schema.publisher.areaServed.name,'Bangladesh');assert.equal(r.model.schema.audience.geographicArea.name,'Bangladesh');}
});
test('unpublished site does not expose a partial home and missing pages return 404',async()=>{
 const p=profiles[0];assert.equal((await run(p,'/',{},false)).code,503);assert.equal((await run(p,'/does-not-exist')).code,404);assert.equal((await run(p,'/games',{page:'-1'})).code,404);
});
test('sitemap excludes account and old offer material from indexable entries',async()=>{
 const p=profiles.find(p=>p.entries.some(e=>e.kind==='account'));const r=await run(p,'/sitemap.xml');
 for(const e of p.entries){assert.equal(r.body.includes('https://'+p.domain+e.path+'</loc>'),!['account','bonus','payment','policy'].includes(e.kind));}
});
test('source paths redirect to owned article paths and search is noindex',async()=>{
 const p=profiles[0],e=p.entries.find(e=>e.kind!=='home'&&e.path!==e.sourcePath);const r=await run(p,e.sourcePath);assert.equal(r.code,301);assert.equal(r.location,e.path);assert.equal((await run(p,'/search',{q:'game'})).headers['X-Robots-Tag'],'noindex, follow');
});
test('game-name searches resolve even when the editorial title uses different wording',async()=>{
 for(const p of profiles){const e=p.entries.find(e=>e.kind==='game'&&e.gameName);if(!e)continue;const r=await run(p,'/search',{q:e.gameName});assert.ok(r.model.items.some(row=>row.id===e.id),p.domain+' / '+e.gameName);}
});
test('new CMS publications become readable and searchable without rebuilding the archive map',async()=>{
 const p=profiles[0],extra=[{id:'fresh-native-guide',slug:'fresh-native-guide',title:'Fresh native guide',summary:'A newly published editorial page',body:'<p>Fresh managed content.</p>',language:p.language,categoryId:'guide',publishedAt:'2026-12-08T00:00:00Z'}];
 const article=await run(p,'/articles/fresh-native-guide',{},true,extra);assert.equal(article.code,200);assert.equal(article.model.selected.body,extra[0].body);
 const search=await run(p,'/search',{q:'Fresh native'},true,extra);assert.equal(search.model.items[0].id,extra[0].id);
 const sitemap=await run(p,'/sitemap.xml',{},true,extra);assert.ok(sitemap.body.includes('https://'+p.domain+'/articles/fresh-native-guide'));
});
test('HEAD requests resolve the same owned article and metadata as GET',async()=>{
 const p=profiles[0],e=p.entries.find(e=>e.kind!=='home'),r=await run(p,e.path,{},true,[],'HEAD');assert.equal(r.code,200);assert.equal(r.model.selected.id,e.id);assert.equal(r.model.canonical,'https://'+p.domain+e.path);
});

test('native editorial covers reach game listings and revert to archive art when absent or unsafe',async()=>{
 const p=profiles[0],e=p.entries.find(e=>e.kind==='game'),cover='/editorial/20261209-v2/'+p.key+'/game.en-PH.cover.jpg';
 const article=body=>({...e,body,summary:'Revised native summary',slug:'native-game',language:p.language,categoryId:'games'});
 const accepted=await run(p,e.path,{},true,[article('<p>Revised guide.</p><img src="'+cover+'">')]);
 assert.equal(accepted.model.selected.image,cover);
 const listing=await run(p,'/games',{},true,[article('<img src="'+cover+'">')]);
 assert.equal(listing.model.items.find(item=>item.id===e.id).image,cover);
 for(const src of ['https://external.example/game.cover.jpg','/editorial/../private.cover.jpg','/regions/ordinary.cover.jpg']){
  const rejected=await run(p,e.path,{},true,[article('<img src="'+src+'">')]);
  assert.equal(rejected.model.selected.image,e.image);
 }
 const removed=await run(p,e.path,{},true,[article('<p>No editorial cover.</p>')]);assert.equal(removed.model.selected.image,e.image);
});
