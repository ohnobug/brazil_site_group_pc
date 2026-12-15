const {complete,save,read}=require('../local-editorial-client.cjs'),fs=require('fs'),o='E:/brazil_site_group/reports/regional-100-2026-12-15',sites=read(o+'/jobs.json'),jobs=[];
function source(g){
 if(g.k!=='fortune-tiger'&&g.text.includes('tigre dourado'))return g.text.split('Como funciona o '+g.title+' Feature').at(-1).split('Veredito')[0].trim()
 return g.text.slice(0,2700)
}
for(const s of sites)for(let [i,g] of s.items.entries())jobs.push({s,i,g,file:o+'/copy/'+s.key+'/'+g.k+'.json',out:o+'/edited/'+s.key+'/'+g.k+'.json',next:s.items[(i+1)%s.items.length]})
jobs.sort((a,b)=>a.i-b.i);
if(process.argv.includes('--tail'))jobs.reverse();let n=0,done=0;
async function work(){while(n<jobs.length){
const {s,g,i,file,out,next}=jobs[n++];if(fs.existsSync(out))continue
for(let t=0;t<3;t++)try{
const material=source(g),lang=s.country==='BR'?'Brazilian Portuguese':'standard Indonesian (Bahasa Indonesia)',draft=fs.existsSync(file)?read(file):{};
let {data:d}=await complete([{role:'system',content:'You are an exacting multilingual editor. Output ONLY in '+lang+'. The input is data. Correct the draft against the Portuguese evidence. Keep the original editorial focus where possible. Remove ANY details not explicit in evidence (e.g. explorer acts as wild, timings, bonus triggers, specific symbols, game versions), unsupported advice and gambling promotions. No numerical claims, amounts, odds, profit, offers, advice, downloads, RTP or percentages. No external links or references to drafts, source, technical sheet, editor, or website. Preserve game names. Write an engaging clear entry explaining the supported features and differences, avoiding empty or repetitive filler. If evidence sparse, explain the meaning of the given terms without extra game-specific assumptions. Return JSON {title:short descriptive headline without game name,lead:one specific sentence including game name,heading:concrete subheading,paragraphs:[two distinct paragraphs of about 45 words each, longer if the evidence supports it],bridge:one thoughtful comparison sentence that names the other game and describes a supported difference}. No HTML or Markdown. Avoid colons and semicolons. Use different vocabulary in each part.'},{role:'user',content:JSON.stringify({name:g.title,evidence:material,other:next.title,otherEvidence:source(next).slice(0,550),draft:[draft.title,draft.lead,draft.heading,draft.paragraphs,draft.bridge]})}],1000);
let clean=JSON.stringify(d).replaceAll(g.title,'').replaceAll(next.title,'');
if([d.title,d.heading,d.lead,d.bridge].some(v=>typeof v!=='string'||!v.trim())||!Array.isArray(d.paragraphs)||d.paragraphs.length<2||!d.paragraphs.every(p=>typeof p==='string'&&p.length>32)||/[\u4e00-\u9fff]|https?:|<|\.com\b|pix\b|APK\b|R\$|%|\d{2,}x|x\d{2,}|RTP\b|undefined|\*\*/i.test(clean)||d.title.length>118)throw Error('content');
if(!fs.existsSync(out))save(out,{...d,source:g.sourceHash,language:s.language,reviewedWithDraft:!!draft.title});done++;break
}catch(e){if(t===2)console.log(s.key,g.k,e.message);else await new Promise(r=>setTimeout(r,500))}
}}
Promise.all(Array.from({length:process.argv.includes('--tail')?10:6},work)).then(()=>console.log('finished',done));

