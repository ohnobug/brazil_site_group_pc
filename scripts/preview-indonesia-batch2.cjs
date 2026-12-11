const fs=require('fs'),express=require('express');
const {createSiteApp}=require('../dist/src/nusantara2-site');
const seed=JSON.parse(fs.readFileSync('reports/indonesia-batch2-2026-12-11/seed.json'));
const apps=new Map(seed.sites.map(s=>[s.domain,createSiteApp(s.domain,{content:{read:async()=>({site:s,categories:seed.categories.filter(c=>c.siteId===s.id),articles:seed.articles.filter(a=>a.siteId===s.id).map(a=>({...a,publishedAt:a.updatedAt})),ads:[]})}})]));
express().use((req,res)=>{const host=req.headers.host?.split(':')[0];const app=apps.get(host);if(app)app(req,res);else res.status(421).end();}).listen(3321,'127.0.0.1',()=>console.log('Thirty pinned local previews ready on3321'));
