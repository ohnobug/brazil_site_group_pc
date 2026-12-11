import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {parseReviewSelection}=createRequire(import.meta.url)('../scripts/local-editorial-targets.cjs');
test('existing-draft rechecks cannot silently expand to the whole queue',()=>{
 for(const args of [['--recheck-existing'],['--fresh-facts']])assert.throws(()=>parseReviewSelection(args,()=>{throw Error('Should not read')}),/explicit ids file/);
});
test('a scoped source refresh deduplicates ids and keeps both opt-in flags',()=>{
 const r=parseReviewSelection(['--ids-file=selected.json','--recheck-existing','--fresh-facts'],()=>({ids:['region_art_alpha_abc','region_art_alpha_abc','region_art_beta_def']}));
 assert.deepEqual([...r.targetIds],['region_art_alpha_abc','region_art_beta_def']);assert.equal(r.recheckExisting,true);assert.equal(r.refreshSources,true);
});
test('review selectors reject unrelated ids and path traversal',()=>{
 for(const id of ['other_site_article','../../review.lock','region_art_alpha/secret'])assert.throws(()=>parseReviewSelection(['--ids-file=selected.json'],()=>({ids:[id]})),/Invalid scoped/);
});
test('ordinary queue review retains its previous bounded defaults',()=>{
 assert.deepEqual(parseReviewSelection([],()=>{throw Error('Unexpected file read')}),{targetIds:null,recheckExisting:false,refreshSources:false});
});
