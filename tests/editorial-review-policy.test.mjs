import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {reviewModeFromArgs,applyReviewMode,reviewIssues}=require('../scripts/editorial-review-policy.cjs');
const {validate}=require('../scripts/draft-local-editorial.cjs');
test('review mode is explicit and unknown modes fail closed',()=>{
 assert.equal(reviewModeFromArgs([]),'grounded');
 assert.equal(reviewModeFromArgs(['--review-mode=description']),'description');
 assert.throws(()=>reviewModeFromArgs(['--review-mode=unchecked']),/Unknown/);
});
test('description review has no official-card numeric gate and retains misleading-link checks',()=>{
 const input={kind:'game'},payload={approvedFacts:[]},draft={title:'Game description',summary:'Source context',bodyHtml:'<p>RTP 96.48%</p><a href="/payments/example">Deposit</a>'};
 assert.ok(reviewIssues(input,draft,payload).some(i=>i.type==='unverified-game-parameter'));
 const issues=reviewIssues(input,draft,payload,'description');
 assert.ok(!issues.some(i=>i.type==='unverified-game-parameter'));
 assert.ok(issues.some(i=>i.type==='misleading-internal-link'));
});
test('description instructions replace the evidence-ledger requirement while retaining context',()=>{
 const task={instructions:'Old formal evidence policy',payload:{sourceHtml:'<p>Source</p>',approvedFacts:[{text:'Existing note'}]}},input={language:'bn-BD',targetWords:900,minWords:720};
 const result=applyReviewMode(task,input,'description');
 assert.equal(result.payload.reviewMode,'description');assert.equal(result.payload.evidenceLedgerRequired,false);
 assert.equal(result.payload.sourceHtml,task.payload.sourceHtml);assert.equal(result.payload.approvedFacts,task.payload.approvedFacts);
 assert.notEqual(result.instructions,task.instructions);assert.equal(applyReviewMode(task,input,'grounded'),task);
});
test('description validation permits empty evidence arrays but retains source-sized structure and image checks',()=>{
 const input={id:'region_art_fixture',language:'en-PH',minWords:8};
 const draft={articleId:input.id,language:input.language,title:'Clear description',summary:'An introduction',bodyHtml:'<h2>Overview</h2><p>This is a readable introduction with useful source context.</p><h2>Details</h2><p>These details explain the subject.</p><h2>Questions</h2><p>Read the description carefully.</p>',claims:[],omittedClaims:[],editorNotes:[]};
 const payload={reviewMode:'description',requiredImageMarkers:[],permittedLinks:[]};
 assert.ok(validate(input,structuredClone(draft),payload).words>=8);
 assert.throws(()=>validate(input,structuredClone(draft),{...payload,reviewMode:'grounded'}),/No reviewable claim evidence/);
 assert.throws(()=>validate(input,structuredClone(draft),{...payload,requiredImageMarkers:['[[IMAGE:0]]']}),/image marker/);
 assert.throws(()=>validate({...input,minWords:999},structuredClone(draft),payload),/shorter than source/);
});
