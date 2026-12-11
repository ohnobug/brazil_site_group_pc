import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {reviewModeFromArgs,applyReviewMode,reviewIssues,validateEvidenceLedger,minimumCoverageWords}=require('../scripts/editorial-review-policy.cjs');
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
test('only description review permits an empty evidence ledger',()=>{
 assert.doesNotThrow(()=>validateEvidenceLedger({claims:[]},{reviewMode:'description'}));
 assert.throws(()=>validateEvidenceLedger({claims:[]},{reviewMode:'grounded'}),/No reviewable claim evidence/);
 assert.throws(()=>validateEvidenceLedger({claims:[]},{}),/No reviewable claim evidence/);
 assert.doesNotThrow(()=>validateEvidenceLedger({claims:[{sentence:'Existing evidence'}]},{}));
});
test('description coverage follows the actual source while legacy review keeps its existing floor',()=>{
 assert.equal(minimumCoverageWords(186,850,'description'),186);
 assert.equal(minimumCoverageWords(186,850,'grounded'),680);
 assert.equal(minimumCoverageWords(1200,850,'description'),1200);
 assert.equal(minimumCoverageWords(1200,850,'grounded'),1200);
 assert.throws(()=>minimumCoverageWords(NaN,850,'description'),/Invalid source/);
});
