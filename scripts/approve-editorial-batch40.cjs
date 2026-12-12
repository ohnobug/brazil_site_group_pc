const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs'),capture=require('./editorial-captured-content.cjs');
const folder=root+'/batches/40',hash=b=>crypto.createHash('sha256').update(b).digest('hex'),records=[],observations=read(folder+'/source-image-observations.json').observations;
if(read(root+'/batches/39/release-worker.json').stage!=='completed')throw Error('Finish preceding acceptance first');
const comparisonLabels={
 'en-PH':{comparison:'Different source illustration'},
 'bn-BD':{comparison:'ভিন্ন উৎসচিত্র'},
 'pt-BR':{comparison:'Outra imagem da fonte'},
 'id':{comparison:'Ilustrasi sumber berbeda'}
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),prior=read(folder+'/review-inputs/'+id+'.json'),draft=structuredClone(prior.draft||prior.data),images=observations.filter(x=>x.id===id).sort((a,b)=>a.index-b.index);
 if(source.sha256!==frozen.sha256||source.extractionVersion!==2||source.images.length!==input.images.length||images.length!==source.images.length||!images.every(x=>x.rootVisuallyInspected&&x.originalMarksPreserved))throw Error('Full source or visual inventory differs');
 for(const im of images){const sourceUrl=new URL(source.images[im.index].src,input.sourceUrl),local=path.resolve('E:/brazil_site_group/competitor-mirrors/2026-12-04',sourceUrl.hostname+sourceUrl.pathname);if(hash(fs.readFileSync(local))!==im.sourceSha256||hash(fs.readFileSync('public'+input.images[im.index].src))!==im.sourceSha256||input.images[im.index].src!==im.sourceImage)throw Error('Exact source bytes differ')}
 require('./editorial-batch40-corrections.cjs')({input,draft});
 input.minWords=Math.max(input.minWords,source.words);const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const artwork=images.map(im=>{const mismatch=false;return{role:im.index===0?'cover':'archive',index:im.index===0?null:im.index,originalInputIndex:im.index,src:im.sourceImage,visibleTitle:mismatch?'Bikini Paradise':im.visibleTitle,labelKey:mismatch?'comparison':'archive',layout:'source-large',caption:im.caption,...(mismatch?{localeOverrides:comparisonLabels}:{})}});
 save(folder+'/approved/'+id+'.json',{draft,checks,artwork,reviewMode:'description',reviewStatus:'Codex-approved-full-source-text-and-inspected-art',reviewedAt:new Date().toISOString(),archiveSha256:source.sha256,sourceExtractionVersion:2,minimumFullSourceWords:input.minWords,reviewNotes:'Four complete captures and English drafts read, plus all four distinct original images viewed. Seven exact source positions retained, including three repeated posters. Corrected source versus studio claims, additive multipliers and evaluation inference, volatility/frequency, ranking and popularity assertions, RTP and maximum interpretation. Restored Fortune Tiger FAQ and verdict details. Existing supplied feature excerpts retained; source marks preserved; no model approval or publication.'});
 records.push({id,domain:input.domain,path:input.path,language:input.language,bodySha256:checks.bodySha256,words:checks.words,minimumSourceWords:input.minWords,sourceExtractionVersion:2,sourceImagePositions:images.length});
}
if(records.length!==4||observations.length!==7||new Set(observations.map(x=>x.sourceSha256)).size!==4)throw Error('Incomplete seven-article/nine-position packet');
save(folder+'/approvals.json',{reviewedAt:new Date().toISOString(),reviewer:'Codex',automatedModelApproval:false,approvedDirectory:folder+'/approved',records});
save('reports/regional-editorial-2026-12-09/batch40-approved.json',read(folder+'/approvals.json'));
save('reports/regional-editorial-2026-12-09/batch40-image-review.json',{observations});
console.log(JSON.stringify({approved:records.length,sourceImagePositions:7,distinctSourceImages:4,words:records.map(x=>({id:x.id,words:x.words,min:x.minimumSourceWords})),published:0}));
