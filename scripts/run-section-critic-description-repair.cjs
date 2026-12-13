// One finite six-lane successor. Drafts remain unapproved and cannot publish.
const fs=require('fs'),path=require('path'),Module=require('module');
const source=path.join(__dirname,'run-continuous-source-revision.cjs');let code=fs.readFileSync(source,'utf8');
const replaceOnce=(a,b)=>{if(!code.includes(a))throw Error('Underlying writer changed; inspect adapter');code=code.replace(a,b)};
replaceOnce("const parent=root+'/continuous-source-quality',folder=root+'/continuous-source-revision'","const parent=root+'/source-section-repair-review',folder=root+'/section-critic-description-repair'");
const start=code.indexOf('function jobs(){'),end=code.indexOf("\nif(process.argv.includes('--inspect'))",start);if(start<0||end<0)throw Error('Queue boundary changed');
code=code.slice(0,start)+`function jobs(){
 const skip=excluded(),file=folder+'/eligible-source-inputs.json';
 if(!fs.existsSync(file)){
  if(read(parent+'/status.json').phase!=='completed')return[];
  const rows=[],ignored=[];
  for(const name of fs.readdirSync(parent+'/reviews')){
   const r=read(parent+'/reviews/'+name);if(skip.has(r.id)||r.advisoryReview.verdict!=='revise')continue;
   const input=read(root+'/inputs/'+r.id+'.json'),record=read(r.draftFile),draft=record.draft||record.data;
   if(hash(draft.bodyHtml)!==r.draftBodySha256)throw Error('Reviewed draft changed before repair freeze');
   const permitted=new Set(makeTask(input).payload.permittedLinks);
   const issues=r.advisoryReview.issues.filter(issue=>{
    if(!['wrong_internal_path','wrong_attribution_url'].includes(issue.type))return true;
    const hrefs=[...String(issue.quote).matchAll(/href=["']([^"']+)["']/g)].map(m=>m[1]);
    if(hrefs.length&&hrefs.every(href=>permitted.has(href))){ignored.push({id:r.id,issue,reason:'Already permitted translated-site route or supplied reference URL; differing from the archived literal URL alone is not a defect'});return false}
    return true;
   });
   if(!issues.length)continue;
   rows.push({id:r.id,draftFile:r.draftFile,draftBodySha256:r.draftBodySha256,sourceArchiveSha256:r.archiveSha256,review:{verdict:'revise',issues,notes:r.advisoryReview.notes||[]},nativePublisher:{hasGamingAccounts:false,hasCashier:false,hasIndependentApk:false,umami:true,editorialMessages:{optionalNameMax:80,messageMin:5,messageMax:4000,storedPrivately:true,email:false,attachments:false,publicBoard:false,replyThread:false,guaranteedAnswer:false,messageTextExcludedFromAnalytics:true,formSecurityCookieHours:6}},permittedLinks:[...permitted]});
  }
  save(file,{frozenAt:new Date().toISOString(),rows,ignored,scope:'One finite source-backed description repair after the advisory review; not an automatic approval or publication',publicationAuthorized:false});
 }
 return read(file).rows.map(r=>r.id).filter(id=>!skip.has(id)&&!fs.existsSync(folder+'/drafts/'+id+'.json'));
}`+code.slice(end);
const a=code.indexOf('function previous(id){'),b=code.indexOf('\nasync function revise',a);if(a<0||b<0)throw Error('Prior-draft boundary changed');
code=code.slice(0,a)+`function previous(id){const row=read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id);if(!row)throw Error('Unfrozen repair');const r=read(row.draftFile),draft=r.draft||r.data;if(hash(draft.bodyHtml)!==row.draftBodySha256)throw Error('Frozen prior draft changed');return{file:row.draftFile,draft}}`+code.slice(b);
replaceOnce('return{file,sha256:source.sha256,html:source.html',"const row=read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===input.id);if(!row||source.sha256!==row.sourceArchiveSha256)throw Error('Complete source hash changed');return{file,sha256:source.sha256,html:source.html");
replaceOnce('fallibleAdvisoryReview:review,',"fallibleAdvisoryReview:read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id).review,nativePublisher:read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id).nativePublisher,permittedTranslatedRoutes:read(folder+'/eligible-source-inputs.json').rows.find(r=>r.id===id).permittedLinks,");
replaceOnce('Use the actual full captured subject and retain useful coverage.',`Use the actual full captured subject and retain useful coverage. This is ONE finite correction pass on concrete advisory defects, not another general rewrite. Keep correct prior passages and source-specific tables, procedures and FAQs. A critic can be wrong: reject literal URL/layout preferences, demands to restore omitted unverified hotline numbers, or a misreading of Bengali until-win phrasing. Already permitted translated-site routes are correct even when they differ from the archive path. Supplied official reference URLs may differ from archived vanity URLs. Do not import an asserted rule, studio, law or statistic merely because the critic said it. Repair only supported wording. Correct unsafe first-slash hostname rules, CPF misidentification, imaginary registration/KYC/backend steps, browser/HTTPS/icon safety guarantees, volatility as exact hit rate, every feature state as independent, nominal budget/stake as actual spin forecasts, rollover as a new deposit or guaranteed loss, and source-operator services as this publisher's own services. Preserve source Brazilian numerical examples; make arithmetic assumptions explicit. The publisher stores optional names and messages privately, and Umami exclusion is not deletion. Do not pad with repeated source disclaimers or field lists. No new fact cards, research, fictional customers, tests, licences, local authorities, helplines or keyword targets. Keep required source-image markers exactly once. Return structured article JSON only; never approval or publication.`);
replaceOnce("if(!['completed','failed'].includes(prior.phase))","if(prior.phase!=='completed')");
replaceOnce("phase='waiting-for-description-review'","phase='waiting-for-section-critic'");
replaceOnce('sourceFocusVersion:5','sourceFocusVersion:14');
replaceOnce("scope:'Held source drafts and concrete advisory revisions; reserved/frozen/published articles excluded'","scope:'One finite repair of concrete latest advisory descriptions; accepted/reserved articles excluded; root review required'");
const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
