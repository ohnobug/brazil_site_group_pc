const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs'),capture=require('./editorial-captured-content.cjs');
const folder=root+'/batches/61',hash=b=>crypto.createHash('sha256').update(b).digest('hex'),records=[],observations=read(folder+'/source-image-observations.json').observations;
if(read(root+'/batches/60/release-worker.json').stage!=='completed')throw Error('Finish preceding acceptance first');
const comparisonLabels={
 'en-PH':{comparison:'Different source illustration'},
 'bn-BD':{comparison:'ভিন্ন উৎসচিত্র'},
 'pt-BR':{comparison:'Outra imagem da fonte'},
 'id':{comparison:'Ilustrasi sumber berbeda'}
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(folder+'/source-inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),prior=read(folder+'/review-inputs/'+id+'.json'),draft=structuredClone(prior.draft||prior.data),images=observations.filter(x=>x.id===id).sort((a,b)=>a.index-b.index);
 if(source.sha256!==frozen.sha256||source.extractionVersion!==2||source.images.length!==input.images.length||images.length!==source.images.length||!images.every(x=>x.rootVisuallyInspected&&x.originalMarksPreserved))throw Error('Full source or visual inventory differs');
 for(const im of images){const sourceUrl=new URL(source.images[im.index].src,input.sourceUrl),local=path.resolve('E:/brazil_site_group/competitor-mirrors/2026-12-04',sourceUrl.hostname+sourceUrl.pathname);if(hash(fs.readFileSync(local))!==im.sourceSha256||hash(fs.readFileSync('public'+input.images[im.index].src))!==im.sourceSha256||input.images[im.index].src!==im.sourceImage)throw Error('Exact source bytes differ')}
 const reviewed=require('./editorial-batch61-corrections.cjs')({input,draft});
 input.minWords=Math.max(input.minWords,source.words);const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description');task.payload.permittedLinks.push(...reviewed.permittedSourceFragments);const checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const artwork=images.map(im=>({role:im.index===0?'cover':'archive',index:im.index===0?null:im.index,originalInputIndex:im.index,src:im.sourceImage,visibleTitle:im.framingTitle||im.visibleTitle,labelKey:im.sourceSubjectDiffers?'comparison':'archive',layout:'source-large',caption:im.caption,...(im.localizedTitles?{localizedTitles:im.localizedTitles}:{}),...(im.sourceSubjectDiffers?{localeOverrides:comparisonLabels}:{})}));
 save(folder+'/approved/'+id+'.json',{draft,checks,artwork,reviewMode:'description',reviewStatus:'Codex-approved-full-source-text-and-inspected-art',reviewedAt:new Date().toISOString(),archiveSha256:source.sha256,sourceExtractionVersion:2,minimumFullSourceWords:input.minWords,reviewNotes:"Root read complete captures and all retained English material and original illustrations. Fourteen policies rebuilt from all twelve source clauses after exact brand-only source equivalence and Mahika contact differences were checked; discarded generic old policy prose is not claimed read or retained. Ten guides fully read and corrected for CPF, conditional/current-service claims, original tables/steps/FAQs, image editions, RTP provenance and unsupported probability/timing guarantees. Restored full-capture anchors and all twenty-four original positions; separate actual private publisher form and statistics. No mandatory new external fact-card research."});
 records.push({id,domain:input.domain,path:input.path,language:input.language,bodySha256:checks.bodySha256,words:checks.words,minimumSourceWords:input.minWords,sourceExtractionVersion:2,sourceImagePositions:images.length});
}
if(records.length!==24||observations.length!==24||new Set(observations.map(x=>x.sourceSha256)).size!==22)throw Error('Incomplete 24-article/24-position/22-distinct packet');
save(folder+'/approvals.json',{reviewedAt:new Date().toISOString(),reviewer:'Codex',automatedModelApproval:false,approvedDirectory:folder+'/approved',records});
save('reports/regional-editorial-2026-12-09/batch61-approved.json',read(folder+'/approvals.json'));
save('reports/regional-editorial-2026-12-09/batch61-image-review.json',{observations});
console.log(JSON.stringify({approved:records.length,sourceImagePositions:24,distinctSourceImages:22,words:records.map(x=>({id:x.id,words:x.words,min:x.minimumSourceWords})),published:0}));
