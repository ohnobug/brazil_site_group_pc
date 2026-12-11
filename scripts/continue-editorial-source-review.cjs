// Queue the next source-grounded pass behind the existing LAN-model worker.
// This process has no Native/CMS publisher and cannot publish articles.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn,spawnSync}=require('child_process');
const {root,read,save,config}=require('./local-editorial-client.cjs');
const repo=path.resolve(__dirname,'..'),folder=root+'/official-source-upgrade-20261211',lock=root+'/source-review-followup.lock',stateFile=root+'/source-review-followup.json';
const upstream=JSON.parse(fs.readFileSync(root+'/review-resume-20261211.json','utf8').replace(/^\uFEFF/,''));
const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
if(fs.existsSync(lock)){const prior=read(lock);if(alive(prior.pid))throw Error('A source-review follow-up is already running');save(folder+'/stale-followup-lock-'+Date.now()+'.json',prior);fs.unlinkSync(lock);}
const startedAt=new Date().toISOString(),initial=read(folder+'/review-targets.json');
save(lock,{pid:process.pid,startedAt,upstreamPid:upstream.pid});
const baseState={pid:process.pid,startedAt,upstreamPid:upstream.pid,sourceCards:initial.sourceCards,plannedTargets:initial.ids.length,concurrency:6,publicationEnabled:false};
let lastStatus=null;
const status=(value,extra={})=>{save(stateFile,{...baseState,status:value,updatedAt:new Date().toISOString(),...extra});if(lastStatus!==value){console.log(JSON.stringify({status:value,...extra}));lastStatus=value;}};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const refreshReport=()=>{const result=spawnSync(process.execPath,[path.join(__dirname,'report-local-editorial.cjs')],{cwd:repo,windowsHide:true,encoding:'utf8',timeout:60000});if(result.status!==0)console.error('Progress report refresh failed; review results remain in their source files.');};
(async()=>{try{
 const deadline=Date.now()+6*60*60*1000;
 for(;;){
  if(Date.now()>deadline)throw Error('Upstream/model readiness wait exceeded six hours');
  const current=fs.existsSync(root+'/review.lock')?read(root+'/review.lock'):null;
  if(alive(upstream.pid)||(current&&alive(current.pid))){status('waiting-for-upstream');await wait(15000);continue;}
  if(current){save(folder+'/finished-review-lock-'+Date.now()+'.json',current);fs.unlinkSync(root+'/review.lock');}
  try{const response=await fetch(config.base+'/health',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Model not ready');}catch{status('waiting-for-model');await wait(15000);continue;}
  break;
 }
 const evidence=read(path.join(repo,'reports/regional-editorial-2026-12-09/official-facts-upgrade-20261211.json'));
 const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'editorial-primary-facts-20261211.json'))).digest('hex');
 if(actual!==evidence.cardSha256)throw Error('Verified source-card revision changed; inspect before refreshing drafts');
 const published=new Set(read('E:/brazil_site_group/reports/regional-editorial-2026-12-09/tracking.json').records.filter(p=>p.status==='published').map(p=>p.id));
 const priorRows=fs.readFileSync(upstream.stdout,'utf8').split('\n').flatMap(line=>{try{return[JSON.parse(line)]}catch{return[]}});
 const retries=priorRows.filter(r=>r.reviewError).map(r=>r.reviewError),ids=[...new Set([...initial.ids,...retries])].filter(id=>!published.has(id));
 const targetFile=folder+'/ready-review-targets.json';save(targetFile,{createdAt:new Date().toISOString(),ids,sourceCards:initial.sourceCards,retriesFromPreviousPass:retries,publicationEnabled:false});
 if(!ids.length){status('completed',{targetCount:0});return;}
 save(folder+'/upstream-worker-state.json',upstream);if(fs.existsSync(root+'/review-run.json'))save(folder+'/upstream-review-run.json',read(root+'/review-run.json'));
 const stamp=new Date().toISOString().replace(/[-:.]/g,''),out=root+'/review-source-refresh-'+stamp+'.log',err=root+'/review-source-refresh-'+stamp+'.err.log',outFd=fs.openSync(out,'wx'),errFd=fs.openSync(err,'wx');
 const child=spawn(process.execPath,[path.join(__dirname,'review-local-editorial.cjs'),'--ids-file='+targetFile,'--recheck-existing','--fresh-facts','--retry-held'],{cwd:repo,env:{...process.env,LOCAL_REVIEW_CONCURRENCY:'6'},windowsHide:true,stdio:['ignore',outFd,errFd]});
 const ended=new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>resolve({code,signal}));});fs.closeSync(outFd);fs.closeSync(errFd);
 save(root+'/review-resume-20261211.json',{pid:child.pid,concurrency:6,reviewPromptVersion:5,phase:'primary-source-refresh-p5',startedAt:new Date().toISOString(),stdout:out,stderr:err,targets:ids.length,scope:'Source-refresh and model recheck only; supervising review required before any publication'});
 status('running',{childPid:child.pid,targetCount:ids.length,stdout:out,stderr:err});
 refreshReport();
 const result=await ended;const observed=fs.existsSync(root+'/review-run.json')?read(root+'/review-run.json'):null,run=observed?.reviewPromptVersion===5&&observed.refreshSources&&observed.scopedIds===ids.length?observed:null;save(folder+'/source-refresh-review-run.json',{...result,run});
 status(result.code===0?'completed':'failed',{childPid:child.pid,targetCount:ids.length,...result,stdout:out,stderr:err});
 refreshReport();
 }catch(e){status('failed',{error:e.message});console.error(e.message);process.exitCode=1;}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock);}
})();
