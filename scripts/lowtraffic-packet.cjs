const fs=require('fs'),path=require('path');const{folder,read,save,hash}=require('./lowtraffic-editorial.cjs');
const root=path.resolve(__dirname,'..'),selection=read(root+'/deploy/lowtraffic-20261216/selection.json'),baseline=read(folder+'/native-before.json');
const drafts=fs.readdirSync(folder+'/drafts').filter(f=>f.endsWith('.json')).map(f=>read(folder+'/drafts/'+f));
if(drafts.length!==48||drafts.some(d=>d.reviewStatus!=='approved'))throw Error('Not all drafts approved');
const packet={sites:selection.sites.map(s=>s.id),articles:drafts.map(d=>d.article),baseline:Object.fromEntries(['sites','categories','articles','published'].map(k=>[k,baseline[k]]))};
save(folder+'/publication-packet.json',packet);
save(root+'/deploy/lowtraffic-20261216/article-manifest.json',drafts.map(d=>({id:d.article.id,siteId:d.article.siteId,title:d.article.title,language:d.article.language,url:'https://'+selection.sites.find(s=>s.id===d.article.siteId).domain+'/articles/'+d.article.slug,bodySha256:hash(d.article.body),model:d.provenance.model,sourceIds:d.provenance.sourceIds,sourceHash:d.provenance.sourceHash,reviewStatus:d.reviewStatus})));
console.log(JSON.stringify({sites:packet.sites.length,articles:packet.articles.length}));
