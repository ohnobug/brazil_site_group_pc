// Finish this already reviewed batch after its isolated CI job succeeds.
// No generated draft is approved here; article bodies are frozen in approvals.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn,execFileSync}=require('child_process');
const {root,read,save}=require('./local-editorial-client.cjs');
const repo=path.resolve(__dirname,'..'),folder=root+'/batches/63',lock=folder+'/release-worker.lock',stateFile=folder+'/release-worker.json';
const revision=process.argv[2],expectedBuild=28;if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Expected exact reviewed asset commit');
let releaseRevision=revision;
const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}};
if(fs.existsSync(lock)){const old=read(lock);if(alive(old.pid))throw Error('Batch 63 release worker already active');save(folder+'/stale-release-lock-'+Date.now()+'.json',old);fs.unlinkSync(lock)}
if(fs.existsSync(folder+'/native-verify.json'))throw Error('Batch 63 already published; inspect instead of repeating');
const startedAt=new Date().toISOString(),base={pid:process.pid,startedAt,batch:'63',articles:24,revision,ciBuild:expectedBuild};save(lock,base);
let lastStage=null;
function state(stage,extra={}){save(stateFile,{...base,stage,updatedAt:new Date().toISOString(),...extra});if(lastStage!==stage){console.log(JSON.stringify({stage,...extra}));lastStage=stage}}
function run(script,args=[],output){return new Promise((resolve,reject)=>{const child=spawn(process.execPath,[path.join(repo,script),...args],{cwd:repo,windowsHide:true,stdio:['ignore','pipe','pipe']}),chunks=[],errors=[];child.stdout.on('data',x=>chunks.push(x));child.stderr.on('data',x=>errors.push(x));child.once('error',reject);child.once('close',code=>{const stdout=Buffer.concat(chunks).toString(),stderr=Buffer.concat(errors).toString();if(output)fs.writeFileSync(output,stdout+stderr);if(code!==0)return reject(Error(script+' failed; inspect '+(output||'worker logs')+': '+stderr.slice(-400)));resolve(stdout)})})}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function snapshot(){return new Promise((resolve,reject)=>{const script=`import json,pathlib,subprocess\nroot=pathlib.Path('/opt/brazil-site-group')\nimages=dict(line.split('=',1) for line in (root/'images.env').read_text().splitlines() if line.startswith(('PC_IMAGE=','API_IMAGE=','ADMIN_IMAGE=')))\nprint(json.dumps({'images':images}))\n`,child=spawn('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']}),out=[],err=[];child.stdout.on('data',x=>out.push(x));child.stderr.on('data',x=>err.push(x));child.once('error',reject);child.once('close',code=>{if(code)return reject(Error('Runtime snapshot failed: '+Buffer.concat(err).toString().slice(-300)));try{resolve(JSON.parse(Buffer.concat(out).toString()))}catch(e){reject(e)}});child.stdin.end(script)})}
(async()=>{try{
 const approvals=read(folder+'/approvals.json'),preview=read(folder+'/preview/validation.json');if(approvals.records.length!==24||!preview.passed||preview.scenes!==48)throw Error('Reviewed text or preview checks differ');
 const approvedRecord=read(path.join(repo,'reports/regional-editorial-2026-12-09/batch63-approved.json'));
 if(JSON.stringify(approvals.records.map(a=>a.id))!==JSON.stringify(approvedRecord.records.map(p=>p.id)))throw Error('Approvals differ from the recorded editorial review');
 if(preview.packetSha256!==require('crypto').createHash('sha256').update(fs.readFileSync(folder+'/patches.json')).digest('hex'))throw Error('Preview packet hash differs');
 const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');if(sha(folder+'/patches.json')!==read('reports/regional-editorial-2026-12-09/batch63-plan-review.json').patchPlanSha256||!read(folder+'/baseline/validation.json').passed||read(folder+'/baseline/validation.json').scenes!==48)throw Error('Frozen plan or actual before captures differ');
 const frozenFiles=[folder+'/approvals.json',folder+'/patches.json',folder+'/image-manifest.json',...approvals.records.map(r=>approvals.approvedDirectory+'/'+r.id+'.json')];
 const frozen=Object.fromEntries(frozenFiles.map(file=>[file,sha(file)]));
 const plan=read(folder+'/patches.json');if(plan.patches.length!==24||plan.patches.some(p=>!approvals.records.some(a=>a.id===p.id)||crypto.createHash('sha256').update(p.changes.body).digest('hex')!==p.afterBodySha256))throw Error('Publication plan differs from its reviewed hashes');
 if(process.argv.includes('--inspect')){const build=JSON.parse(await run('scripts/ci-regional-editorial.cjs',['pc','status'],folder+'/ci-inspect.log')),current=await snapshot();if(build.number!==expectedBuild)throw Error('Unexpected CI build');if(current.images.PC_IMAGE!==read(folder+'/runtime-before.json').images.PC_IMAGE)throw Error('PC baseline changed');save(folder+'/release-preconditions.json',{checkedAt:new Date().toISOString(),reviewedArticles:24,frozenFiles:frozen,ciBuild:build.number,ciBuilding:build.building,currentRuntime:current,productionMutations:false});state('inspection-completed',{productionMutations:false});return}
 const deadline=Date.now()+2*60*60*1000;
 for(;;){
  if(Date.now()>deadline)throw Error('CI wait exceeded two hours; no production action taken');
  state('waiting-for-ci');let result;for(let attempt=0;attempt<3;attempt++){try{result=JSON.parse(await run('scripts/ci-regional-editorial.cjs',['pc','status'],folder+'/ci-status.log'));break}catch(error){if(attempt===2)throw error;state('retrying-ci-observation',{attempt:attempt+1});await wait(15000)}}
  if(result.number!==expectedBuild)throw Error('CI last build changed; inspect before releasing');
  if(result.building){await wait(45000);continue}
  if(result.result!=='SUCCESS')throw Error('CI result '+result.result+'; no production action taken');
  const built=result.actions?.filter(a=>a.lastBuiltRevision?.SHA1).at(-1)?.lastBuiltRevision.SHA1;if(!/^[a-f0-9]{40}$/.test(built||''))throw Error('CI revision missing');
  if(built!==revision){execFileSync('git',['merge-base','--is-ancestor',revision,built],{cwd:repo,stdio:'pipe'});const changes=execFileSync('git',['diff','--name-only',revision,built],{cwd:repo,encoding:'utf8'}).trim().split('\n').filter(Boolean);if(changes.some(f=>!/^scripts\/|^tests\/|^reports\/regional-editorial-2026-12-09\//.test(f)))throw Error('CI includes application/asset changes outside the reviewed batch');save(folder+'/ci-operations-only-difference.json',{reviewedAssetsRevision:revision,builtRevision:built,changes,applicationAndMediaUnchanged:true})}
  releaseRevision=built;
  save(folder+'/build-pc.json',result);break;
 }
 for(const [file,hash]of Object.entries(frozen))if(sha(file)!==hash)throw Error('Reviewed publication inputs changed while waiting for CI');
 state('checking-current-runtime');const before=read(folder+'/runtime-before.json'),current=await snapshot();if(current.images.PC_IMAGE!==before.images.PC_IMAGE)throw Error('Another task changed PC; integrate its release before continuing');
 save(folder+'/runtime-at-release.json',{checkedAt:new Date().toISOString(),...current});save(folder+'/promotion-expected.json',current.images);
 state('checking-article-preconditions');await run('scripts/run-local-editorial-batch63.cjs',['check'],folder+'/release-preflight.log');
 state('validating-candidate',{releaseRevision});await run('scripts/release-editorial-batch63.cjs',['candidate',releaseRevision],folder+'/candidate-worker.log');
 state('promoting-pc',{releaseRevision});await run('scripts/release-editorial-batch63.cjs',['promote',releaseRevision],folder+'/promotion-worker.log');
 state('publishing-reviewed-articles');await run('scripts/run-local-editorial-batch63.cjs',['publish'],folder+'/publish-worker.log');
 state('verifying-native');await run('scripts/run-local-editorial-batch63.cjs',['verify'],folder+'/verify-worker.log');
 save(folder+'/published-at.json',{nativeVerifiedAt:new Date().toISOString()});state('waiting-for-public-cache');await wait(59000);await wait(2000);
 state('verifying-runtime');await run('scripts/release-editorial-batch63.cjs',['verify',releaseRevision],folder+'/runtime-verify-worker.log');
 state('checking-live-pages');await run('scripts/qa-regional-editorial.cjs',['--folder='+folder,'--live'],folder+'/live-worker.log');
 const live=read(folder+'/live/validation.json');if(!live.passed||live.scenes!==48)throw Error('Live QA incomplete; preserve published content and investigate');
 await run('scripts/verify-editorial-batch63-sections.cjs',['--live'],folder+'/live-source-sections.log');
 await run('scripts/verify-editorial-batch63-source-images.cjs',[],folder+'/public-source-pixels.log');
 await run('scripts/qa-source-cover-batch63.mjs',['--full','--live'],folder+'/live-cover-qa.log');
 await run('scripts/report-editorial-batch63-visuals.cjs',[],folder+'/visual-report.log');
 await run('scripts/report-editorial-batch.cjs',['63'],folder+'/report.log');await run('scripts/report-regional-editorial.cjs',[],folder+'/total-report.log');await run('scripts/report-local-editorial.cjs',[],folder+'/model-report.log');
 const record={completedAt:new Date().toISOString(),batch:'63',newUniqueArticles:24,cumulativePublished:read('E:/brazil_site_group/reports/regional-editorial-2026-12-09/tracking.json').published,revision:releaseRevision,reviewedAssetsRevision:revision,gitBaseline:{tag:'checkpoint/editorial-batch63-20261213',commit:execFileSync('git',['rev-parse','checkpoint/editorial-batch63-20261213^{commit}'],{cwd:repo,encoding:'utf8'}).trim()},approval:read(folder+'/approvals.json'),sourceCoverMetadataRecovery:read(folder+'/metadata-recovery.json'),baseline:read(folder+'/baseline/validation.json'),sourceCoverLiveChecks:read(folder+'/cover-qa/live/qa.json'),publicSourcePixels:read(root+'/source-image-recovery-after-batch63.json'),production:read(folder+'/production.json'),nativeVerification:read(folder+'/native-verify.json'),liveChecks:live,mediaPairs:read(folder+'/image-manifest.json').assets.length,reviewMode:'description',runtimeBefore:before,runtimeAtRelease:current,scope:'PC artifact, twenty-four reviewed reference article bodies, thirty-eight original image positions (twenty-four distinct source files) in152 four-language SVG/JPG pairs, and twenty-four source JPG cover fields only. API/admin images retained from the current runtime. No schema change, data rollback, source-image replacement or other site redesign.',recovery:{reportingCommitRevert:'git revert --no-edit release/editorial-source-batch63-20261213',preferredVerifiedPcImage:'46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+releaseRevision,databaseRollbackAuthorized:false,nativeBackup:'/opt/brazil-site-group/backups/local-model-editorial-20261209/batch-63/managed-before.json',scope:'Preserve articles, messages, database, captures and original/derived media. Reuse a verified runtime containing all referenced JPG assets; do not roll back data without an explicit request.'}};
 save(folder+'/runtime-after.json',{checkedAt:record.completedAt,images:Object.fromEntries(['PC_IMAGE','API_IMAGE','ADMIN_IMAGE'].map(k=>[k,record.production.after[k]]))});save(folder+'/release-record.json',record);save('reports/regional-editorial-2026-12-09/batch63-release-record.json',record);state('completed',{newUniqueAccepted:24,cumulativePublished:record.cumulativePublished,liveChecksPassed:48});
 }catch(e){state('failed',{error:e.message,automaticDataRollback:false});console.error(e.message);process.exitCode=1}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)}
})();
