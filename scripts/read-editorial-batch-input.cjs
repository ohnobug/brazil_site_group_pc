// Bounded read-only chunks prevent tool-output truncation from hiding article text.
const fs=require('fs'),crypto=require('crypto'),{root,read}=require('./local-editorial-client.cjs');
const [batch,id,kind='draft',startText='0',lengthText='11000']=process.argv.slice(2),start=Number(startText),length=Number(lengthText);
if(!/^\d{2}$/.test(batch||'')||!read(root+'/batches/'+batch+'/candidates.json').ids.includes(id)||!['draft','source'].includes(kind)||!Number.isInteger(start)||start<0||!Number.isInteger(length)||length<1||length>12000)throw Error('Expected batch, reserved article ID, draft/source and bounded offset/length');
const folder=root+'/batches/'+batch,record=read(folder+(kind==='draft'?'/review-inputs/':'/source-archives/')+id+'.json'),draft=record.draft||record.data,text=kind==='draft'?draft.bodyHtml:record.text,end=Math.min(text.length,start+length);
if(start>=text.length)throw Error('Read offset exceeds content');
console.log(JSON.stringify({id,kind,...(kind==='draft'?{title:draft.title,summary:draft.summary}:{}),sha256:crypto.createHash('sha256').update(text).digest('hex'),start,end,totalCharacters:text.length,nextStart:end<text.length?end:null,marksReadOrApproves:false}));
console.log(text.slice(start,end));
