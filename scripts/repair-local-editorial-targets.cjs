const fs=require('fs'),{root,read,save,complete}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs');
const jobs=read(process.argv[2]||root+'/codex-defects.json').jobs;
let cursor=0;
(async()=>{await Promise.all(Array.from({length:2},async()=>{for(;;){const job=jobs[cursor++];if(!job)return;try{
 const input=read(root+'/inputs/'+job.id+'.json'),task=makeTask(input),previous=read(root+'/reviewed-drafts/'+job.id+'.json');
 const result=await complete([{role:'system',content:task.instructions+' This revision was requested by the supervising editor. Correct every listed defect. Keep enough meaningful content to match the source; no unsupported popularity, release dates, or invented technical details. Return the complete structured article.'},{role:'user',content:JSON.stringify({task:task.payload,previousDraft:previous.draft,editorDefects:job.defects,minimumWords:input.minWords,targetWords:input.targetWords})}],input.language==='bn-BD'?9500:6000);
 save(root+'/codex-repairs/'+job.id+'.json',{...result,defects:job.defects,sourceSha256:input.bodySha256,reviewStatus:'pending-Codex-review'});
 const checks=validate(input,result.data,task.payload);
 save(root+'/codex-repairs/'+job.id+'.checks.json',checks);
 console.log(JSON.stringify({repaired:job.id,words:checks.words,humanApprovalRequired:true}));
 }catch(e){save(root+'/codex-repairs/'+job.id+'.error.json',{error:e.message});console.log(JSON.stringify({id:job.id,error:e.message}));}}}));})().catch(e=>{console.error(e);process.exitCode=1});
