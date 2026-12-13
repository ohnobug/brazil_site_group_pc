// Publish only twenty-four reviewed/frozen Bengali texts, after batch52 acceptance.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process'),{root,read,save}=require('./local-editorial-client.cjs');
const repo=path.resolve(__dirname,'..'),folder=root+'/batches/53',lock=folder+'/release-worker.lock';
if(fs.existsSync(lock)||fs.existsSync(folder+'/native-verify.json')||fs.existsSync(folder+'/published-at.json'))throw Error('Inspect existing publication evidence/process; never repeat blindly');
const plan=read(folder+'/patches.json'),preview=read(folder+'/preview/validation.json');if(plan.patches.length!==24||!preview.passed||preview.scenes!==48||read(folder+'/image-manifest.json').assets.length)throw Error('Reviewed text packet incomplete');
if(preview.packetSha256!==crypto.createHash('sha256').update(fs.readFileSync(folder+'/patches.json')).digest('hex'))throw Error('Preview did not verify this exact frozen article packet');
const baseline=read(folder+'/baseline/validation.json');if(!baseline.passed||baseline.scenes!==48)throw Error('Actual before screenshots incomplete');
const sectionPreview=read(folder+'/sections/preview.json');if(!sectionPreview.passed||sectionPreview.pages!==24||sectionPreview.sourceAnchors!==read(folder+'/source-anchor-review.json').records.reduce((n,r)=>n+r.anchors.length,0))throw Error('Actual source-section interaction checks incomplete');
const approved=read('reports/regional-editorial-2026-12-09/batch53-approved.json');if(JSON.stringify(approved.patches)!==JSON.stringify(plan.patches))throw Error('Committed approval differs');
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),frozen=Object.fromEntries([folder+'/patches.json',folder+'/image-manifest.json',folder+'/source-anchor-review.json',...plan.patches.map(p=>folder+'/approved/'+p.id+'.json')].map(f=>[f,hash(f)]));
fs.writeFileSync(lock,JSON.stringify({pid:process.pid,startedAt:new Date().toISOString()}),{flag:'wx'});
const state=(stage,extra={})=>{save(folder+'/release-worker.json',{pid:process.pid,stage,updatedAt:new Date().toISOString(),...extra});console.log(JSON.stringify({stage,...extra}))};
const run=(script,args,log)=>new Promise((resolve,reject)=>{const c=spawn(process.execPath,[path.join(repo,script),...args],{cwd:repo,windowsHide:true,stdio:['ignore','pipe','pipe']}),chunks=[];c.stdout.on('data',x=>chunks.push(x));c.stderr.on('data',x=>chunks.push(x));c.once('error',reject);c.once('close',code=>{fs.writeFileSync(folder+'/'+log,Buffer.concat(chunks));code?reject(Error(script+' failed; inspect '+log)):resolve()})});
(async()=>{try{
 state('waiting-for-batch52-acceptance');const deadline=Date.now()+2*60*60*1000;
 for(;;){const s=read(root+'/batches/52/release-worker.json');if(s.stage==='completed')break;if(s.stage==='failed'||Date.now()>deadline)throw Error('Previous batch needs inspection before publication');await new Promise(r=>setTimeout(r,15000))}
 for(const [f,h]of Object.entries(frozen))if(hash(f)!==h)throw Error('Reviewed inputs changed');
 state('recording-current-runtime');await run('scripts/snapshot-editorial-production.cjs',[],'runtime-snapshot.log');
 const before=read('reports/regional-editorial-2026-12-09/runtime-before.json'),previousRelease=read(root+'/batches/52/runtime-after.json');
 if(Object.entries(before.images).some(([k,v])=>previousRelease.images[k]!==v))throw Error('Another runtime release intervened; preserve and integrate before continuing');
 save(folder+'/runtime-before.json',before);save(folder+'/promotion-expected.json',before.images);save(folder+'/build-pc.json',read(root+'/batches/52/build-pc.json'));
 state('checking-native-preconditions');await run('scripts/run-local-editorial-batch53.cjs',['check'],'publication-preflight.log');
 state('backing-up-native');await run('scripts/run-local-editorial-batch53.cjs',['backup'],'backup-worker.log');
 state('preparing-reviewed-articles');await run('scripts/run-local-editorial-batch53.cjs',['prepare'],'prepare-worker.log');
 state('publishing-reviewed-articles');await run('scripts/run-local-editorial-batch53.cjs',['publish'],'publish-worker.log');
 state('verifying-native');await run('scripts/run-local-editorial-batch53.cjs',['verify'],'verify-worker.log');save(folder+'/published-at.json',{nativeVerifiedAt:new Date().toISOString()});
 state('accepting-public-pages');await run('scripts/finish-editorial-batch53.cjs',[],'acceptance-worker.log');
 const record=read(folder+'/release-record.json');state('completed',{newUniqueAccepted:24,cumulativePublished:record.cumulativePublished});
 }catch(e){state('failed',{error:e.message,automaticDataRollback:false});process.exitCode=1}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)}})();
