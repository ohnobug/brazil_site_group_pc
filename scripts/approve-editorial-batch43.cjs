const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/43',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[],anchorRecords=[],digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const anchors={
  "region_art_rupalibet_ddc81b1225922f": {
    "src-topo": "এই পৃষ্ঠাটি কী এবং কেন লেখা হয়েছে",
    "src-o-que-e": "এই পৃষ্ঠাটি কী এবং কেন লেখা হয়েছে",
    "src-como-e-feito": "পেজগুলো কীভাবে লেখা হয়",
    "src-publico": "কাদের জন্য লেখা"
  },
  "region_art_rupshaslots_846b3460b625ad": {
    "src-topo": "আর্কাইভ করা লগইন পৃষ্ঠার পরিচিতি",
    "src-entrar": "লগইন প্রক্রিয়া: আর্কাইভে যা পাওয়া গেছে",
    "src-historicos": "আলাদা হিস্ট্রি বিভাগ",
    "src-senha": "পাসওয়ার্ড পুনরুদ্ধার"
  },
  "region_art_shiulibet_5ea496afdccf97": {
    "src-topo": "নিজের নামে অ্যাকাউন্ট — কেন এত যাচাই",
    "src-secao-1-por-que-existe-tanta-checagem": "নিজের নামে অ্যাকাউন্ট — কেন এত যাচাই",
    "src-secao-2-conferindo-o-mapa-antes-de-sair": "ফর্ম পূরণের আগে প্রস্তুতি",
    "src-secao-3-o-percurso-do-formulario": "নিবন্ধন ফর্মের ধাপে ধাপে পথ",
    "src-secao-4-documento-e-selfie": "পরিচয়পত্র ও সেলফি জমা",
    "src-secao-5-placa-de-ocorrencias": "সাধারণ সমস্যা ও সমাধান",
    "src-secao-6-descanso-na-pagina": "অর্থ জমার আগে বিরতি",
    "src-secao-7-seguranca-da-aparencia": "নিরাপদ নেটওয়ার্কে নিবন্ধন",
    "src-secao-8-ajustes-assim-que-a-conta-existir": "অ্যাকাউন্ট তৈরির পর করণীয়"
  },
  "region_art_shonarbet_846b3460b625ad": {
    "src-topo": "আর্কাইভকৃত লগইন পৃষ্ঠার পরিচিতি",
    "src-tentativas": "অতিরিক্ত প্রবেশচেষ্টা এড়ানো",
    "src-contatos": "পুরনো যোগাযোগ তথ্য হালনাগাদ"
  },
  "region_art_sobujslots_dc1574656051ba": {
    "src-topo": "Sobuj Slots-এর মতামত ফর্ম সম্পর্কে ধারণা",
    "src-envie": "কার্যকর মতামত কীভাবে লিখবেন"
  },
  "region_art_sobujslots_ec0c20057cc1eb": {
    "src-topo": "টেবিল গেম সংক্রান্ত সাধারণ জিজ্ঞাসা",
    "src-atalhos": "টেবিল গেম সংক্রান্ত সাধারণ জিজ্ঞাসা",
    "src-roleta": "রুলেট সংক্রান্ত প্রশ্নোত্তর",
    "src-cartas": "কার্ড গেম সংক্রান্ত প্রশ্নোত্তর",
    "src-geral": "সাধারণ প্রশ্ন ও ডেমো মোড",
    "src-sem-resposta": "প্রশ্নের উত্তর না পেলে"
  },
  "region_art_sylhetslots_fa0068e38cf957": {
    "src-topo": "উৎসের বাজি-তথ্য গাইডের পরিধি",
    "src-secao-1-lendo-o-letreiro": "অডস টেবিল কীভাবে পড়বেন",
    "src-secao-2-a-tarifa-embutida": "অডের মধ্যে ওভাররাউন্ড বোঝা",
    "src-secao-3-mercados-mais-comuns": "সাধারণ বাজি-মার্কেটের ধরন",
    "src-secao-4-a-leitura-do-cadastro": "বাজি স্লিপের তথ্য",
    "src-secao-5-baldeacao-para-o-multiplo": "মাল্টিপলে স্বাধীনতার শর্ত",
    "src-secao-6-encerrar-antes-da-hora": "ক্যাশ-আউট ও সময়োপযোগী সিদ্ধান্ত",
    "src-secao-7-regras-do-passageiro": "ব্যক্তিগত সীমা ও নিরাপদ অভ্যাস",
    "src-secao-8-ao-vivo-e-de-coracao": "লাইভ ম্যাচে আবেগ ও অডস"
  }
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),reviewed=read(folder+'/supervisor-reviewed-texts/'+id+'.json'),draft=structuredClone(reviewed.draft);
 if(reviewed.reviewer!=='Codex'||reviewed.reviewStatus!=='text-reviewed-final-packet-pending'||source.sha256!==frozen.sha256||source.images.length||input.images.length||/<(?:img|image|picture|source|svg)\b|background(?:-image)?\s*:[^;>]*url\(/i.test(source.html))throw Error('Review, source hash or complete media inventory differs');
 input.minWords=Math.max(input.minWords,source.words);draft.claims=[];const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body),key=input.domain.split('.')[0],anchorKey=id,assigned=[];
 for(const e of before('[id]').toArray()){
  const sourceId=before(e).attr('id'),heading=anchors[anchorKey]?.[sourceId],targets=$('h2,h3').toArray().filter(e=>$(e).text()===heading);if(!heading||targets.length!==1)throw Error('Missing unambiguous preserved source section '+id+' '+sourceId);
  const target=$(targets[0]);if(target.attr('id'))$('<span></span>').attr('id',sourceId).insertBefore(target);else target.attr('id',sourceId);assigned.push({id:sourceId,section:heading});
 }
 const profile=profiles.find(p=>p.id===input.siteId);for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')){const u=new URL(href,'https://'+input.domain);if(!['/','/contact','/games','/guides','/directory','/search',...profile.entries.map(e=>e.path)].includes(u.pathname))throw Error('Unknown internal guide route');if(u.pathname===input.path&&u.hash&&!$('[id]').toArray().some(e=>$(e).attr('id')===decodeURIComponent(u.hash.slice(1))))throw Error('Broken source section link')}}
 const body=$('body').html();if($('img,svg,script,iframe,form,h1').length)throw Error('Unexpected element');
 const sources=[...new Set($('a[href^="https://"]').map((_,e)=>$(e).attr('href')).get())].map(url=>({url,role:'Complete archived source context'}));if(!sources.some(s=>s.url===input.sourceUrl))throw Error('Readable original-source link absent');
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,reviewMode:'description',sourceExtractionVersion:2,archiveSha256:source.sha256,noImagesInFullCapturedMain:true,preservedSourceAnchors:assigned.length,scope:'Twelve complete sources and Bengali drafts read. Eleven complete captures and Bengali bodies plus metadata read. Corrected no-email/no-data and credential-storage guarantees, source/studio and operator/publisher roles, CPF, verification versus login identifiers, network and idle-fee guarantees, deposit-limit scope and self-exclusion duration, blackjack split versus recommendation and insurance wording, legal/age/help context, odds interpretation and independent accumulator arithmetic. Meaningful separate headings restored for source navigation; all full source mains separately scanned for images.'}});
 anchorRecords.push({id,domain:input.domain,path:input.path,anchors:assigned});save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight',archiveSha256:source.sha256,sourceExtractionVersion:2,preservedSourceAnchors:assigned});
}
const expectedAnchors=patches.reduce((n,p)=>n+load(read(root+'/inputs/'+p.id+'.json').original.body)('[id]').length,0),preservedAnchors=anchorRecords.reduce((n,r)=>n+r.anchors.length,0);
if(patches.length!==11||preservedAnchors!==expectedAnchors||!preservedAnchors)throw Error('Incomplete eleven-page/source-anchor packet');
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-43',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'All11 complete source main bodies contain no image, picture, SVG or inline background image. Original shared/media files untouched.'});save(folder+'/source-anchor-review.json',{reviewedAt:new Date().toISOString(),records:anchorRecords});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch43-approved.json',read(folder+'/patches.json'));save('reports/regional-editorial-2026-12-09/batch43-source-anchor-review.json',read(folder+'/source-anchor-review.json'));
console.log(JSON.stringify({approved:11,words:patches.reduce((n,p)=>n+p.review.words,0),minimumSourceWords:patches.reduce((n,p)=>n+p.review.minimumSourceWords,0),sourceAnchors:preservedAnchors,imagesChanged:0,published:0}));
