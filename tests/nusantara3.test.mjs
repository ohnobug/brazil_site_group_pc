import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{nusantara3Middleware}=require('../dist/src/nusantara3.js');
const profiles=Object.values(require('../src/generated/indonesia-batch3.json'));
async function render(p,path='/',query={},published=true,extra=[],method='GET',host=p.domain){
 const data={site:{id:p.id,domain:p.domain,language:p.language,description:'Informasi untuk Indonesia'},articles:published?[...p.entries.map(e=>({...e,body:'<p>Isi artikel dari CMS.</p>',summary:'Ringkasan artikel',slug:e.path.split('/').pop()||'beranda',categoryId:'guide',publishedAt:'2026-12-12T00:00:00Z',language:p.language})),...extra]:[],categories:[]};
 const out={status:200,headers:{}};const res={status(n){out.status=n;return this},set(k,v){out.headers[k]=v;return this},setHeader(k,v){out.headers[k]=v},send(v){out.body=v;return this},type(v){out.type=v;return this},render(view,model){out.view=view;out.model=model;return this},redirect(status,url){out.status=status;out.location=url;return this}};
 await nusantara3Middleware({read:async()=>data})({method,path,originalUrl:path,headers:{host},query},res,()=>{out.next=true});return out;
}
test('all thirty new domains identify Indonesian readers, language and Jakarta time',async()=>{
 assert.equal(profiles.length,30);assert.equal(new Set(profiles.map(p=>p.reference)).size,30);
 for(const p of profiles){const r=await render(p);assert.equal(r.status,200);assert.equal(r.model.profile.language,'id-ID');assert.equal(r.model.profile.timezone,'Asia/Jakarta');assert.match(r.model.description,/Indonesia/);assert.equal(r.model.schema.publisher.areaServed.name,'Indonesia');assert.equal(r.model.schema.audience.geographicArea.name,'Indonesia');assert.equal(r.view,'nusantara3/layout');}
});
test('every source page redirects to its own published page and preserves native content',async()=>{
 let total=0;for(const p of profiles)for(const e of p.entries){const r=await render(p,e.path);assert.equal(r.status,200);if(e.kind!=='home')assert.equal(r.model.selected.body,'<p>Isi artikel dari CMS.</p>');if(e.sourcePath!==e.path){const alias=await render(p,e.sourcePath);assert.equal(alias.status,301);assert.equal(alias.location,e.path);}total++;}assert.equal(total,368);
});
test('known game searches match all source catalog names',async()=>{for(const p of profiles){const e=p.entries.find(e=>e.kind==='game');if(!e)continue;assert.ok((await render(p,'/search',{q:e.gameName})).model.items.some(a=>a.id===e.id));}});
test('missing and unpublished content stays unavailable and search is not indexed',async()=>{const p=profiles[0];assert.equal((await render(p,'/',{},false)).status,503);assert.equal((await render(p,'/missing-page')).status,404);assert.equal((await render(p,'/games',{page:'-1'})).status,404);assert.equal((await render(p,'/search',{q:'<script>'})).headers['X-Robots-Tag'],'noindex, follow');});
test('sitemap excludes historical account, payment and offer pages',async()=>{for(const p of profiles){const r=await render(p,'/sitemap.xml');for(const e of p.entries)assert.equal(r.body.includes('https://'+p.domain+e.path+'</loc>'),!['account','bonus','payment','policy'].includes(e.kind));}});
test('new native CMS articles enter reading, search and sitemap without rebuilding profiles',async()=>{const p=profiles[0],extra=[{id:'fresh-indo3',slug:'fresh-indo3',title:'Panduan keamanan baru',summary:'Informasi baru',body:'<p>Terbit melalui CMS.</p>',categoryId:'guide',language:'id-ID',publishedAt:'2026-12-12T00:00:00Z'}];assert.equal((await render(p,'/articles/fresh-indo3',{},true,extra)).model.selected.body,extra[0].body);assert.ok((await render(p,'/search',{q:'keamanan baru'},true,extra)).model.items.some(e=>e.id==='fresh-indo3'));assert.ok((await render(p,'/sitemap.xml',{},true,extra)).body.includes('/articles/fresh-indo3'));});
test('other domains retain their current middleware and www uses the owned canonical',async()=>{const p=profiles[0];assert.equal((await render(p,'/',{},true,[],'GET','brasilgiro.com')).next,true);const r=await render(p,'/guides',{},true,[],'GET','www.'+p.domain);assert.equal(r.status,301);assert.equal(r.location,'https://'+p.domain+'/guides');});
test('HEAD has the same metadata and page resolution as GET',async()=>{for(const p of profiles){const e=p.entries.find(e=>e.kind!=='home'),r=await render(p,e.path,{},true,[],'HEAD');assert.equal(r.status,200);assert.equal(r.model.canonical,'https://'+p.domain+e.path);}});

