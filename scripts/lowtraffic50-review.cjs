const fs=require('fs');const {folder,read,save,plain,schema,model,esc}=require('./lowtraffic50-editorial.cjs');
const reviewSchema={type:'object',properties:{approved:{type:'boolean'},issues:{type:'array',items:{type:'string'},maxItems:6}},required:['approved','issues'],additionalProperties:false};
async function call(prompt,format,tokens){
 const r=await fetch('http://192.168.204.206:30000/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'You are a strict factual editor. Use only supplied source notes. Return complete valid JSON.'},{role:'user',content:JSON.stringify(prompt)}],temperature:.1,max_tokens:tokens,response_format:{type:'json_schema',json_schema:{name:'editorial_review',strict:true,schema:format}},chat_template_kwargs:{enable_thinking:false}}),signal:AbortSignal.timeout(600000)});
 if(!r.ok)throw Error('Review HTTP '+r.status);let d=await r.json();if(d.choices?.[0]?.finish_reason!=='stop')throw Error('Review incomplete');return JSON.parse(d.choices[0].message.content);
}
async function review(file){
 let d=read(folder+'/drafts/'+file);if(d.reviewStatus==='approved')return;
 for(let pass=0;pass<3;pass++){
  let result=await call({task:'Fact check this draft against ONLY the supplied notes. Approve if subject-specific statements are supported or clearly attributed as archived descriptions. General reading/checklist advice is allowed. Reject invented mechanisms, unsupported numbers, invented guarantees, misleading current availability or factual conflations. Do not reject just for style or for failing to restate every source detail. Give concise concrete issues only. Sources may themselves be archived; the draft must not upgrade them to verified current promises.',draft:d.draft,sources:d.provenance.prompt.sourceNotes},reviewSchema,1800);
  save(folder+'/reviews/'+d.article.id+'-'+pass+'.json',result);
  if(result.approved){d.reviewStatus='approved';d.reviewedAt=new Date().toISOString();d.reviewPass=pass;save(folder+'/drafts/'+file,d);console.log(JSON.stringify({approved:d.article.id,pass}));return;}
  console.log(JSON.stringify({revision:d.article.id,issues:result.issues}));
  if(pass===2)throw Error('Unresolved factual review '+d.article.id);
  let revised=await call({...d.provenance.prompt,previousDraft:d.draft,requiredCorrections:result.issues,task:d.provenance.prompt.task+' Revise the draft to address every required correction. Remove unsupported details rather than replacing them with speculation.'},schema,7000);
  if(revised.sections?.length!==4||revised.sections.some(s=>s.paragraphs?.length!==2)||!revised.summary||revised.title.length>200||revised.summary.length>1000||/[<>]|https?:\/\/|[\u3400-\u9fff]/.test(JSON.stringify(revised)))throw Error('Revision schema or language validation');
  let words=revised.sections.flatMap(s=>s.paragraphs).join(' ').split(/\s+/).length;if(words<280||words>1000)throw Error('Revision length '+words);
  d.draft=revised;d.article.title=revised.title;d.article.summary=revised.summary;d.article.body=revised.sections.map(s=>'<h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')).join('')+'<ul>'+revised.checklist.map(s=>'<li>'+esc(s)+'</li>').join('')+'<p><a href="'+esc(d.article.sourceUrl)+'">'+esc(d.provenance.prompt.sourceNotes[0].title)+'</a></p>';
  d.provenance.revised=true;save(folder+'/drafts/'+file,d);
 }
}
async function main(){const files=fs.readdirSync(folder+'/drafts').filter(f=>f.endsWith('.json'));let cursor=0,failures=[];await Promise.all(Array.from({length:4},async()=>{while(cursor<files.length){let f=files[cursor++];try{await review(f)}catch(e){failures.push(e.message);console.log(JSON.stringify({failed:f,error:e.message}))}}}));save(folder+'/review-summary.json',{total:files.length,failures});if(failures.length)process.exitCode=1;}
main();
