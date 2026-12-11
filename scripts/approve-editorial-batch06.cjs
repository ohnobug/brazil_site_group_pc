const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{groundingIssues}=require('./local-editorial-guards.cjs');
const folder=root+'/batches/06',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[];
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),reviewed=read(root+'/reviewed-drafts/'+id+'.json'),draft=structuredClone(reviewed.draft),key=input.domain.split('.')[0];
 if(input.images.length)throw Error('This batch must preserve zero-image pages');
 const replace=(old,value)=>{if(!draft.bodyHtml.includes(old))throw Error('Reviewed passage changed: '+key+' '+old);draft.bodyHtml=draft.bodyHtml.replace(old,value);};
 if(key==='alonslots')replace('This site does not track or confirm those changes.','A reference article does not confirm that an operator’s current offer or conditions still apply.');
 if(key==='bituinslots'){
  replace('If an image visibly labels a different edition from the article subject, that distinction is noted explicitly so readers do not carry rules from one version to another.','Compare any edition label printed in an image with the article subject. An image of a different edition does not establish the rules of the title discussed in the text.');
  replace('The article will flag this mismatch so the reader knows the described mechanics belong to the five-reel edition, not the pictured one.','The reader should check the exact title and its rules, rather than treating the illustration as evidence that both editions share a layout.');
 }
 if(key==='cebuslots')replace('The site currently publishes nineteen articles covering various subjects related to its editorial scope.','The directory lists currently published articles and their topics. Use that listing when looking for another page or checking whether a topic is covered.');
 if(key==='davaoslots')replace('The word <em>independent</em> means the site is not operated by, partnered with or endorsed by any game studio or online operator.','Here the word <em>independent</em> distinguishes this website’s informational role from a game operator’s services. Naming a studio or title in an article does not itself establish a partnership or endorsement.');
 if(key==='hirayaslots'){
  replace('If an image visibly names a different edition from the article subject, that distinction is noted explicitly.','If an image visibly names a different edition from the article subject, compare the caption and the publisher’s reference before applying any rule.');
  replace('If an edition is not specified, treat the description as applying to the base or most commonly referenced version until confirmed otherwise.','If an edition is not specified, do not assume it is the original or a particular variant. Check the source reference or send an editorial correction identifying the unclear passage.');
 }
 if(key==='hiwagabet'){
  replace('readers may confuse this information website with a licensed platform of the same or a similar name.','a hypothetical reader might mistake an information page for an operator’s service. This page does not establish that any similarly named platform exists or is licensed.');
  replace('Hiwaga Bet does not handle money in any form.','Hiwaga Bet does not handle gaming deposits, wagers or withdrawals.');
  replace('This website has no partnership with any game studio or operator, and mentions of a studio or game name on an editorial page do not establish availability or affiliation.','Mentioning a studio or game name on an editorial page does not establish availability, a partnership or affiliation.');
 }
 if(key==='hiyasslots'){
  replace('<h2>A Familiar Misreading</h2>','<h2>A Hypothetical Reading Question</h2>');
  replace('is one of the most common misreadings of how this website works.','is the hypothetical reading problem explored on this page.');
 }
 if(key==='kislapslots'){
  draft.summary='How to distinguish a description of a game’s ordinary layout from a description of its features when reading Kislap Slots, without treating either as a prediction of a future result.';
  replace('On Kislap Slots, those are two deliberately separate sections: the <strong>base-game description</strong> and the <strong>feature description</strong>. They exist apart from each other because they answer different questions, and mixing them up can lead a reader to expect something the article never promised.','When an article separates these topics, read the <strong>base-game description</strong> and the <strong>feature description</strong> as answers to different questions. This is a reading method, rather than a claim that every page follows one fixed section layout. Mixing the two descriptions can create an expectation the reference does not support.');
  replace('Think of it as the layout you return to after any special round ends.','Check the exact game rules to see which layout or conditions apply in each mode.');
 }
 if(key==='ligayaslots')replace('<h2>A Common Reading Mix-Up</h2>','<h2>A Hypothetical Reading Mix-Up</h2>');
 const task=makeTask(structuredClone(input)),checks=validate({...input,minWords:Math.max(input.minWords,360)},draft,task.payload),issues=groundingIssues(input,draft,task.payload);if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body);for(const e of before('[id]').toArray()){const anchor=before(e).attr('id');if(!$('[id]').toArray().some(e=>$(e).attr('id')===anchor))$('<span></span>').attr('id',anchor).prependTo($.root().find('body'));}
 const body=$.root().find('body').html();if($('img,script,iframe,form,h1').length)throw Error('Unexpected element');
 const profile=profiles.find(p=>p.id===input.siteId);for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')&&!['/contact','/games','/guides','/directory','/search','/',...profile.entries.map(e=>e.path)].includes(href))throw Error('Unknown internal route '+href);}
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources:[],images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,scope:'Full body read; site functions checked against verified implementation. Unsupported partnership claims, universal edition assumptions and empirical claims corrected.',noImagesInSource:true}});
 save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight'});
}
save(folder+'/patches.json',{batchId:'regional-editorial-20261211-06',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});
let runner=fs.readFileSync('scripts/run-local-editorial-batch04.cjs','utf8').replaceAll('/batches/04','/batches/06').replaceAll('/batch-04','/batch-06').replace('timeout:120000','timeout:300000');fs.writeFileSync('scripts/run-local-editorial-batch06.cjs',runner);
save('reports/regional-editorial-2026-12-09/batch06-approved.json',read(folder+'/patches.json'));
console.log(JSON.stringify({approved:patches.length,articles:patches.map(p=>({domain:p.domain,words:p.review.words})),imagesChanged:0,published:0}));
