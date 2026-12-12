const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/44',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[],anchorRecords=[],digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const anchors={
  "region_art_harayabet_ec0c20057cc1eb": {
    "src-topo": "How to Find Your Question",
    "src-como-143": "How to Find Your Question",
    "src-atalhos": "How to Find Your Question",
    "src-conta": "Account and Sign-Up",
    "src-pagamentos": "Deposits and Withdrawals",
    "src-seguranca": "Security",
    "src-responsavel": "Responsible Gaming",
    "src-sem-resposta": "Didn't Find Your Answer?"
  },
  "region_art_himigbet_98d957036cca36": {
    "src-topo": "Where to Find Official Support",
    "src-canais": "Where to Find Official Support",
    "src-dados-pessoais": "Your Data Privacy Rights",
    "src-relatar": "How to Prepare Your Support Request"
  },
  "region_art_liwaywaybet_98d957036cca36": {
    "src-topo": "What This Page Covers",
    "src-canais": "Where to Handle Each Concern",
    "src-dados-pessoais": "Data and Privacy",
    "src-relatar": "How to Write a Clear Support Request"
  },
  "region_art_luzonslots_98d957036cca36": {
    "src-topo": "Where to Find Help for Account Issues",
    "src-canais": "Where to Find Help for Account Issues",
    "src-dados-pessoais": "Your Data Rights",
    "src-relatar": "Organise Your Information Before Opening a Ticket"
  }
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),reviewed=read(folder+'/supervisor-reviewed-texts/'+id+'.json'),draft=structuredClone(reviewed.draft);
 if(reviewed.reviewer!=='Codex'||reviewed.reviewStatus!=='text-reviewed-final-packet-pending'||source.sha256!==frozen.sha256||source.images.length||input.images.length||/<(?:img|image|picture|source|svg)\b|background(?:-image)?\s*:[^;>]*url\(/i.test(source.html))throw Error('Review, source hash or complete media inventory differs');
 input.minWords=Math.max(input.minWords,source.words);draft.claims=[];const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body),key=input.domain.split('.')[0],anchorKey=id,assigned=[];
 for(const e of before('[id]').toArray()){
  const sourceId=before(e).attr('id'),heading=anchors[anchorKey]?.[sourceId],targets=$('h2,h3').toArray().filter(e=>$(e).text()===heading);if(!heading||targets.length!==1)throw Error('Missing unambiguous preserved source section '+id+' '+sourceId);
  const target=$(targets[0]);if(target.attr('id'))$('<span></span>').attr('id',sourceId).insertBefore(target);else target.attr('id',sourceId);assigned.push({id:sourceId,section:heading});
 }
 const profile=profiles.find(p=>p.id===input.siteId);for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')){const u=new URL(href,'https://'+input.domain);if(!['/','/contact','/games','/guides','/directory','/search',...profile.entries.map(e=>e.path)].includes(u.pathname))throw Error('Unknown internal guide route');if(u.pathname===input.path&&u.hash&&!$('[id]').toArray().some(e=>$(e).attr('id')===decodeURIComponent(u.hash.slice(1))))throw Error('Broken source section link')}}
 const body=$('body').html();if($('img,svg,script,iframe,form,h1').length)throw Error('Unexpected element');
 const sources=[...new Set($('a[href^="https://"]').map((_,e)=>$(e).attr('href')).get())].map(url=>({url,role:'Complete archived source context'}));if(!sources.some(s=>s.url===input.sourceUrl))throw Error('Readable original-source link absent');
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,reviewMode:'description',sourceExtractionVersion:2,archiveSha256:source.sha256,noImagesInFullCapturedMain:true,preservedSourceAnchors:assigned.length,scope:"Seven complete Portuguese captures and English drafts plus metadata read. Corrected operator/publisher roles, stored editorial messages, cookie versus retention, source-only privacy and Brazilian legal references, unsupported Philippine law/complaint substitutions, PIX specificity, source versus studio card provenance, volatility versus hit frequency, age and app-authentication claims. Retained source FAQ topics, transaction identifiers, practical request structure and meaningful section navigation. Full sources independently scanned for images."}});
 anchorRecords.push({id,domain:input.domain,path:input.path,anchors:assigned});save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight',archiveSha256:source.sha256,sourceExtractionVersion:2,preservedSourceAnchors:assigned});
}
const expectedAnchors=patches.reduce((n,p)=>n+load(read(root+'/inputs/'+p.id+'.json').original.body)('[id]').length,0),preservedAnchors=anchorRecords.reduce((n,r)=>n+r.anchors.length,0);
if(patches.length!==7||preservedAnchors!==expectedAnchors||!preservedAnchors)throw Error('Incomplete seven-page/source-anchor packet');
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-44',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'All seven complete source main bodies contain no image, picture, SVG or inline background image. Original shared/media files untouched.'});save(folder+'/source-anchor-review.json',{reviewedAt:new Date().toISOString(),records:anchorRecords});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch44-approved.json',read(folder+'/patches.json'));save('reports/regional-editorial-2026-12-09/batch44-source-anchor-review.json',read(folder+'/source-anchor-review.json'));
console.log(JSON.stringify({approved:7,words:patches.reduce((n,p)=>n+p.review.words,0),minimumSourceWords:patches.reduce((n,p)=>n+p.review.minimumSourceWords,0),sourceAnchors:preservedAnchors,imagesChanged:0,published:0}));
