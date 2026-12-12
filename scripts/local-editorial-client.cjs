const fs=require('node:fs'),path=require('node:path');
const root='E:/brazil_site_group/reports/local-model-editorial-2026-12-09';fs.mkdirSync(root,{recursive:true});
const config={base:'http://192.168.204.206:30000',model:'Qwen4-35B-A3B'};
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const save=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data,null,2));for(let attempt=0;;attempt++){try{fs.renameSync(tmp,file);return}catch(error){if(process.platform!=='win32'||!['EPERM','EBUSY','EACCES'].includes(error.code)||attempt>=24)throw error;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,Math.min(250,50*(attempt+1)));}}};
async function complete(messages,maxTokens=3000){
 const started=Date.now();const response=await fetch(config.base+'/v1/chat/completions',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:config.model,messages,temperature:0.2,max_tokens:maxTokens,response_format:{type:'json_object'},chat_template_kwargs:{enable_thinking:false}}),signal:AbortSignal.timeout(600000)});
 const raw=await response.text();if(raw.length>1500000)throw Error('Oversized model response');let body;try{body=JSON.parse(raw);}catch{throw Error('Invalid API JSON');}if(!response.ok)throw Error('Model HTTP '+response.status+': '+JSON.stringify(body.error||body.detail).slice(0,400));const answer=body.choices?.[0];if(answer?.finish_reason!=='stop'){save(root+'/incomplete/'+Date.now()+'-'+process.pid+'.json',{model:config.model,usage:body.usage,answer,reviewStatus:'incomplete-never-publish'});throw Error('Incomplete completion: '+answer?.finish_reason);}let data;try{data=JSON.parse(answer.message.content);}catch{throw Error('Invalid structured model answer');}return {data,usage:body.usage,seconds:(Date.now()-started)/1000,model:config.model};
}
module.exports={root,config,read,save,complete};
