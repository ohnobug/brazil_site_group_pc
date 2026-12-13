// Freeze source-image-free reference articles for root reading; never approves or publishes.
const fs=require('fs'),{spawnSync}=require('child_process'),{root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs');
const[batch,limitText,language]=process.argv.slice(2),limit=Number(limitText),date=process.argv.find(a=>a.startsWith('--date='))?.slice(7)||'20261213';
if(!/^\d{2}$/.test(batch||'')||!Number.isInteger(limit)||limit<1||limit>30||!['en-PH','bn-BD'].includes(language)||!/^\d{8}$/.test(date))throw Error('Expected batch, limit1–30, language and optional date');
const folder=root+'/batches/'+batch;if(fs.existsSync(folder+'/candidates.json'))throw Error('Preserve existing reserved packet; inspect it rather than freeze twice');
const git=(...args)=>{const r=spawnSync('git',args,{encoding:'utf8',windowsHide:true,timeout:45000});if(r.status)throw Error(r.stderr||r.stdout);return r.stdout.trim()};
const tag='checkpoint/editorial-batch'+batch+'-'+date,tagObject=git('rev-parse','refs/tags/'+tag),remote=git('ls-remote','--exit-code','--tags','origin','refs/tags/'+tag);if(remote.split(/\s+/)[0]!==tagObject)throw Error('Dated baseline must already be pushed');
const accepted=new Set(read('E:/brazil_site_group/reports/regional-editorial-2026-12-09/tracking.json').records.filter(r=>r.status==='published').map(r=>r.id)),reserved=new Set();
for(const b of fs.readdirSync(root+'/batches')){const f=root+'/batches/'+b+'/candidates.json';if(fs.existsSync(f))for(const id of read(f).ids)reserved.add(id)}
const jobs=[];
for(const file of fs.readdirSync(root+'/inputs')){
 if(!file.endsWith('.json'))continue;const id=file.slice(0,-5);if(accepted.has(id)||reserved.has(id)||id.startsWith('region_home_'))continue;
 const input=read(root+'/inputs/'+file);if(input.language!==language||input.kind==='game'||input.images.length)continue;
 let priorFile;for(const dir of ['section-critic-description-repair','source-section-repair','publisher-context-description-repair','full-header-description-repair','full-header-source-revision','description-repair-v2','continuous-source-revision','continuous-source-quality','continuous-source-coverage']){const p=root+'/'+dir+'/drafts/'+file;if(fs.existsSync(p)){priorFile=p;break}}
 if(!priorFile)continue;const record=read(priorFile),draft=record.draft||record.data;if(!draft?.bodyHtml)continue;
 const u=new URL(input.sourceUrl),sourceFile='E:/brazil_site_group/competitor-mirrors/2026-12-04/'+u.hostname+u.pathname+(u.pathname.endsWith('/')?'index.html':''),source=capture(sourceFile);
 if(source.images.length||/<(?:img|image|picture|source|svg)\b|background(?:-image)?\s*:[^;>]*url\(/i.test(source.html))continue;
 jobs.push({id,source:{file:sourceFile,...source},frozen:{draft,priorFile}});if(jobs.length===limit)break;
}
if(jobs.length!==limit)throw Error('Only '+jobs.length+' eligible articles; inspect remaining source media and held drafts');
const previous=String(Number(batch)-1).padStart(2,'0'),runtime=read(root+'/batches/'+previous+'/runtime-before.json');
save(folder+'/candidates.json',{ids:jobs.map(j=>j.id),reviewStatus:'Complete sources and drafts reserved; full root reading required',publicationAuthorized:false});
for(const j of jobs){save(folder+'/source-archives/'+j.id+'.json',j.source);save(folder+'/review-inputs/'+j.id+'.json',j.frozen)}
save(folder+'/git-baseline.json',{createdAt:new Date().toISOString(),tag,commit:git('rev-parse',tag+'^{commit}'),pushed:true,images:runtime.images,databaseRollbackAuthorized:false});
save(folder+'/root-reading-progress.json',{readIds:[],remaining:limit,notes:{},publicationAuthorized:false});console.log(JSON.stringify({batch,reserved:jobs.length,language,ids:jobs.map(j=>j.id),publicationAuthorized:false}));
