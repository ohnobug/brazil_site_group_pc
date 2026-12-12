// Includes the original SVG/JPG release, which predates local-model batch folders.
const fs=require('fs'),crypto=require('crypto'),{root,read}=require('./local-editorial-client.cjs');
module.exports=()=>{
 const files=['E:/brazil_site_group/reports/regional-editorial-2026-12-09/batch-01/image-manifest.json',...fs.readdirSync(root+'/batches').map(b=>root+'/batches/'+b+'/image-manifest.json')],byArticle=new Map(),byJpg=new Map();
 for(const file of files){if(!fs.existsSync(file))continue;for(const a of read(file).assets||[]){if(!a.articleId||!a.sourceSha256||!a.jpg)continue;const source='public'+a.sourceImage;if(!fs.existsSync(source)||crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex')!==a.sourceSha256)throw Error('Source provenance changed '+a.jpg);if(!byArticle.has(a.articleId))byArticle.set(a.articleId,new Set());byArticle.get(a.articleId).add(a.sourceSha256);byJpg.set(a.jpg,a.sourceSha256)}}
 return{byArticle,byJpg,manifests:files.filter(f=>fs.existsSync(f))};
};
