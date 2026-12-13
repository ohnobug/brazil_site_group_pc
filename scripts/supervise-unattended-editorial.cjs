// Continue unresolved source-based work, with explicit blocked states instead of silent completion.
const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const {root,read,save}=require('./local-editorial-client.cjs');
const folder=root+'/unattended-source-editorial-supervisor-20261213',lock=folder+'/worker.lock';
const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}};
if(fs.existsSync(lock)){const old=read(lock);if(alive(old.pid))throw Error('Existing supervisor running');save(folder+'/stale-lock-'+Date.now()+'.json',old);fs.unlinkSync(lock)}
const startedAt=new Date().toISOString();save(lock,{pid:process.pid,startedAt});
const startRound=Number(process.argv.find(a=>a.startsWith('--from-round='))?.split('=')[1]||1);
if(!Number.isInteger(startRound)||startRound<1||startRound>8)throw Error('Invalid explicitly resumed round');
const roundFolder=n=>root+'/unattended-source-editorial-repair-20261213'+(n>1?'-round'+n:'');
const wait=()=>new Promise(r=>setTimeout(r,15000));
const history=fs.existsSync(folder+'/history.json')?read(folder+'/history.json').rounds:[];
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function state(phase,extra={}){const s={pid:process.pid,startedAt,updatedAt:new Date().toISOString(),phase,rounds:history,concurrency:6,maxRounds:8,stallLimit:2,automaticPublication:false,...extra};save(folder+'/status.json',s);fs.writeFileSync(folder+'/index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="30"><title>内网模型自动接续</title><style>body{font:16px/1.7 system-ui;max-width:1000px;margin:40px auto;padding:20px}pre{white-space:pre-wrap;background:#eef2f6;padding:20px}</style><h1>内网模型自动接续</h1><p>首轮518篇模型通过稿保留。每轮只处理上一轮仍有问题的文章，最多6路并发；通过数不代表发布数。</p><p>连续两轮没有新增通过，或达到8轮，会明确标为阻塞；全部通过才标为完成。不会用无效循环保持显卡占用。</p><p><a href="status.json">状态</a> · <a href="history.json">逐轮记录</a></p><pre>'+esc(JSON.stringify(s,null,2))+'</pre>')}
(async()=>{try{
 let stalled=0;
 for(let n=startRound;n<=8;n++){
  const d=roundFolder(n);
  if(fs.existsSync(folder+'/STOP.json')){state('paused-by-stop-file',{currentRound:n});return}
  let s=fs.existsSync(d+'/status.json')?read(d+'/status.json'):null;
  if(!s||(!['completed','paused','failed'].includes(s.phase)&&!alive(s.pid))){
   if(n===1)throw Error('Initial repair worker missing; inspect before resuming');
   if(fs.existsSync(d+'/worker.lock')&&alive(read(d+'/worker.lock').pid))throw Error('Unexpected active repair lock');
   fs.mkdirSync(d,{recursive:true});
   const child=spawn(process.execPath,[path.join(__dirname,'run-unattended-editorial.cjs'),'--repair-round='+n],{cwd:path.resolve(__dirname,'..'),windowsHide:true,detached:true,stdio:['ignore',fs.openSync(d+'/stdout.log','a'),fs.openSync(d+'/stderr.log','a')]});child.unref();state('starting-next-repair-round',{currentRound:n,workerPid:child.pid});
   for(let tries=0;tries<4;tries++){await wait();s=fs.existsSync(d+'/status.json')?read(d+'/status.json'):null;if(s?.pid===child.pid)break;if(!alive(child.pid))throw Error('Next repair worker exited before status was recorded')}
   if(!s||s.pid!==child.pid)throw Error('Next worker startup could not be verified');
  }
  for(;;){
   s=read(d+'/status.json');
   if(fs.existsSync(folder+'/STOP.json')){save(d+'/STOP.json',{at:new Date().toISOString(),source:'supervisor-stop'});state('paused-by-stop-file',{currentRound:n,inFlightMayFinish:true});return}
   state('monitoring-active-repair-round',{currentRound:n,active:0,workerActive:s.active,roundDone:s.done,roundHeld:s.held,remaining:s.remaining,workerPid:s.pid,roundReport:d+'/index.html'});
   if(['completed','failed','paused'].includes(s.phase)&&!s.active&&!fs.existsSync(d+'/worker.lock'))break;
   if(!alive(s.pid))throw Error('Repair worker stopped unexpectedly in round '+n);
   await wait();
  }
  if(s.phase!=='completed'){state('blocked-worker-'+s.phase,{currentRound:n,error:s.error||'Worker paused; no automatic resume against a stop request'});return}
  const records=read(d+'/results.json').records,passed=records.filter(r=>r.status==='machine-candidate').length,held=records.filter(r=>r.status==='held').length;
  if(records.length!==s.total||passed!==s.done||held!==s.held)throw Error('Round result counts differ');
  if(!history.some(h=>h.round===n))history.push({round:n,total:s.total,passed,held,completedAt:s.updatedAt,report:d+'/index.html'});
  save(folder+'/history.json',{rounds:history});
  if(!held){state('completed-all-assigned-machine-candidates',{remaining:0,machinePassedAcrossRepairs:history.reduce((a,h)=>a+h.passed,0)});return}
  stalled=passed===0?stalled+1:0;
  if(stalled>=2){state('blocked-no-improvement',{currentRound:n,remaining:held,reason:'Two consecutive targeted repair rounds produced no newly passing candidate; original prose and issues preserved.'});return}
  state('continuing-held-only',{completedRound:n,remaining:held});
 }
 state('blocked-round-limit',{remaining:history.at(-1)?.held,reason:'Eight finite repair rounds reached; unresolved source/description issues retained, not reported as completion.'});
}catch(e){state('blocked-supervisor-error',{error:e.message});console.error(e.message);process.exitCode=1}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)}})();
