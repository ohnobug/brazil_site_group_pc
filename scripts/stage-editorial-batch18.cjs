const fs=require('fs'),{root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/18',records=[],pending=[];
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),long=input.minWords>=1500;
 if(long&&input.domain!=='bongoslots.com'){pending.push(id);continue;}
 const source=long?folder+'/coverage-repaired/'+id+'.json':folder+'/review-inputs/'+id+'.json',record=read(source),draft=structuredClone(long?record.data:record.draft);
 const replace=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Reviewed passage changed '+input.domain+' '+a);draft.bodyHtml=draft.bodyHtml.replace(a,b);};
 require('./'+(long?'editorial-batch18-long-corrections.cjs':'editorial-batch18-corrections.cjs'))({input,draft,replace});draft.claims=[];
 const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 save(folder+'/supervisor-reviewed-texts/'+id+'.json',{draft,checks,reviewMode:'description',reviewer:'Codex',reviewedAt:new Date().toISOString(),sourceRecord:source,archiveSha256:long?read(folder+'/full-source-reference.json').sha256:null,reviewStatus:'text-reviewed-not-native-published'});records.push({id,domain:input.domain,words:checks.words,minimumSourceWords:read(root+'/inputs/'+id+'.json').minWords,bodySha256:checks.bodySha256});
}
save(folder+'/supervising-progress.json',{updatedAt:new Date().toISOString(),textReviewed:records.length,records,pendingFullRead:pending,published:0});console.log(JSON.stringify({textReviewed:records.length,pending:pending.length,records,published:0}));
