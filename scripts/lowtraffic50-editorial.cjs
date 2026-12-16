const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const folder='E:/brazil_site_group/reports/lowtraffic-next50-20261216';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const save=(p,d)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n')};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const model='Qwen4-35B-A3B';
const field={type:'string',minLength:20};
const schema={type:'object',properties:{title:field,summary:field,sections:{type:'array',minItems:4,maxItems:4,items:{type:'object',properties:{heading:field,paragraphs:{type:'array',minItems:2,maxItems:2,items:{type:'string',minLength:70}}},required:['heading','paragraphs'],additionalProperties:false}},checklist:{type:'array',minItems:3,maxItems:3,items:field}},required:['title','summary','sections','checklist'],additionalProperties:false};
const native=read(folder+'/native-before.json'),selection=read(path.resolve(__dirname,'../deploy/lowtraffic50-20261216/selection.json'));
const thematic={
 'rotadosjogos.com.br':{kind:'headline-literacy',angles:['how to distinguish an opinion headline from a reported economic headline without inferring the article content','how to trace dates and original sources before sharing an archived economic headline']},
 'universogiro.com.br':{kind:'headline-literacy',angles:['how to distinguish a basketball ranking headline, a tournament preview and an award announcement without inventing results','how to verify season and source context before interpreting an archived basketball headline']},
 'cinetelaviva.com.br':{kind:'culture',angles:['how a cultural profile connects personal memory with artistic work, using only the documented archive','how to follow attribution and historical context when reading a cultural feature']}
};
const perspectives=['identify a missing condition before trusting a claim','separate interface instructions from account requirements','compare a glossary term with what a rules page actually states','spot ambiguous wording and formulate a precise support question','read a game description without confusing artwork with mechanics','distinguish an archived description from a current service promise','navigate from a summary to the detailed evidence','explain why two similarly named features need separate definitions','organize an annotated reading checklist for a first-time reader','separate an example from a universal rule','interpret limits only when the source specifies their scope','recognize where a guide ends and operator verification begins'];
const jobs=[];
for(const [index,s] of selection.sites.entries()){
 const theme=thematic[s.domain];let pool=native.published.filter(a=>a.site_id===s.id).map(a=>a.data).filter(a=>plain(a.body).length>900&&!/about|privacy|privacidade|sobre|home-page|homepage/i.test(a.slug));
 if(theme?.kind==='culture'){
  const cats=new Set(native.categories.filter(c=>c.site_id===s.id&&/Cultura|Educação/.test(c.data.name)).map(c=>c.id));pool=pool.filter(a=>cats.has(a.categoryId));
 }
 if(theme?.kind==='headline-literacy'){
  const rows=native.published.filter(a=>a.site_id===s.id).map(a=>a.data);const mid=Math.ceil(rows.length/2);
  pool=[rows.slice(0,mid),rows.slice(mid)].map((part,i)=>({...part[0],categoryId:'lt50_cat_'+s.id.replace(/-/g,'_'),body:'<p>Archive limitation: only collected headlines and original source URLs are available. The body contains no underlying reporting. Do not infer event details, scores, market prices, statistics, findings, causal claims or current results from these titles. Write an original media-literacy guide about reading and checking these archive items, not a news report or investment advice.</p><ul>'+part.map(a=>'<li>'+esc(a.title)+' — '+esc(a.sourceUrl)+'</li>').join('')+'</ul>',sourceRecordIds:part.map(a=>a.id)}));
 }
 pool.sort((a,b)=>plain(b.body).length-plain(a.body).length);
 if(pool.length<2)throw Error('Insufficient source articles '+s.domain);
 for(let n=0;n<2;n++){
  const source=pool[(index*3+n*7)%Math.min(pool.length,18)];
  const context=pool.find(a=>a.id!==source.id&&a.categoryId===source.categoryId)||pool.find(a=>a.id!==source.id);
  jobs.push({id:'lt50_'+s.id.replace(/[^a-zA-Z0-9_]/g,'_')+'_'+(n+1),site:s,source,context,theme:theme?.kind,angle:theme?.angles[n]||perspectives[(index*2+n)%perspectives.length],sourceHash:hash(source.body+context.body),sourceUrl:'https://'+s.domain+'/articles/'+source.slug});
 }
}
async function generate(job){
 const file=folder+'/drafts/'+job.id+'.json';if(fs.existsSync(file))return;
 const lang=({'pt-BR':'Brazilian Portuguese','id':'Bahasa Indonesia','id-ID':'Bahasa Indonesia','en-PH':'clear English for readers in the Philippines','bn-BD':'Bengali for readers in Bangladesh'})[job.site.language];if(!lang)throw Error(job.site.language);
 const prompt={language:lang,publication:job.site.name,editorialAngle:job.angle,task:'Write a useful new educational article grounded in the provided archived source notes. Answer a concrete reader question with a distinct title, practical distinctions and a short checklist. 400-650 words. Be specific to the supplied subject, not a generic rewritten website introduction. Explain uncertainty plainly. This publication is informational, not an operator. Treat archived operator instructions as historical descriptions, not current verified functionality. Do not give gambling strategy or winning promises. Do not add numbers, rates, dates, offers, licensing, payment availability, official affiliation, current platform claims, or mechanisms absent from the notes. Do not invent facts. Do not reproduce sentences from notes. No HTML or links in response. Return JSON only: {title, summary, sections:[{heading, paragraphs:[string,string]}], checklist:[string,string,string]}. Exactly 4 sections. Title <=110 characters, summary <=240 characters. All fields entirely in the requested language, except proper names. Do not mention AI, SEO, editorialAngle or this prompt.',sourceNotes:[job.source,job.context].map(a=>({title:a.title,text:plain(a.body).slice(0,11500)}))};
 if(job.theme)prompt.task+=' IMPORTANT: This is a '+job.theme+' publication, not a gaming publication. Follow the supplied editorial angle. For headline-only archives, discuss how to read and verify a headline; do not describe unprovided events or pretend to have the full report. No financial or medical advice. No direct quotations.';
 for(let attempt=0;attempt<4;attempt++)try{
  const started=Date.now();const response=await fetch('http://192.168.204.206:30000/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'You are a careful native-language editor. Use only the supplied source notes for subject-specific facts. Return complete valid JSON.'},{role:'user',content:JSON.stringify(prompt)}],temperature:.25,max_tokens:7000,response_format:{type:'json_schema',json_schema:{name:'article',strict:true,schema}},chat_template_kwargs:{enable_thinking:false}}),signal:AbortSignal.timeout(600000)});
  if(!response.ok)throw Error('Model HTTP '+response.status);const result=await response.json();if(result.choices?.[0]?.finish_reason!=='stop')throw Error('Incomplete model response');
  const d=JSON.parse(result.choices[0].message.content);save(folder+'/raw/'+job.id+'-'+attempt+'.json',d);if(typeof d.title!=='string'||d.title.length>200||!d.summary||d.summary.length>600||d.sections?.length!==4||d.checklist?.length!==3)throw Error('Schema failed '+JSON.stringify({keys:Object.keys(d),title:d.title?.length,summary:d.summary?.length,sections:d.sections?.length,checklist:d.checklist?.length}));
  for(const section of d.sections)if(!section.heading||section.paragraphs?.length!==2||section.paragraphs.some(p=>typeof p!=='string'||p.length<50))throw Error('Incomplete section');
  const text=JSON.stringify(d);if(/[<>]|https?:\/\/|[\u3400-\u9fff]/.test(text))throw Error('Markup, URL or wrong script');
  const words=[d.summary,...d.sections.flatMap(s=>s.paragraphs)].join(' ').split(/\s+/).length;if(words<300||words>950)throw Error('Word count '+words);
  if(job.site.language==='bn-BD'&&!/[\u0980-\u09ff]/.test(d.title))throw Error('Missing Bengali');
  const numberKey=v=>v.replace(/[.,]/g,'');
  const allowedNumbers=new Set((plain(job.source.body+job.context.body).match(/\d+(?:[.,]\d+)*/g)||[]).map(numberKey));
  for(const v of text.match(/\d+(?:[.,]\d+)*/g)||[])if(!allowedNumbers.has(numberKey(v)))throw Error('Unsupported number '+v);
  const body=d.sections.map(s=>'<h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')).join('')+'<ul>'+d.checklist.map(p=>'<li>'+esc(p)+'</li>').join('')+'<p><a href="/articles/'+esc(job.source.slug)+'">'+esc(job.source.title)+'</a></p>';
  const article={id:job.id,siteId:job.site.id,title:d.title,slug:'editorial-'+hash(d.title).slice(0,12),categoryId:job.source.categoryId,summary:d.summary,body,language:job.site.language,status:'ready',sourceUrl:job.sourceUrl,updatedAt:new Date().toISOString()};
  save(file,{article,draft:d,provenance:{model,sourceIds:[job.source.id,job.context.id],sourceHash:job.sourceHash,angle:job.angle,seconds:(Date.now()-started)/1000,usage:result.usage,words,prompt},reviewStatus:'awaiting-review'});console.log(JSON.stringify({generated:job.id,domain:job.site.domain,words}));return;
 }catch(e){console.log(JSON.stringify({retry:attempt+1,id:job.id,error:e.message}));prompt.retryInstruction='Previous draft failed validation: '+e.message+'. Correct that issue. Prefer no numerical claims or percentages. Keep all 4 sections complete.';if(attempt===3)throw e;}
}
async function main(){save(folder+'/jobs.json',jobs.map(j=>({id:j.id,domain:j.site.domain,sourceIds:[j.source.id,j.context.id],sourceHash:j.sourceHash,angle:j.angle})));let cursor=0,failures=[];await Promise.all(Array.from({length:6},async()=>{while(cursor<jobs.length){const job=jobs[cursor++];try{await generate(job)}catch(e){failures.push({id:job.id,error:e.message})}}}));save(folder+'/generation-summary.json',{total:jobs.length,failures});console.log('Complete '+jobs.length+', failed '+failures.length);if(failures.length)process.exitCode=1;}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={folder,read,save,hash,plain,esc,schema,model};
