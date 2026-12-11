const fs=require('fs');
const {root,read,save,complete}=require('./local-editorial-client.cjs');
const {makeTask,validate}=require('./draft-local-editorial.cjs');
const {groundingIssues}=require('./local-editorial-guards.cjs');
const folder=root+'/batches/09',lock=folder+'/repair.lock';
const jobs=[
 {id:'region_art_alonslots_7fa01303fcbeb3',defects:[
  'Artwork is an archived dragon/koi illustration without a printed game title. Do not call it the live screen, authenticate an edition from it or claim decorative koi are exact playable symbol assets.',
  'Keep the documented matching Koi pair/free-spin/doubled-wins condition and three Bonus symbols/Bonus mode separate. Do not call the Bonus entry nonrandom or invent a wheel/selection UI or internal processing order.',
  'Remove assertions that every spin is independent or that autoplay only changes speed: the supplied facts do not establish them. Avoid unverified UI controls, actual player sessions and provider-attributed advice.'
 ]},
 {id:'region_art_amihanbet_9acdc2c381cb78',defects:[
  'Do not assert every spin is independent. A Scatter-related feature description does not establish a one-Scatter guarantee or its frequency.',
  'The wooden frame description does not establish its exact visual changes, size, upgrade sequence or persisted state. Do not invent glowing Scatters or frame animation.',
  'Buffalo King Megaways is Pragmatic Play, not another PG Soft title. Related links may be retained without claiming a shared provider. Add a readable link to the supplied official PG Soft reference.',
  'Archived art shows a lemur-like animal with fruit in front of a ruin; no game title is printed. Do not call it a live interface or a full rules display.'
 ]},
 {id:'region_art_bituinslots_3f25104b6f94b4',defects:[
  'Do not invent why the publisher divides the page into particular sections or infer editorial intent from catalogue wording.',
  'Reel-3 golden symbols during free spins does not mean only reel 3 ever has them, and does not prove they are absent in base play. Remove the false exclusive reel-3 claim.',
  'Multiplier increases by 1 under the specified winning-symbol condition. Do not invent a reset, cap, starting value, exact Wild conversion or declare that the Scatter count cannot affect any other parameter.',
  'The archived skeleton/mariachi artwork prints no game title and supplies no mechanics. Preserve it as thematic archive context.'
 ]},
 {id:'region_art_dalisaybet_6c962d0e121ff2',defects:[
  'A three-reel single-row arrangement does not prove the exact entire internal evaluation order, or make the interface easier for all players. Focus on the documented layout and conditional multiplier.',
  'Remove claims of actual glowing Wilds, result display timing, frequent player mistakes, or that every no-multiplier-win situation produces no award of any kind.',
  'When a Wild with x2/x5/x10 is on reel 2 and there is a win, that win is multiplied. The reference does not prove an already computed win must temporally exist before Wild substitution, nor that multiplier Wilds are impossible elsewhere.',
  'The source artwork is archived; there is no evidence it was provided courtesy of PG Soft. Do not invent permission, partnership or provenance. Keep the pictured x2/x5/x10 labels as artwork, not a demonstration of actual reel positions.'
 ]},
 {id:'region_art_dilagslots_ad9219f4a3917a',defects:[
  'Remove absolute claims that the multiplier never goes down, permanently accumulates regardless of all circumstances, or stays through every later spin. The supplied rule is narrower: collecting 3 Wilds increases multiplier by 2 and resets Wild collection to zero, with documented up-to-x20 feature.',
  'Do not infer Wild collection is impossible in the base game from a free-spin description. Do not invent RNG details, an uninterrupted streak, exact display timing or every future application rule.',
  'Keep exact Scatter mapping 3/4/5 to 12/15/20 respectively, plus five reels/three rows. Explain the two state variables without inventing a starting multiplier or guaranteeing reaching x20.',
  'Use short paraphrases rather than a block quote of the publisher. Artwork visibly prints Ganesha Gold and has an IIIKF source mark, which must remain.'
 ]},
 {id:'region_art_davaoslots_4b423773c5f77d',defects:[
  'The reference says multipliers collected during free spins accumulate and remain at the top. Do not claim a multiplier from a regular spin necessarily carries into the bonus, and do not invent exact calculation or reset timing.',
  'Remove blanket spin-independence claims and the unverified assertion self-exclusion is available in the operator account settings.',
  'Title naming varies: the archive prints Mr. Treasure’s Fortune; the official catalogue calls it Treasure’s Fortune. Identify the exact official reference without claiming unrelated editions are identical.',
  'Use the verified three-reel/three-row layout, up-to-x100 symbol multipliers, randomly triggered 10-free-spin feature and collected multiplier description. Do not add exact RTP, maximum payout, availability or release date.'
 ]}
];
if(fs.existsSync(lock))throw Error('Inspect the existing batch09 worker before starting another');
save(folder+'/candidates.json',{ids:jobs.map(j=>j.id)});
save(lock,{pid:process.pid,startedAt:new Date().toISOString(),concurrency:6,jobs:jobs.length});
(async()=>{let ok=0,failed=0;try{
 await Promise.all(jobs.map(async job=>{try{
  const input=read(root+'/inputs/'+job.id+'.json'),task=makeTask(input),previous=read(root+'/reviewed-drafts/'+job.id+'.json');
  const result=await complete([{role:'system',content:task.instructions+' The supervising editor has read the full draft and requires the precise corrections below. Preserve useful source coverage, but remove every unsupported inference. Write 850–1100 meaningful English words with at least 760. Explain the actual verified game mechanics and their relationships, with focused reader questions; do not pad the article with repeated warnings or generic site-policy text. Hypothetical examples must be reading exercises, not invented actual reel outcomes or player tests. Return complete structured JSON. No model verdict authorizes publication.'},{role:'user',content:JSON.stringify({task:task.payload,previousDraft:previous.draft,editorDefects:job.defects,minimumWords:Math.max(input.minWords,760),targetWords:950})}],8000);
  save(folder+'/repairs/'+job.id+'.json',{...result,defects:job.defects,sourceSha256:input.bodySha256,reviewStatus:'pending-Codex-review'});
  const checks=validate({...input,minWords:Math.max(input.minWords,760)},result.data,task.payload),issues=groundingIssues(input,result.data,task.payload);
  save(folder+'/repairs/'+job.id+'.checks.json',{...checks,groundingIssues:issues,reviewStatus:'pending-Codex-review'});
  if(issues.length)throw Error(JSON.stringify(issues));ok++;console.log(JSON.stringify({repaired:job.id,words:checks.words,pendingFinalReview:true}));
 }catch(e){failed++;save(folder+'/repairs/'+job.id+'.error.json',{error:e.message});console.log(JSON.stringify({id:job.id,error:e.message}));}}));
 }finally{save(folder+'/repair-run.json',{completed:ok,failed,finishedAt:new Date().toISOString(),published:0});if(read(lock).pid===process.pid)fs.unlinkSync(lock);}
})().catch(e=>{console.error(e);process.exitCode=1});
