const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/47',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[],anchorRecords=[],digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const anchors={
  "region_art_dalisaybet_dc1574656051ba": {
    "src-topo": "What the Archived Feedback Page Describes",
    "src-util": "What Makes Feedback Useful",
    "src-como": "How to Structure Your Report",
    "src-canal": "The Timeline Channel"
  },
  "region_art_dalisaybet_ec0c20057cc1eb": {
    "src-topo": "How This FAQ Is Organised",
    "src-linha-pessoal": "Your Own Timeline",
    "src-como-52g": "How This FAQ Is Organised",
    "src-atalhos": "Choose the Stage",
    "src-antes": "Before the First Click",
    "src-durante": "During Use",
    "src-depois": "Afterwards",
    "src-sem-resposta": "If Your Moment Is Not in the Timeline"
  },
  "region_art_dalisaybet_fa0068e38cf957": {
    "src-topo": "Session Structure in the Archive",
    "src-segundo": "Understanding the Betting Cycle",
    "src-antes": "Before Your First Round: Setting Up",
    "src-meio": "During the Session: Staying Present",
    "src-numeros": "Three Key Terms That Stay Constant",
    "src-fim": "Ending the Session",
    "src-depois": "After the Session",
    "src-faq": "Questions by Moment"
  },
  "region_art_davaoslots_23f4b789500390": {
    "src-topo": "Contact Channels Listed on the Source Page",
    "src-canais-125": "Contact Channels Listed on the Source Page",
    "src-casos-125": "Common Topics and Suggested Routing",
    "src-falso-125": "Recognising Fake Support Profiles",
    "src-horario-125": "Hours, Timeframes, and Quick Answers",
    "src-faq": "Quick Answers"
  },
  "region_art_davaoslots_348afb898dadb4": {
    "src-topo": "Browser-Based Access vs. App Downloads",
    "src-no-navegador": "Browser-Based Access vs. App Downloads",
    "src-atalho": "Creating a Home Screen Shortcut",
    "src-seguranca": "Mobile Security and Source Identity",
    "src-uso-consciente": "Responsible Use on Mobile"
  },
  "region_art_davaoslots_98d957036cca36": {
    "src-topo": "Where to Find Help",
    "src-canais": "Where to Find Help",
    "src-dados-pessoais": "Protecting Your Personal Data",
    "src-relatar": "What to Tell Customer Support"
  },
  "region_art_davaoslots_ddc81b1225922f": {
    "src-topo": "What Is This Guide?",
    "src-o-que-e": "What Is This Guide?",
    "src-como-e-feito": "How Are the Pages Written?",
    "src-publico": "Who Is This Content For?"
  },
  "region_art_davaoslots_fa0068e38cf957": {
    "src-topo": "How to Read a Betting Slip",
    "src-registro-125": "How to Read a Betting Slip",
    "src-odds-125": "Understanding Odds and Probability",
    "src-multipla-125": "Combining Multiple Picks",
    "src-aovivo-125": "Live Betting Markets",
    "src-ferramentas-125": "Spending Controls and Personal Limits",
    "src-faq": "Quick Answers"
  },
  "region_art_harayabet_23f4b789500390": {
    "src-topo": "Official Support Channels",
    "src-canais-143": "Official Support Channels",
    "src-chamado-143": "How to Write a Useful Support Ticket",
    "src-falso-143": "Beware of Fake Support Agents",
    "src-horario-143": "Support Response Times",
    "src-faq": "Frequently Asked Questions"
  }
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),reviewed=read(folder+'/supervisor-reviewed-texts/'+id+'.json'),draft=structuredClone(reviewed.draft);
 if(reviewed.reviewer!=='Codex'||reviewed.reviewStatus!=='text-reviewed-final-packet-pending'||source.sha256!==frozen.sha256||source.images.length||input.images.length||/<(?:img|image|picture|source|svg)\b|background(?:-image)?\s*:[^;>]*url\(/i.test(source.html))throw Error('Review, source hash or complete media inventory differs');
 input.minWords=Math.max(input.minWords,source.words);draft.claims=[];const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body),key=input.domain.split('.')[0],anchorKey=id,assigned=[];
 for(const e of before('[id]').toArray()){
  const sourceId=before(e).attr('id'),heading=anchors[anchorKey]?.[sourceId],targets=$('h2,h3').toArray().filter(e=>$(e).text()===heading);if(!heading||targets.length!==1)throw Error('Missing unambiguous preserved source section '+id+' '+sourceId);
  const target=$(targets[0]);if(target.attr('id')&&target.attr('id')!==sourceId)$('<span></span>').attr('id',sourceId).insertBefore(target);else target.attr('id',sourceId);assigned.push({id:sourceId,section:heading});
 }
 const profile=profiles.find(p=>p.id===input.siteId);for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')){const u=new URL(href,'https://'+input.domain);if(!['/','/contact','/games','/guides','/directory','/search',...profile.entries.map(e=>e.path)].includes(u.pathname))throw Error('Unknown internal guide route');if(u.pathname===input.path&&u.hash&&!$('[id]').toArray().some(e=>$(e).attr('id')===decodeURIComponent(u.hash.slice(1))))throw Error('Broken source section link')}}
 const allIds=$('[id]').map((_,e)=>$(e).attr('id')).get();if(new Set(allIds).size!==allIds.length)throw Error('Duplicate preserved section identity');const body=$('body').html();if($('img,svg,script,iframe,form,h1').length)throw Error('Unexpected element');
 const sources=[...new Set($('a[href^="https://"]').map((_,e)=>$(e).attr('href')).get())].map(url=>({url,role:'Complete archived source context'}));if(!sources.some(s=>s.url===input.sourceUrl))throw Error('Readable original-source link absent');
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,reviewMode:'description',sourceExtractionVersion:2,archiveSha256:source.sha256,noImagesInFullCapturedMain:true,preservedSourceAnchors:assigned.length,scope:"Twelve complete Portuguese sources and English bodies, titles and summaries read. Corrected reversed essential-expense wording, invented local hotline and authority substitutions, stored-message privacy guarantees, source privacy omissions, operator/publisher roles, response/verification guarantees, unconditional round independence and RTP/volatility interpretations. Preserved source chronology, four-category feedback, source-specific support tables, browser instructions, FAQ and odds arithmetic; added useful balance accounting and meaningful original sections without fictional results or new fact cards."}});
 anchorRecords.push({id,domain:input.domain,path:input.path,anchors:assigned});save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight',archiveSha256:source.sha256,sourceExtractionVersion:2,preservedSourceAnchors:assigned});
}
const expectedAnchors=patches.reduce((n,p)=>n+load(read(root+'/inputs/'+p.id+'.json').original.body)('[id]').length,0),preservedAnchors=anchorRecords.reduce((n,r)=>n+r.anchors.length,0);
if(patches.length!==12||preservedAnchors!==expectedAnchors||!preservedAnchors)throw Error('Incomplete twelve-page/source-anchor packet');
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-47',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'All twelve complete source main bodies contain no image, picture, SVG or inline background image. Original shared/media files untouched.'});save(folder+'/source-anchor-review.json',{reviewedAt:new Date().toISOString(),records:anchorRecords});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch47-approved.json',read(folder+'/patches.json'));save('reports/regional-editorial-2026-12-09/batch47-source-anchor-review.json',read(folder+'/source-anchor-review.json'));
console.log(JSON.stringify({approved:12,words:patches.reduce((n,p)=>n+p.review.words,0),minimumSourceWords:patches.reduce((n,p)=>n+p.review.minimumSourceWords,0),sourceAnchors:preservedAnchors,imagesChanged:0,published:0}));
