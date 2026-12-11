// One dependent follow-up, not a publisher: wait for the current reviewer,
// then check its unfinished drafts against the actual source coverage.
const fs=require('fs'),path=require('path'),{spawn,spawnSync}=require('child_process');
const {root,read,save,config}=require('./local-editorial-client.cjs');
const repo=path.resolve(__dirname,'..'),folder=root+'/description-coverage-20261211',lock=root+'/description-coverage-followup.lock',stateFile=root+'/description-coverage-followup.json';
const upstream=read(root+'/review-resume-20261211.json'),initial=read(root+'/description-review-20261211/targets.json');
const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}};
if(fs.existsSync(lock)){const previous=read(lock);if(alive(previous.pid))throw Error('Coverage follow-up is already active');save(folder+'/stale-lock-'+Date.now()+'.json',previous);fs.unlinkSync(lock);}
const startedAt=new Date().toISOString(),base={pid:process.pid,startedAt,upstreamPid:upstream.pid,reviewMode:'description',minimumCoverage:'actual source',concurrency:6,publicationEnabled:false};
save(lock,base);let lastStatus=null;
const status=(value,extra={})=>{save(stateFile,{...base,status:value,updatedAt:new Date().toISOString(),...extra});if(value!==lastStatus){console.log(JSON.stringify({status:value,...extra}));lastStatus=value}};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const report=()=>{const r=spawnSync(process.execPath,[path.join(__dirname,'report-local-editorial.cjs')],{cwd:repo,windowsHide:true,encoding:'utf8',timeout:60000});if(r.status!==0)console.error('Progress report refresh failed; source outputs are retained')};
(async()=>{try{
 const deadline=Date.now()+6*60*60*1000;
 for(;;){
  if(Date.now()>deadline)throw Error('Readiness wait exceeded six hours');
  const current=fs.existsSync(root+'/review.lock')?read(root+'/review.lock'):null;
  if(alive(upstream.pid)||(current&&alive(current.pid))){status('waiting-for-upstream');await wait(15000);continue}
  if(current){save(folder+'/finished-lock-'+Date.now()+'.json',current);fs.unlinkSync(root+'/review.lock')}
  try{const r=await fetch(config.base+'/health',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Model not ready')}catch{status('waiting-for-model');await wait(15000);continue}
  break;
 }
 const published=new Set(read('E:/brazil_site_group/reports/regional-editorial-2026-12-09/tracking.json').records.filter(r=>r.status==='published').map(r=>r.id));
 const ids=initial.ids.filter(id=>{if(published.has(id)||fs.existsSync(root+'/codex-approved/'+id+'.json'))return false;const file=root+'/reviewed-drafts/'+id+'.json',d=fs.existsSync(file)?read(file):null;return d?.reviewStatus!=='pending-Codex-review'});
 const targetFile=folder+'/targets.json';save(targetFile,{createdAt:new Date().toISOString(),ids,reviewMode:'description',minimumCoverage:'actual source',publicationEnabled:false});
 save(folder+'/previous-worker.json',upstream);if(fs.existsSync(root+'/review-run.json'))save(folder+'/previous-review-run.json',read(root+'/review-run.json'));
 if(!ids.length){status('completed',{targetCount:0});report();return}
 const stamp=new Date().toISOString().replace(/[-:.]/g,''),out=root+'/review-source-coverage-'+stamp+'.log',err=root+'/review-source-coverage-'+stamp+'.err.log',outFd=fs.openSync(out,'wx'),errFd=fs.openSync(err,'wx');
 const child=spawn(process.execPath,[path.join(__dirname,'review-local-editorial.cjs'),'--ids-file='+targetFile,'--review-mode=description','--recheck-existing','--retry-held'],{cwd:repo,env:{...process.env,LOCAL_REVIEW_CONCURRENCY:'6'},windowsHide:true,stdio:['ignore',outFd,errFd]});
 const ended=new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>resolve({code,signal}))});fs.closeSync(outFd);fs.closeSync(errFd);
 save(root+'/review-resume-20261211.json',{pid:child.pid,startedAt:new Date().toISOString(),concurrency:6,reviewPromptVersion:7,reviewMode:'description',phase:'source-sized-description-review-p7',stdout:out,stderr:err,targets:ids.length,scope:'Actual source coverage and sound descriptions; no formal fact-card gate, no automatic publication'});
 status('running',{childPid:child.pid,targetCount:ids.length,stdout:out,stderr:err});report();
 const result=await ended,observed=fs.existsSync(root+'/review-run.json')?read(root+'/review-run.json'):null;
 const run=observed?.reviewPromptVersion===7&&observed.reviewMode==='description'&&observed.scopedIds===ids.length?observed:null;
 save(folder+'/review-run.json',{...result,run});status(result.code===0?'completed':'failed',{childPid:child.pid,targetCount:ids.length,...result,stdout:out,stderr:err});report();
 }catch(e){status('failed',{error:e.message});console.error(e.message);process.exitCode=1}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)}
})();
