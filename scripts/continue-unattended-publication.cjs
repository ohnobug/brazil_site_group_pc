// Authorized 859-page release. Persistent checkpoints; no automatic data rollback.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn,execFileSync}=require('child_process');
const {root,read,save}=require('./local-editorial-client.cjs');
const repo=path.resolve(__dirname,'..'),folder=root+'/unattended-publication-20261213',lock=folder+'/release-worker.lock',revision=process.argv[2];
if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Exact asset/cover revision required');
const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}};
if(fs.existsSync(lock)){const old=read(lock);if(alive(old.pid))throw Error('Existing publication coordinator active');save(folder+'/stale-release-lock-'+Date.now()+'.json',old);fs.unlinkSync(lock)}
if(fs.existsSync(folder+'/public-acceptance.json'))throw Error('Already publicly accepted; inspect instead of publishing again');
const startedAt=new Date().toISOString(),base={pid:process.pid,startedAt,articles:859,reviewedAssetsRevision:revision,automaticDataRollback:false};save(lock,base);process.env.EDITORIAL_SSH_PROXY='1';
let stage='',childPid=null;
function state(next,extra={}){stage=next;const s={...base,stage,updatedAt:new Date().toISOString(),childPid,...extra};save(folder+'/release-worker.json',s);fs.writeFileSync(folder+'/index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="30"><title>859篇上线进度</title><style>body{font:16px/1.7 system-ui;max-width:1100px;margin:40px auto;padding:20px}pre{white-space:pre-wrap;background:#f0f4f7;padding:20px}</style><h1>859篇上线进度</h1><p>正文通过模型自审并获用户发布授权；后台发布和公开验收分别记录。保留原网址、原图、统计、留言以及其他项目内容。</p><p><a href="release-worker.json">实时状态</a> · <a href="chunks.json">22批逐页清单</a> · <a href="preview/validation.json">全部手机／桌面预览</a> · <a href="live/validation.json">公开页面验收</a></p><pre>'+JSON.stringify(s,null,2).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</pre>');console.log(JSON.stringify({stage,...extra}))}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function run(file,args=[],log){return new Promise((resolve,reject)=>{const c=spawn(process.execPath,[path.join(repo,file),...args],{cwd:repo,env:process.env,windowsHide:true,stdio:['ignore','pipe','pipe']});childPid=c.pid;const out=[],err=[];c.stdout.on('data',d=>out.push(d));c.stderr.on('data',d=>err.push(d));c.once('error',reject);c.once('close',code=>{childPid=null;const stdout=Buffer.concat(out).toString(),stderr=Buffer.concat(err).toString();if(log)fs.writeFileSync(folder+'/'+log,stdout+stderr);if(code!==0)return reject(Error(file+' failed; inspect '+log+': '+stderr.slice(-500)));resolve(stdout)})})}
async function qa(args,log,proof,expected){for(let i=0;i<3;i++){try{await run('scripts/qa-unattended-publication.cjs',[...args,...(i?['--retry']:[])],log);const p=read(folder+'/'+proof);if(p.passed&&p.scenes===expected)return;throw Error('Incomplete rendered acceptance')}catch(e){if(i===2)throw e;await wait(10000)}}}
(async()=>{try{
 const deadline=Date.now()+3*60*60*1000,sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 const planSha=sha(folder+'/patches.json'),chunks=read(folder+'/chunks.json').chunks;
 if(read('reports/regional-editorial-2026-12-09/unattended-publication-plan.json').planSha256!==planSha||chunks.reduce((n,c)=>n+c.articles,0)!==859)throw Error('Frozen release packet differs');
 state('waiting-for-rendered-preflight-and-pushed-artifact');
 for(;;){if(Date.now()>deadline)throw Error('Preflight/build prerequisite wait expired');const p=read(folder+'/preview/validation.json'),c=read(folder+'/cover-qa/preview/qa.json');let pushed=false;try{const remote=execFileSync('git',['ls-remote','origin','refs/heads/codex/regional-editorial-20261209'],{cwd:repo,encoding:'utf8',timeout:30000}).split(/\s+/)[0];if(/^[a-f0-9]{40}$/.test(remote)){execFileSync('git',['merge-base','--is-ancestor',revision,remote],{cwd:repo,stdio:'pipe'});pushed=true}}catch{}
  if(p.passed&&p.scenes===1718&&c.results.length===240&&c.results.every(r=>r.passed)&&pushed)break;
  state('waiting-for-rendered-preflight-and-pushed-artifact',{previewPassed:p.scenes,previewTotal:1718,coverCases:c.results.length,coverPassed:c.results.filter(r=>r.passed).length,artifactPushed:pushed});await wait(30000);
 }
 if(sha(folder+'/patches.json')!==planSha)throw Error('Publication packet changed');
 state('checking-native-preconditions');await run('scripts/native-unattended-publication.cjs',['check','all'],'release-native-preflight.log');
 let build;
 if(fs.existsSync(folder+'/build-pc.json')&&read(folder+'/build-pc.json').result==='SUCCESS')build=read(folder+'/build-pc.json');
 else{
  if(!fs.existsSync(folder+'/ci-request.json')){const prior=JSON.parse(await run('scripts/ci-regional-editorial.cjs',['pc','status'],'ci-before.log'));if(prior.building)throw Error('An existing isolated CI build is active; inspect before duplicate build');const request=JSON.parse(await run('scripts/ci-regional-editorial.cjs',['pc','build'],'ci-request.log'));save(folder+'/ci-request.json',{...request,expectedBuild:prior.number+1,requestedAt:new Date().toISOString()})}
  const expected=read(folder+'/ci-request.json').expectedBuild;
  for(;;){if(Date.now()>deadline)throw Error('CI deadline exceeded');state('waiting-for-ci',{expectedBuild:expected});const s=JSON.parse(await run('scripts/ci-regional-editorial.cjs',['pc','status'],'ci-status.log'));if(s.number>expected)throw Error('Another build superseded this request');if(s.number===expected&&!s.building){if(s.result!=='SUCCESS')throw Error('CI result '+s.result);build=s;save(folder+'/build-pc.json',s);break}await wait(30000)}
 }
 const built=build.actions?.filter(a=>a.lastBuiltRevision?.SHA1).at(-1)?.lastBuiltRevision.SHA1;if(!/^[a-f0-9]{40}$/.test(built||''))throw Error('Missing immutable CI revision');
 if(built!==revision){execFileSync('git',['merge-base','--is-ancestor',revision,built],{cwd:repo});const changed=execFileSync('git',['diff','--name-only',revision,built],{cwd:repo,encoding:'utf8'}).trim().split('\n').filter(Boolean);if(changed.some(f=>!/^scripts\/|^tests\/|^reports\/regional-editorial-2026-12-09\//.test(f)))throw Error('CI includes unreviewed app/media changes');save(folder+'/ci-operations-only-difference.json',{reviewedAssetsRevision:revision,builtRevision:built,changed})}
 if(!fs.existsSync(folder+'/candidate.json')){state('validating-pc-candidate',{builtRevision:built});await run('scripts/release-unattended-publication.cjs',['candidate',built],'candidate-worker.log')}
 if(!fs.existsSync(folder+'/production.json')){state('promoting-verified-pc',{builtRevision:built});await run('scripts/release-unattended-publication.cjs',['promote',built],'promotion-worker.log')}
 let nativePublished=0;
 for(const chunk of chunks){
  const d=folder+'/chunks/'+chunk.id;
  if(sha(d+'/patches.json')!==chunk.packetSha256)throw Error('Chunk changed '+chunk.id);
  if(!fs.existsSync(d+'/native-verify.json')){
   state('publishing-native-chunk',{chunk:chunk.id,chunkArticles:chunk.articles,nativePublished});
   await run('scripts/native-unattended-publication.cjs',['check',chunk.id],'chunks/'+chunk.id+'/coordinator-check.log');
   if(!fs.existsSync(d+'/native-prepare.json'))await run('scripts/native-unattended-publication.cjs',['prepare',chunk.id],'chunks/'+chunk.id+'/coordinator-prepare.log');
   await run('scripts/native-unattended-publication.cjs',['publish',chunk.id],'chunks/'+chunk.id+'/coordinator-publish.log');
   await run('scripts/native-unattended-publication.cjs',['verify',chunk.id],'chunks/'+chunk.id+'/coordinator-verify.log');
  }
  if(!read(d+'/native-verify.json').some(r=>r.event==='verified'&&r.articles===chunk.articles))throw Error('Native chunk proof incomplete');nativePublished+=chunk.articles;
  if(chunk.id==='01'&&!fs.existsSync(folder+'/pilot-live/accepted.json')){state('waiting-for-pilot-cache',{nativePublished});await wait(59000);await wait(2000);state('checking-pilot-public-pages',{nativePublished});await qa(['--live','--pilot'],'pilot-live-worker.log','pilot-live/validation.json',80);save(folder+'/pilot-live/accepted.json',{acceptedAt:new Date().toISOString(),articles:40,scenes:80})}
 }
 state('verifying-all-native-publications',{nativePublished});await run('scripts/native-unattended-publication.cjs',['verify','all'],'native-verify-all.log');
 state('verifying-runtime-statistics-and-contact',{nativePublished});await run('scripts/release-unattended-publication.cjs',['verify',built],'runtime-after-worker.log');
 state('waiting-for-public-cache',{nativePublished});await wait(59000);await wait(2000);
 state('checking-every-public-article',{nativePublished});await qa(['--live'],'live-worker.log','live/validation.json',1718);
 state('checking-public-home-article-and-search-layouts',{nativePublished});try{await run('scripts/qa-unattended-source-covers.mjs',['--full','--live'],'live-cover-worker.log')}catch{await run('scripts/qa-unattended-source-covers.mjs',['--full','--live','--retry'],'live-cover-retry-worker.log')}
 const cover=read(folder+'/cover-qa/live/qa.json');if(cover.results.length!==240||cover.results.some(r=>!r.passed))throw Error('Public design/search checks incomplete');
 const acceptance={passed:true,acceptedAt:new Date().toISOString(),articles:859,ids:read(folder+'/patches.json').patches.map(p=>p.id),nativePublished:859,publicScenes:1718,homeArticleSearchCases:240,sourceImagePositions:2739,existingAnchors:1845,immutablePcRevision:built,images:read(folder+'/production.json').after,planSha256:planSha,userAuthorizedPublication:true,machineReviewedCandidates:true,humanReviewedEveryArticle:false,databaseRollbackAuthorized:false,preferredVerifiedRecoveryImage:'46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:'+built};save(folder+'/public-acceptance.json',acceptance);save('reports/regional-editorial-2026-12-09/unattended-publication-acceptance.json',acceptance);
 await run('scripts/report-regional-editorial.cjs',[],'total-report.log');await run('scripts/report-local-editorial.cjs',[],'model-report.log');state('completed',{newPubliclyAccepted:859,cumulativePublished:read('E:/brazil_site_group/reports/regional-editorial-2026-12-09/tracking.json').published,builtRevision:built});
 }catch(e){state('blocked',{error:e.message,preserveAlreadyPublishedData:true});console.error(e.message);process.exitCode=1}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)}})();
