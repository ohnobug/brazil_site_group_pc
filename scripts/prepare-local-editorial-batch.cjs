const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio'),{root,read,save}=require('./local-editorial-client.cjs');
const {makeTask}=require('./draft-local-editorial.cjs'),{groundingIssues}=require('./local-editorial-guards.cjs');
const batch=process.argv.find(a=>a.startsWith('--batch='))?.slice(8)||'03';if(!/^\d{2}$/.test(batch))throw Error('Invalid batch');
const folder=root+'/batches/'+batch,approvalFile=process.argv.find(a=>a.startsWith('--approvals='))?.slice(12)||root+'/codex-approvals.json';
const approvals=read(approvalFile),assets=read(folder+'/image-manifest.json').assets,profiles=Object.values(require('../src/generated/region-portals.json')),snapshot=read(root+'/live-before.json');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),patches=[];
for(const approval of approvals.records){const approved=read((approvals.approvedDirectory||root+'/codex-approved')+'/'+approval.id+'.json'),input=read(root+'/inputs/'+approval.id+'.json'),profile=profiles.find(p=>p.domain===input.domain),site=snapshot.data.find(s=>s.domain===input.domain),old=site.articles.find(a=>a.id===input.id);
 if(approved.checks.bodySha256!==approval.bodySha256||sha(approved.draft.bodyHtml)!==approval.bodySha256||sha(old.body)!==input.bodySha256)throw Error('Approval or source snapshot mismatch');
 const task=makeTask(structuredClone(input)),issues=groundingIssues(input,approved.draft,task.payload);if(issues.length)throw Error('Final publication guard: '+JSON.stringify({id:input.id,issues}));
 const art=assets.filter(a=>a.articleId===input.id&&a.language===input.language),cover=art.find(a=>a.role==='cover');if(!cover)throw Error('Approved cover missing');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const image=a=>'<img src="'+a.jpg+'" alt="'+esc(a.alt)+'" width="1600" height="1000" loading="lazy" decoding="async">';
 let body='<figure>'+image(cover)+'<figcaption>'+cover.alt+'</figcaption></figure>'+approved.draft.bodyHtml;
 for(const original of input.images){const derived=art.find(a=>a.role==='archive'&&a.index===original.index);if(!derived||derived.sourceImage!==original.src||sha(fs.readFileSync('public'+original.src))!==derived.sourceSha256)throw Error('Original image provenance mismatch');body=body.replace('[[IMAGE:'+original.index+']]',image(derived));}
 const $=load(body),before=load(old.body);if(/\[\[IMAGE:/.test(body)||$('img').length!==input.images.length+1||$('script,iframe,form,h1').length)throw Error('Unsafe or incomplete publication');
 const oldIds=before('[id]').map((i,e)=>before(e).attr('id')).get();for(const id of oldIds)if(!$('[id]').toArray().some(e=>$(e).attr('id')===id))$('<span></span>').attr('id',id).prependTo($.root().find('body'));
 body=$.root().find('body').html();for(const a of art){if(sha(fs.readFileSync('public'+a.jpg))!==a.jpgSha256)throw Error('Derivative changed after export');}
 const sources=[...new Set($('a').map((i,e)=>$(e).attr('href')).get().filter(url=>url.startsWith('https://')))].map(url=>({url,role:'Official technical reference'}));
 patches.push({id:input.id,siteId:profile.id,domain:input.domain,path:input.path,language:input.language,expectedPublishedBodySha256:sha(old.body),before:{title:old.title,summary:old.summary,body:old.body},changes:{title:approved.draft.title,summary:approved.draft.summary,body},afterBodySha256:sha(body),sources,originalImages:input.images.map(i=>i.src),images:{cover:cover.jpg,illustration:art.find(a=>a.role==='archive').jpg,all:art.map(a=>a.jpg)},review:{bodySha256:approval.bodySha256,words:approved.checks.words,minimumSourceWords:input.minWords,reviewer:'Codex',modelDraftOnly:true}});
}
save(folder+'/patches.json',{batchId:'regional-editorial-20261209-'+batch,createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
let runner=fs.readFileSync('scripts/run-regional-editorial.cjs','utf8').replace('E:/brazil_site_group/reports/regional-editorial-2026-12-09/batch-01',folder).replaceAll('backups/regional-editorial-20261209','backups/local-model-editorial-20261209/batch-'+batch);fs.writeFileSync(batch==='03'?'scripts/run-local-editorial-batch.cjs':'scripts/run-local-editorial-batch'+batch+'.cjs',runner);
console.log(JSON.stringify({pages:patches.length,assets:assets.length,folder,published:0,originalImagesPreserved:true}));
