const express=require('express'),fs=require('node:fs'),path=require('node:path');
const {regionPortalsMiddleware}=require('../dist/src/region-portals');
const seed=JSON.parse(fs.readFileSync(process.env.REGION_PREVIEW_SEED||path.join(__dirname,'../reports/ph-bd-portals-2026-12-08/seed.json'),'utf8'));
const profiles=Object.values(require('../src/generated/region-portals.json'));
const app=express();app.set('views',path.resolve(__dirname,'../views'));app.set('view engine','ejs');app.disable('view cache');app.use(express.static(path.resolve(__dirname,'../public')));
app.use(regionPortalsMiddleware({read:async host=>{const p=profiles.find(p=>host.startsWith(p.key+'.regions.test')||host.startsWith(p.domain));if(!p)throw Error('Unknown preview host');return {site:{...seed.sites.find(s=>s.id===p.id),domain:p.key+'.regions.test'},articles:seed.articles.filter(a=>a.siteId===p.id).map(a=>({...a,publishedAt:a.updatedAt})),categories:seed.categories.filter(c=>c.siteId===p.id),ads:[]};}}));
app.use((_q,r)=>r.status(404).send('Unknown preview host'));app.use((e,_q,r,_next)=>r.status(500).send(e.stack));
app.listen(Number(process.env.REGION_PREVIEW_PORT||4514),'127.0.0.1',()=>console.log('Regional preview: 127.0.0.1:4514; Host <key>.regions.test'));
