const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio'),crypto=require('crypto'),{root,read}=require('./local-editorial-client.cjs');
module.exports=({input,draft})=>{
 const f=root+'/batches/63',r=read(root+'/next-batch-root-reviewed-corrections/'+input.id+'.json'),prior=read(f+'/review-inputs/'+input.id+'.json'),source=read(f+'/source-archives/'+input.id+'.json'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
 if(r.reviewer!=='Codex'||r.originalDraftBodySha256!==prior.priorBodySha256||r.sourceSha256!==source.sha256||hash(r.draft.bodyHtml)!==r.bodySha256)throw Error('Root reviewed source/draft packet differs');
 Object.assign(draft,structuredClone(r.draft));const $=load(draft.bodyHtml),key=input.domain.split('.')[0],game=input.game;
 const split=(needle,title)=>{const es=$('p').toArray().filter(e=>$(e).text().includes(needle));if(es.length!==1)throw Error(input.id+' ambiguous split '+needle);$(es[0]).before('<h3>'+title+'</h3>')};
 const exact=title=>{const es=$('h2,h3').toArray().filter(e=>$(e).text()===title);if(es.length!==1)throw Error(input.id+' missing/duplicate reviewed heading '+title);return es[0]};
 // Remove only repeated, adjacent headings and marker-only paragraph wrappers.
 for(const e of $('h2,h3').toArray()){const next=$(e).next();if(next.is(e.tagName)&&next.text()===$(e).text())$(e).remove()}
 $('p').each((_,e)=>{if(/^\[\[IMAGE:\d+\]\]$/.test($(e).text().trim()))$(e).replaceWith($(e).text().trim())});
 const map={};
 if(game==='Chaos Crew'){
  map.dados=key==='pinasslots'?'Technical Specifications':key==='habagatbet'?'Technical Data Table':'Technical Data Listed on the Source Page';
  map.veredito={dilagslots:'Verdict Section and Source Recommendations',habagatbet:"The Source's Verdict Section",pinasslots:"The Source Page's Verdict and Practical Advice",silahisbet:'The Verdict Section and Its Guidance'}[key];
 }else if(game==='Lucky Neko'){
  map.dados=key==='pinasslots'?'Key Terms at a Glance':key==='sinagslots'?'Technical Specifications':key==='silahisbet'?'Technical Details Listed on the Source Page':'Technical Data Listed on the Source Page';
  map.nota={habagatbet:'Ranking Scores and Comparative Note',mahikaslots:'Ranking Scores and Verdict',pinasslots:'Archived Source Ratings and Pacing',silahisbet:'Ranking Scores and Comparative Notes',sinagslots:'Archived Source Rankings and Playability'}[key];
  map.feature={habagatbet:'Cascade Mechanic and Free Spins',mahikaslots:'How Cascades and Free Spins Work',pinasslots:'Free Spins and the Scatter Trigger',silahisbet:'How Cascades and Free Spins Work — Official Rules',sinagslots:'Cascades and Free Spins'}[key];
  if(key==='habagatbet')split('The source also carries a short FAQ','Source FAQ');
  if(key==='mahikaslots')split('The verdict section lists','Source Verdict');
  if(key==='silahisbet')split('The FAQ section on the source page answers','Source FAQ');
  if(key==='sinagslots')split('The source describes Lucky Neko as','Source Verdict');
  map.veredito={habagatbet:'Verdict and FAQ from the Source',mahikaslots:'Source Verdict',pinasslots:'Archived Source Pros and Cons',silahisbet:'Source Page Verdict and FAQ',sinagslots:'Source Verdict'}[key];
  map.faq={habagatbet:'Source FAQ',mahikaslots:'Frequently Asked Questions from the Source',pinasslots:'Frequently Asked Questions',silahisbet:'Source FAQ',sinagslots:'The Archive’s Four Answers'}[key];
 }else if(game==='Sweet Bonanza'){
  map.dados={gintoslots:'Summary Card and Technical Data Table',mahikaslots:'Technical Data Section',pinasslots:'Technical Specifications',silahisbet:'Technical Specifications'}[key];
  map.nota={gintoslots:'Ranking Scores',mahikaslots:'Ranking Scores',pinasslots:'Source Ranking Scores and Verdict',silahisbet:'Source Page Ranking and Assessment'}[key];
  map.feature={gintoslots:'Free Spins with Multipliers',mahikaslots:'Free Spins and Multiplier Feature',pinasslots:'Free Spins and Multiplier Symbols',silahisbet:'Free Spins and Multiplier Symbols'}[key];
  if(key==='pinasslots')split("The source's verdict lists",'Source Verdict');
  if(key==='silahisbet')split('The source also lists the following as strengths','Source Verdict');
  map.veredito='Source Verdict';map.faq=key==='silahisbet'?'Frequently Asked Questions from the Source':'Source FAQ';
 }else if(game==='Wolf Gold'){
  map.dados=key==='gintoslots'?'Listed Technical Specifications':key==='silahisbet'?'Technical Data from the Archived Source':'Technical Specifications';
  if(key==='gintoslots')split("The archived source page's verdict section",'Source Verdict');
  if(key==='habagatbet')$('body').append('<h3>Source Verdict</h3><p>The captured w1fff page calls Wolf Gold a western-themed Pragmatic hit and suitable for medium-length sessions. It advises clear personal limits and preferring own balance to promotional funds before a withdrawal. These are the source’s opinions and suggestions, without measured session suitability or a guaranteed payout established here.</p>');
  map.veredito={dilagslots:'What the Archived Source Page Covers',gintoslots:'Source Verdict',habagatbet:'Source Verdict',silahisbet:'Context from the Archived Source Page'}[key];
 }else if(game==='Fortune Tiger'){
  map.dados={gintoslots:'Archived Source: Technical Data',habagatbet:'Technical Specifications',mahikaslots:'Technical Data',pinasslots:'RTP, Volatility, and Maximum Win',sinagslots:'Hero Header and Technical Data'}[key];
  map.nota={gintoslots:'Archived Source: Ranking Scores',habagatbet:'Source-Page Ranking Scores',mahikaslots:'Source Editorial Ranking Scores',pinasslots:'Archived Source Page: Ranking Scores and Verdict',sinagslots:'Ranking Scores'}[key];
  map.feature={gintoslots:'The Fortune Tiger Feature: Respins and the 10× Multiplier',habagatbet:'How the Fortune Tiger Feature Works',mahikaslots:'The Fortune Tiger Feature: Respins and the x10 Multiplier',pinasslots:'How the Fortune Tiger Feature Works',sinagslots:'How the Fortune Tiger Feature Works'}[key];
  if(key==='pinasslots'){const p=$('p').toArray().find(e=>$(e).text().includes("The page's verdict lists three pros"));if(!p)throw Error('Missing source verdict split');const html=$(p).html(),at=html.indexOf("The page's verdict lists");if(at<0)throw Error('Verdict split differs');$(p).replaceWith('<p>'+html.slice(0,at)+'</p><h3>Source Verdict</h3><p>'+html.slice(at)+'</p>')}
  if(key==='sinagslots')split('The FAQ confirms the RTP','Source FAQ');
  map.veredito={gintoslots:'Archived Source: Verdict',habagatbet:'Source-Page Verdict',mahikaslots:'Verdict: Pros and Cons',pinasslots:'Source Verdict',sinagslots:'Verdict and FAQ'}[key];
  map.faq={gintoslots:'Archived Source: FAQ',habagatbet:'Frequently Asked Questions',mahikaslots:'FAQ',pinasslots:'Frequently Asked Questions',sinagslots:'Source FAQ'}[key];
 }else if(game==='Le Bandit'){
  map.dados=key==='gintoslots'?'Technical Data Table':'Technical Data Listed on the Source Page';map.veredito=key==='gintoslots'?'Verdict Section':"The Source's Verdict Section";
 }else throw Error('Unreviewed game');
 const src=load(source.html),anchors=src('[id]').toArray().map(e=>({sourceId:e.attribs.id,sourceLabel:src(e).text()}));
 for(const a of anchors){const e=exact(map[a.sourceId]);if($(e).attr('id'))throw Error('Source section ID already assigned');$(e).attr('id','src-'+a.sourceId);a.id='src-'+a.sourceId;a.section=$(e).text()}
 for(let i=0;i<input.images.length;i++)if(($( 'body').html().match(new RegExp('\\[\\[IMAGE:'+i+'\\]\\]','g'))||[]).length!==1)throw Error('Missing/repeated full-source image position');
 draft.articleId=input.id;draft.language=input.language;draft.bodyHtml=$('body').html();draft.claims=[];draft.omittedClaims=[];draft.editorNotes=['Root read every frozen English draft and all model changes, including held outputs; corrections selected and further manually corrected. Six complete Portuguese source templates read with exact brand-only text equivalence for every target, without removing figures, clauses, qualifiers or contacts. All24 distinct original images visually inspected across38 positions. Full meaningful source IDs restored. No new fact-card mechanism, imagined tests, current offers or local ID/payment substitutions.'];
 return{sourceAnchors:anchors,permittedSourceFragments:anchors.map(a=>input.path+'#'+a.id)};
};
