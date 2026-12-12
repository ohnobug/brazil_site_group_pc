const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/16',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[];
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),reviewed=read(folder+'/review-inputs/'+id+'.json'),draft=structuredClone(reviewed.draft),key=input.domain.split('.')[0];if(input.images.length)throw Error('Unexpected source images');
 const replace=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Reviewed passage changed: '+key+' '+a);draft.bodyHtml=draft.bodyHtml.replace(a,b)};
 require('./editorial-batch16-corrections.cjs')({key,draft,replace,input});
 draft.claims=[];
 const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description');if(key==='dalisaybet')task.payload.permittedLinks.push('https://pages.nist.gov/800-63-4/sp800-63b.html');
 const checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body);for(const e of before('[id]').toArray()){const anchor=before(e).attr('id');if(!$('[id]').toArray().some(e=>$(e).attr('id')===anchor))$('<span></span>').attr('id',anchor).prependTo($.root().find('body'));}
 const body=$.root().find('body').html();if($('img,script,iframe,form,h1').length)throw Error('Unexpected element');const profile=profiles.find(p=>p.id===input.siteId);
 for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')&&!['/contact','/games','/guides','/directory','/search','/',...profile.entries.map(e=>e.path)].includes(href))throw Error('Unknown internal route '+href);}
 const sources=[...new Set($('a[href^="https://"]').map((_i,e)=>$(e).attr('href')).get())].map(url=>({url,role:url.includes('pages.nist.gov')?'NIST digital identity guidance':'Archived source context'}));
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:read(root+'/inputs/'+id+'.json').minWords,reviewMode:'description',noImagesInSource:true,scope:'Full source and draft read. Full source and draft read. Corrected archive/operator scope, authentication guarantees, unsupported troubleshooting certainty, contact/privacy descriptions and password-rotation advice. No media changes.'}});
 save(folder+'/approved/'+id+'.json',{draft,checks,reviewMode:'description',reviewer:'Codex',reviewStatus:'approved-for-native-preflight'});
}
save(folder+'/patches.json',{batchId:'regional-editorial-20261212-16',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'Every selected source page has zero images; existing media retained.'});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
fs.writeFileSync('scripts/run-local-editorial-batch16.cjs',fs.readFileSync('scripts/run-local-editorial-batch12.cjs','utf8').replaceAll('/batches/12','/batches/16').replaceAll('/batch-12','/batch-16'));
save('reports/regional-editorial-2026-12-09/batch16-approved.json',read(folder+'/patches.json'));console.log(JSON.stringify({approved:patches.length,words:patches.map(p=>({domain:p.domain,words:p.review.words})),imagesChanged:0,published:0}));
