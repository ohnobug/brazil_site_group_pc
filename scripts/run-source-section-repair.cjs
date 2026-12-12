// Finite six-lane successor: source-backed omissions/description defects only.
// Parent analyses and generated changes remain advisory; no native publishing.
const fs=require('fs'),path=require('path'),Module=require('module');
const source=path.join(__dirname,'run-continuous-source-revision.cjs');let code=fs.readFileSync(source,'utf8');
function replaceOnce(before,after){if(!code.includes(before))throw Error('Underlying worker changed; inspect adapter');code=code.replace(before,after)}
replaceOnce("const parent=root+'/continuous-source-quality',folder=root+'/continuous-source-revision'","const parent=root+'/source-section-correspondence',folder=root+'/source-section-repair'");
const start=code.indexOf('function jobs(){'),end=code.indexOf("\nif(process.argv.includes('--inspect'))",start);
if(start<0||end<0)throw Error('Worker queue boundary changed');
code=code.slice(0,start)+`function jobs(){
 const skip=excluded(),file=folder+'/eligible-source-inputs.json';
 if(!fs.existsSync(file)){
  if(read(parent+'/status.json').phase!=='completed')return[];
  const rows=[];
  for(const name of fs.readdirSync(parent+'/analyses')){
   const a=read(parent+'/analyses/'+name),v=a.analysis;if(skip.has(a.id))continue;
   const missing=v.missingSourceSections.filter(s=>s.suggestedHeading&&!/no action|intentionally omitted|already covered|already included/i.test(s.topicMissingOrThin)&&!/^Jogos (parecidos|relacionados)$|^Páginas úteis$|^Veja também$|^Leia também$|^Próximas/i.test(s.sourceHeading));
   if(!v.descriptionIssues.length&&!missing.length)continue;
   const d=read(a.draftFile),draft=d.draft||d.data;if(hash(draft.bodyHtml)!==a.draftBodySha256)throw Error('Analyzed draft changed before repair freeze');
   rows.push({id:a.id,draftFile:a.draftFile,draftBodySha256:a.draftBodySha256,sourceArchiveSha256:a.archiveSha256,fallibleReview:{descriptionIssues:v.descriptionIssues,missingSourceSections:missing,mappings:v.mappings},nativePublisher:{role:'Independent information publication',hasGamingAccounts:false,hasCashier:false,hasIndependentApk:false,umami:true,editorialMessages:{optionalNameMax:80,messageMin:5,messageMax:4000,storedPrivately:true,email:false,attachments:false,publicBoard:false,replyThread:false,guaranteedAnswer:false,messageTextExcludedFromAnalytics:true,formSecurityCookieHours:6}}});
  }
  save(file,{frozenAt:new Date().toISOString(),rows,scope:'Concrete fallible description issues or meaningful source section omissions; footer-only/literal-layout demands excluded',publicationAuthorized:false});
 }
 return read(file).rows.map(r=>r.id).filter(id=>!skip.has(id)&&!fs.existsSync(folder+'/drafts/'+id+'.json'));
}`+code.slice(end);
const priorStart=code.indexOf('function previous(id){'),priorEnd=code.indexOf('\nasync function revise',priorStart);
if(priorStart<0||priorEnd<0)throw Error('Worker previous-input boundary changed');
code=code.slice(0,priorStart)+`function previous(id){const row=read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id);if(!row)throw Error('Unfrozen section repair');const r=read(row.draftFile),draft=r.draft||r.data;if(hash(draft.bodyHtml)!==row.draftBodySha256)throw Error('Frozen description changed');return{file:row.draftFile,draft}}`+code.slice(priorEnd);
replaceOnce('return{file,sha256:source.sha256,html:source.html',"const row=read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===input.id);if(!row||row.sourceArchiveSha256!==source.sha256)throw Error('Frozen complete archive changed');return{file,sha256:source.sha256,html:source.html");
replaceOnce('Use the actual full captured subject and retain useful coverage.',`Use the actual full captured subject and retain useful coverage. This is a finite source-section repair, not another general rewrite. Correct only a defect supported by the supplied full source, existing studio excerpts and actual publisher context. Preserve correct and useful prior passages. Fallible advisory issues may be wrong: reject misunderstandings, literal-translation preferences, optional related-link layout demands or demands to restore deliberately omitted hotline numbers. Bengali 'জয় না পাওয়া পর্যন্ত' can mean until a win is obtained; do not reverse a correct condition merely because a critic misunderstood it. Restore meaningful omitted source tables, procedural steps and FAQ answers with real headings in the assigned language. Keep the article readable: do not turn every passage into repeated source disclaimers, a legal checklist or a privacy-form field list. Do not infer a developer backend from a sentence that chat consults history, a functioning registration form from four labels, SMS inbox spam folders, true probabilities from quoted odds, safe payment from a cashier or HTTPS, exact actual spin counts from balance divided by stake, every wager qualifying for rollover, volatility as exact hit rate, or all feature states being independent. Preserve source Brazilian examples and explain assumptions rather than replacing them with invented actual local offers. Manufacturer excerpts resolve known mixed-game hero errors; rankings and archived numerical cards are not studio verification. Useful glossary explanations and explicitly hypothetical arithmetic are allowed. No new fact-card system, fictional stories, tests, licences, hotline substitutions or keyword padding. Keep source images/required markers and source-specific detail; no public deployment or approval.`);
replaceOnce('fallibleAdvisoryReview:review,',"fallibleAdvisoryReview:read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id).fallibleReview,nativePublisher:read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id).nativePublisher,");
replaceOnce('sourceFocusVersion:5','sourceFocusVersion:13');
replaceOnce("if(!['completed','failed'].includes(prior.phase))","if(prior.phase!=='completed')");
replaceOnce("phase='waiting-for-description-review'","phase='waiting-for-source-section-correspondence'");
replaceOnce("scope:'Held source drafts and concrete advisory revisions; reserved/frozen/published articles excluded'","scope:'Finite repair of meaningful full-source omissions and concrete description issues; root review required; reserved/published articles excluded'");
const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
