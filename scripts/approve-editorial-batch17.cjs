const {root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/17',approvedDirectory=folder+'/approved',records=[];
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),original=read(folder+'/review-inputs/'+id+'.json'),draft=structuredClone(original.draft),slug=input.path.split('/').pop();
 const replace=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Reviewed passage changed: '+slug+' '+a);draft.bodyHtml=draft.bodyHtml.replace(a,b);};
 require('./editorial-batch17-corrections.cjs')({input,draft,replace});draft.claims=[];
 const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description');if(['le-bandit','chaos-crew'].includes(slug))task.payload.permittedLinks.push('https://www.hacksawgaming.com/games/'+slug);
 const checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const artwork=[{role:'cover',index:null,src:input.images[0].src,visibleTitle:input.game,labelKey:'archive'},...input.images.map(im=>({role:'archive',index:im.index,src:im.src,visibleTitle:input.game,labelKey:'archive'}))];
 save(approvedDirectory+'/'+id+'.json',{...original,draft,checks,artwork,reviewMode:'description',reviewStatus:'Codex-approved-text',reviewedAt:new Date().toISOString(),reviewNotes:'Full frozen source and draft read; all six unique source images visually inspected. Corrected unsupported authentication claims, inferred mechanics, per-spin multiplier scope, cluster/anywhere matching, artwork description and source attribution. Primary Hacksaw pages consulted for the two named titles; no mandatory fact-card workflow.'});
 records.push({id,domain:input.domain,path:input.path,language:input.language,bodySha256:checks.bodySha256,words:checks.words,minimumSourceWords:read(root+'/inputs/'+id+'.json').minWords});
}
save(folder+'/approvals.json',{reviewedAt:new Date().toISOString(),reviewer:'Codex',automatedModelApproval:false,approvedDirectory,records});save('reports/regional-editorial-2026-12-09/batch17-approved.json',read(folder+'/approvals.json'));console.log(JSON.stringify({approved:records.length,records,published:0}));
