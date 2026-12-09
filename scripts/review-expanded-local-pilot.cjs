const fs=require('fs'),{root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate,writingPolicyVersion}=require('./draft-local-editorial.cjs'),{groundingIssues}=require('./local-editorial-guards.cjs');
const approvals=read(root+'/codex-approvals.json'),records=[];
const edits={
 sinagslots:[
  ['Many readers approach a slot\'s rule page expecting a single, uniform set of mechanics.','A hypothetical reader might approach a slot’s rule page expecting a single set of mechanics.'],
  ['is a common source of misinterpretation.','can lead that hypothetical reader to apply the wrong multiplier description.'],
  ['modifies that symbol\'s contribution to the cluster payout','modifies the winning combination’s payout'],
  ['<tfoot>','<tbody>'],['</tfoot>','</tbody>'],['colspan="4"','colspan="3"']
 ],
 gintoslots:[
  ['some symbols seem to glow or carry a number on them while others do not','some winning symbols carry a multiplier annotation'],
  ['The cluster rules do not change between modes — what changes is the range of multipliers that can attach to winning symbols.','The verified comparison here concerns the multiplier values: 2x in the base game and 2x or 4x in free spins. Check the full paytable separately rather than assuming that every other condition must be identical.'],
  ['Many players skim a rules panel and see the word "multiplier" next to a symbol image, then assume that symbol pays independently.','A hypothetical reader might skim a rules panel, see the word "multiplier" beside a symbol image, and assume that it pays independently.']
 ],
 bituinslots:[
  ['<h2>A Common Point of Confusion</h2>','<h2>A Reader’s First Question About Fish and Fishermen</h2>'],
  ['When additional fisherman symbols land during the bonus, they add spins and increase collection multipliers under the game rules.','Collecting further fisherman symbols progresses the bonus feature toward the additional spins and higher collection multipliers described in the rules. A fisherman appearing is not, by itself, evidence that a progression threshold has already been reached.'],
  ['Each additional fisherman symbol that lands contributes to the feature by adding spins and increasing collection multipliers.','Further fisherman symbols contribute to the collection progress; the rules determine when that progress awards additional spins or higher collection multipliers.'],
  ['This progression mechanism is what distinguishes the fisherman from every other symbol on the reels.','This progression role is another reason to read the fisherman separately from the displayed fish values.']
 ],
 alonslots:[
  ['the full title on the rules screen is the definitive check.','the full title on the rules screen is another comparison point. A copied title or logo does not establish that a game instance or its operator is authentic.']
 ],
 saganaslots:[
  ['This is a real confusion point for players, because','This hypothetical reading problem is useful to examine because'],
  ['its own grid layout, and its own set of specifications.','its own named identity and specifications. This article does not establish the grid dimensions or payline counts of the other Fortune games.'],
  ['what makes Fortune Tiger structurally unique.','the documented layout of Fortune Tiger.'],
  ['If a title labelled "Fortune Tiger" shows a different grid size or a different number of paylines, it is not the same game.','A discrepancy is a reason to check the exact title and its rules. A matching layout is not proof of authenticity, authorization or licensing.'],
  ['A different provider name means it is not the official version.','Check that the attribution matches the publisher’s own reference; a label alone is not proof that an instance is authorized.'],
  ['No single check proves authenticity on its own. Using them together gives you a reliable identification.','These checks help compare a listing with the reference. They cannot authenticate an operator or game instance, even when several visible details match.'],
  ['They belong to the same thematic series but are structurally and visually distinct.','They belong to the same thematic family and have separate named identities and illustrations; this guide does not compare their complete technical rules.']
 ]
};
for(const approval of approvals.records){
 const input=read(root+'/inputs/'+approval.id+'.json'),expanded=read(root+'/expanded-drafts/'+approval.id+'.json'),draft=structuredClone(expanded.data);
 if(expanded.writingPolicyVersion!==writingPolicyVersion)throw Error('Wrong writing brief version');
 const key=input.domain.split('.')[0];for(const [old,value]of edits[key]||[]){if(!draft.bodyHtml.includes(old))throw Error('Reviewed passage changed: '+key+' '+old);draft.bodyHtml=draft.bodyHtml.replace(old,value);}
 if(input.path.endsWith('/fruit-party')){
  const retrigger=input.language==='bn-BD'?'<h2>প্রথমবার ফ্রি স্পিন ও আবার চালু হওয়ার পার্থক্য</h2><p>অফিসিয়াল বিবরণে প্রথমবার ফ্রি স্পিন চালু হওয়া এবং ফিচার চলাকালে আবার স্পিন পাওয়াকে আলাদা করে বলা হয়েছে। প্রথম ক্ষেত্রে তিন বা বেশি স্ক্যাটার থেকে ১০টি ফ্রি স্পিন আসে। ফিচার চলার সময় আবার ৩–৭টি স্ক্যাটার এলে ১০–১৪টি ফ্রি স্পিন দিয়ে ফিচার পুনরায় চালু হতে পারে। এই পরিসর থেকে প্রতিটি স্ক্যাটার সংখ্যার জন্য আলাদা পুরস্কারের তালিকা ধরে নেওয়া ঠিক নয়; সেই মিল গেমের পূর্ণ নিয়মে দেখুন। নির্মাতা ফ্রি স্পিনে জয়ী প্রতীকে গুণক আসার সম্ভাবনা বেশি বলেছে, কিন্তু এই বিবরণে কোনো নির্দিষ্ট শতকরা হার দেওয়া নেই। তাই ফিচারের নিয়ম, গুণকের সম্ভাব্য মান এবং কোনো নির্দিষ্ট স্পিনের ফল—তিনটি বিষয় আলাদা করে পড়ুন।</p>':'<h3>Initial free spins and a retrigger are different conditions</h3><p>The publisher distinguishes entering the feature from extending it. Three or more Scatters initially award 10 free spins. Within the feature, another 3–7 Scatters can retrigger it with 10–14 free spins. That range does not provide a complete award table for each individual Scatter count; check the full rules for the exact mapping. The publisher also describes a higher chance of multiplier-bearing winning symbols during free spins, without stating an exact probability in this summary.</p>';
  draft.bodyHtml=draft.bodyHtml.replace(input.language==='bn-BD'?'<h2>নির্মাতার তথ্যসূত্র</h2>':'<h2>Official reference</h2>',retrigger+(input.language==='bn-BD'?'<h2>নির্মাতার তথ্যসূত্র</h2>':'<h2>Official reference</h2>'));
  if(key==='gintoslots')draft.bodyHtml=draft.bodyHtml.replace('<h2>FAQ</h2>',retrigger+'<h2>FAQ</h2>');
 }
 if(key==='bituinslots')draft.title='Big Bass Bonanza: Following Fish Values, Wild Substitution and Bonus Progression';
 const task=makeTask(input),checks=validate(input,draft,task.payload),issues=groundingIssues(input,draft,task.payload);if(issues.length)throw Error(JSON.stringify({id:input.id,issues}));
 const old=read(root+'/codex-approved/'+approval.id+'.json'),history=root+'/approval-history/'+approval.id+'/short-version.json';if(!fs.existsSync(history))save(history,old);
 const record={...old,draft,checks,writingPolicyVersion,reviewStatus:'Codex-approved-expanded-text',reviewedAt:new Date().toISOString(),reviewScope:'Expanded title, summary and full body read; hypothetical scenes checked; new factual overstatements corrected; primary facts and image editions retained.'};
 records.push({id:input.id,domain:input.domain,path:input.path,bodySha256:checks.bodySha256,words:checks.words,minimumSourceWords:read(root+'/inputs/'+input.id+'.json').minWords});save(root+'/expanded-approved-staging/'+input.id+'.json',record);
}
// Promote the approval set only after every expanded page passes together.
for(const record of records)save(root+'/codex-approved/'+record.id+'.json',read(root+'/expanded-approved-staging/'+record.id+'.json'));
save(root+'/codex-approvals.json',{reviewedAt:new Date().toISOString(),reviewer:'Codex supervising editor',automatedModelApproval:false,writingPolicyVersion,records});console.log(JSON.stringify({expandedTextApproved:records.length,records,published:0}));
