// Codex's explicit, page-by-page corrections after reading the full pilot.
// Model scores never invoke this script or grant publishing approval.
const fs=require('fs'),{root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs');
const ids=['region_art_sinagslots_394febeb796bb1',...read(root+'/codex-defects.json').jobs.map(j=>j.id)],records=[];
function replace(d,old,value){if(!d.bodyHtml.includes(old))throw Error('Reviewed passage changed: '+old);d.bodyHtml=d.bodyHtml.replace(old,value);}
for(const id of ids){
 const input=read(root+'/inputs/'+id+'.json'),file=root+'/codex-repairs/'+id+'.json',draft=structuredClone(fs.existsSync(file)?read(file).data:read(root+'/reviewed-drafts/'+id+'.json').draft);
 if(id.includes('sinagslots'))replace(draft,'instead, winning symbols must form connected groups.','instead, matching symbols must form a connected cluster that satisfies the game’s paytable conditions. Adjacency on its own does not establish a win.');
 if(id.includes('gintoslots')){
  draft.title='Fruit Party: How Clusters, Attached Multipliers and Scatters Differ';
  draft.summary='A symbol-reading guide to the original Fruit Party: qualifying clusters, multipliers attached to winning symbols and the Scatter trigger, with the sequel artwork clearly distinguished.';
  replace(draft,'feature symbols — multipliers and scatters — that modify or extend those wins.','feature indicators that describe attached multipliers and the separate Scatter trigger. These are reading categories, not a claim that a multiplier is a standalone reel symbol.');
  replace(draft,'matching fruit symbols must form connected groups to produce a win. Because the grid spans seven columns and seven rows, a single spin can generate several clusters simultaneously, each evaluated on its own.','matching symbols must form a connected cluster that meets the game’s paytable conditions. Seven columns and seven rows describe the screen arrangement; those dimensions do not by themselves specify a qualifying cluster size. Check the paytable for that condition rather than treating any adjacent pair as a win.');
 }
 if(id.includes('bongoslots')){
  replace(draft,'[[IMAGE:0]]','<figure>[[IMAGE:0]]<figcaption>সংরক্ষিত ছবিতে Fruit Party 2 লেখা আছে। এটি এখানে আলোচিত মূল Fruit Party থেকে আলাদা সংস্করণ।</figcaption></figure>');
  replace(draft,'<p>ধরা যাক, একটি স্পিনে বেস গেমে দুটি 2x গুণক প্রতীক সংযুক্ত ক্লাস্টারে আসে। নথিভুক্ত নিয়ম অনুযায়ী এখানে গুণক 2x মান ব্যবহৃত হয়। একই ধরনের পরিস্থিতি যদি ফ্রি স্পিন পর্যায়ে ঘটে, তাহলে গুণক 2x-এর পরিবর্তে 4x হতে পারে। এটি একটি কাল্পনিক উদাহরণ—বাস্তব ফলাফল প্রতিটি স্পিনে ভিন্ন হতে পারে।</p>','<p>পর্দায় গুণক পড়ার সময় প্রথমে দেখুন সেটি জয়ী প্রতীকের সঙ্গে যুক্ত কি না। এখানে গুণককে আলাদা ফলের প্রতীক হিসেবে গণনা করা ঠিক নয়। এরপর কোন পর্যায় চলছে তা মিলিয়ে নিন: বেস গেমের 2x এবং ফ্রি স্পিনের 2x বা 4x একই নিয়মের বর্ণনা নয়। এই তুলনা গুণকের মান বুঝতে সাহায্য করে; এটি কোনো স্পিনের ফল বা গুণক পাওয়ার সম্ভাবনার হিসাব দেয় না।</p>');
  replace(draft,'<dd>না—নথিভুক্ত নিয়ম অনুযায়ী তিন বা অধিক স্ক্যাটার প্রতীক প্রয়োজন।</dd>','<dd>এই নির্দেশিকায় যাচাই করা ট্রিগার হলো তিন বা অধিক স্ক্যাটার থেকে ১০টি ফ্রি স্পিন। এর বাইরে কোনো প্রবেশপথ এখানে যাচাই করা হয়নি।</dd>');
 }
 if(id.includes('bituinslots')){
  replace(draft,'Fish symbols carry values, meaning each fish type is associated with a specific worth. The fisherman, on the other hand, has a collection role in the bonus round.','Fish symbols display values that the fisherman can collect in the bonus round. In that feature, the fisherman also acts as a Wild. These functions should be read separately: substitution explains the Wild role, while collection concerns the displayed fish values.');
  replace(draft,'The fisherman\'s documented function is tied to the bonus round as a collector and progressor, not simply as another value-bearing symbol.','The documentation identifies the fisherman as a bonus-round collector and Wild, rather than another displayed fish value. This description does not establish that the symbol has no other function in another mode.');
  replace(draft,'Pragmatic Play or Reel Kingdom.','Pragmatic Play in partnership with Reel Kingdom.');
 }
 if(id.includes('alonslots')){
  replace(draft,'The game features various mechanics that help in cascading more wins.','PG Soft describes cascading play and a collection system for winning symbols. The screen arrangement, the collection progress and the resulting dragon features are different parts of that description; a 5×5 grid alone does not explain when a dragon feature activates.');
  replace(draft,'Not necessarily. Check the full title and rules for each edition, as similarly named games can have different mechanics.','No. Dragon Hatch and Dragon Hatch 2 are separately named editions. This page covers Dragon Hatch; it does not assign the original’s mechanics to Dragon Hatch 2.');
 }
 if(id.includes('saganaslots')){
  replace(draft,'The official Fortune Tiger screen, showing the title in gold lettering beneath the tiger character.','Archived promotional artwork labelled Fortune Tiger, with the tiger character and title lettering. This is an illustration, not evidence of a currently available game, operator authorization or a verified maximum win.');
  replace(draft,'The images below show other titles in the Fortune series.','The following illustrations begin with Fortune Tiger and then show other named titles in the Fortune series.');
  replace(draft,'Demo mode may be available depending on the platform. This site does not accept wagers or deposits.','This information website does not run Fortune Tiger or offer a verified playable demo. An illustration or guide is not a game session, and this site does not accept wagers or deposits.');
  replace(draft,'<p>[[IMAGE:5]]</p>','<figure>[[IMAGE:5]]<figcaption>Archived 6r source-brand icon. It identifies the captured source material, not this website’s operator or a contact service.</figcaption></figure>');
 }
 const task=makeTask(input),checks=validate(input,draft,task.payload);
 // The model's old evidence list is retained as a draft artifact, never
 // presented as an exhaustive account of these supervising-editor edits.
 const record={id,domain:input.domain,path:input.path,language:input.language,kind:input.kind,game:input.game,sourceSha256:input.bodySha256,draft,checks,reviewStatus:'Codex-approved-text',reviewedAt:new Date().toISOString(),reviewScope:'Full title, summary and body read; specific factual errors corrected; source-sized coverage checked. Artwork publication requires the separate asset manifest.'};
 save(root+'/codex-approved/'+id+'.json',record);records.push({id,domain:input.domain,path:input.path,bodySha256:checks.bodySha256,words:checks.words,minimumSourceWords:input.minWords});
}
save(root+'/codex-approvals.json',{reviewedAt:new Date().toISOString(),reviewer:'Codex supervising editor',automatedModelApproval:false,records});console.log(JSON.stringify({approvedText:records.length,published:0,records}));
