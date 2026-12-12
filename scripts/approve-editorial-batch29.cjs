const fs=require('fs'),path=require('path'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/29',materialize=process.argv.includes('--materialize'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
if(materialize&&read(root+'/batches/28/release-worker.json').stage!=='completed')throw Error('Do not change public assets while preceding runtime acceptance is active');
const descriptions={
 'mayan-destiny/hero.webp':{title:'Mayan Destiny',description:'Printed Mayan Destiny and PG SOFT names below an illustrated woman, circular stone motif and coins.',caption:'The original image prints Mayan Destiny and PG SOFT. It is a featured-game illustration from the archived registration guide, not an account form or proof that registration receives a prize.'},
 'gates-of-olympus-2500/hero.webp':{title:'Gates of Olympus 2500',description:'White-haired mythological figure, lightning, columns and flames; no edition title printed in the image.',caption:'The captured card labels this illustration Gates of Olympus 2500. The artwork itself does not print that edition name or establish the grid, RTP or multiplier settings described in the separate card text.'},
 'leprechaun-riches/hero.webp':{title:'Leprechaun Riches',description:'Smiling red-haired leprechaun in green, leaves and piles of coins; title supplied by captured card.',caption:'The source associates this leprechaun illustration with Leprechaun Riches. Its coins do not establish an offer’s wagering requirement, eligible games or a withdrawable reward.'},
 'btrfly-blossom/tile.webp':{title:'Butterfly Blossom',description:'Purple and yellow butterflies among hanging flowers and a stream; no title or multiplier text.',caption:'The archived card names Butterfly Blossom. The butterflies and garden are visual context, not evidence of a particular multiplier rule or promotion.'},
 'legend-perseus/tile.webp':{title:'Legend of Perseus',description:'Warrior holding sword and shield over a sea creature, with a winged horse above; title from source card.',caption:'The source labels this fantasy scene Legend of Perseus. It appears beside registration guidance but is separate from identity checks, accepted documents and account processing.'},
 'flirting-scholar/hero.webp':{title:'Flirting Scholar',description:'Smiling scholar and decorated fans, including W symbols, a 10 coin and ×3; no printed game title.',caption:'The captured mobile guide associates the scholar illustration with Flirting Scholar. The drawn W, 10 and ×3 elements are retained source pixels, not a recorded gameplay result or a complete feature specification.'}
};
const records=[],observations=[];
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),original=read(folder+'/review-inputs/'+id+'.json'),archive=read(folder+'/source-archives/'+id+'.json'),draft=structuredClone(original.draft);
 if(sha(fs.readFileSync(archive.file))!==archive.sha256||archive.sha256!==original.archiveSha256)throw Error('Captured source changed');
 require('./editorial-batch28-corrections.cjs')({input,draft});
 const task=applyReviewMode(makeTask(structuredClone(input),{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(archive.html),artwork=[];for(const [index,el]of $('img').toArray().entries()){
  const relative=$(el).attr('src'),file=path.resolve(path.dirname(archive.file),relative),definition=Object.entries(descriptions).find(([suffix])=>file.replaceAll('\\','/').endsWith(suffix))?.[1];if(!definition)throw Error('Unreviewed source illustration');
  const bytes=fs.readFileSync(file),hash=sha(bytes),src='/regions/source/'+input.domain.split('.')[0]+'/'+hash.slice(0,20)+path.extname(file),target='public'+src;
  if(fs.existsSync(target)&&sha(fs.readFileSync(target))!==hash)throw Error('Existing source path differs');
  if(materialize&&!fs.existsSync(target)){fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(file,target)}
  artwork.push({role:index===0?'cover':'archive',index:index===0?null:index,src,visibleTitle:definition.title,labelKey:'archive',layout:'source-large',caption:definition.caption});
  observations.push({id,file,sourceSha256:hash,sourceImage:src,...definition,rootVisuallyInspected:true,originalMarksRetained:true});
 }
 save(folder+'/approved/'+id+'.json',{draft,checks,artwork,reviewMode:'description',reviewStatus:'Codex-approved-text-and-source-images',reviewedAt:new Date().toISOString(),archiveSha256:archive.sha256,reviewNotes:'Complete captured main content and frozen draft read. Actual source images visually inspected, including title absent from Gates artwork and symbol decorations in the scholar image. Corrected unsupported backend sequencing, CPF/PIX, game-card attribution, safety and offer assumptions. Source artwork does not establish mechanics, legal status or a paid result.'});
 records.push({id,domain:input.domain,path:input.path,language:input.language,bodySha256:checks.bodySha256,words:checks.words,minimumSourceWords:input.minWords,sourceImageOccurrences:artwork.length});
}
if(records.length!==5||observations.length!==6)throw Error('Incomplete five-page, six-image review');
save(folder+'/approvals.json',{reviewedAt:new Date().toISOString(),reviewer:'Codex',automatedModelApproval:false,approvedDirectory:folder+'/approved',records});
save(folder+'/source-image-observations.json',{records,observations,materialized:materialize});
save('reports/regional-editorial-2026-12-09/batch29-approved.json',read(folder+'/approvals.json'));save('reports/regional-editorial-2026-12-09/batch29-image-review.json',{records,observations});
console.log(JSON.stringify({approved:records.length,sourceImages:observations.length,publicSourcesMaterialized:materialize,published:0}));
