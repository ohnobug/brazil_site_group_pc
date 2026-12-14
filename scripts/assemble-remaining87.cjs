const {F,R,q,pol,records,read,save,hash,fs,Q}=require('./remaining87.cjs'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio'),pages=read(R+'/remaining-policy-clause-translations/queue.json').pages;
if(fs.existsSync(F+'/patches.json'))throw Error('Frozen');
for(let [i,r] of records.entries()){
const {input:x,source:s}=r.job;let draft,review;
if(i<79){
let j=q[i],prior=read(Q+'/reviews/'+r.id+'.json'),file=F+'/edits/'+i+'.json',edits=fs.existsSync(file)?read(file).edits:[];
if(hash(j.finalDraft.bodyHtml)!==prior.bodySha256||prior.issues.length&&!edits.length)throw Error('Review mismatch '+i);
let body=j.finalDraft.bodyHtml;
for(let {from,to} of edits){if(!body.includes(from)){from=from.replace(/^<p>|<\/p>$/g,'');to=to.replace(/^<p>|<\/p>$/g,'')}if(!from||!body.includes(from))throw Error('Unmatched edit '+i);body=body.replace(from,()=>to)}
body=body.replace(/supplied (studio feature excerpt|PG Soft studio excerpt|studio excerpt|catalogue excerpt|catalogue|sources|rule|short excerpt|excerpt)/gi,(_,v)=>v.includes('studio')||v.includes('catalogue')?'studio description':v).replace(/confirmed or supplied here/g,'confirmed here').replace(/comparison is supplied/g,'comparison is given');
draft={...j.finalDraft,bodyHtml:body};review={prior:prior.decision,edits:edits.length};
}else{
let pg=pages.find(a=>a.articleId===r.id),host=new URL(x.sourceUrl).hostname,t=pg.kind==='terms'?'ব্যবহারের শর্ত':'গোপনীয়তা নীতি';
if(pg.sourceSha256!==s.sha256)throw Error('source');
let parts=pg.clauses.map((c,k)=>{let b=read(c.translationJobId?R+'/remaining-policy-clause-root-reviewed/'+c.translationJobId+'.json':c.reuseHint.reviewedClauseFile);if(hash(b.bodyHtml)!==b.bodySha256||!c.translationJobId&&!c.exactBrandOnlyTextMatched)throw Error('clause');return '<h2>'+(b.headingBn||String(k+1).replace(/\d/g,a=>'০১২৩৪৫৬৭৮৯'[a])+'. '+b.title)+'</h2>'+b.bodyHtml.replaceAll('{{SITE_NAME}}',x.siteName)});
const intro='<h2>সংরক্ষিত নথি কীভাবে পড়বেন</h2><p><a href="'+x.sourceUrl+'">'+host+' সাইটের '+t+'</a> বাংলায় নিচে দেওয়া হলো। এখানে উল্লিখিত প্রতিষ্ঠান, যোগাযোগের ঠিকানা ও ব্রাজিলের আইনি বিধান মূল নথির অংশ। এগুলো '+x.siteName+'-এর নিজস্ব সেবার শর্ত নয়। এই সাইট সম্পর্কে প্রশ্ন বা সংশোধন পাঠাতে <a href="/contact">বার্তা দিন</a>।</p>';
let app=s.text.includes('V3.1.0')?'<p>সংরক্ষিত পাতায় অ্যাপের সংস্করণ V3.1.0, আকার 31,4 MB ও রেটিং 4,9 দেখানো হয়েছিল। সেখানে Android-এর জন্য APK এবং iPhone-এর জন্য ওয়েব শর্টকাটের উল্লেখ আছে। এগুলো সেই সময়ের বিবরণ।</p>':'';
draft={language:x.language,title:x.siteName+' ও '+host+'-এর '+t+' আলাদা করে পড়ুন',summary:x.siteName+' পাঠকদের জন্য নিজস্ব নিয়ম এবং '+host+' সাইটের সংরক্ষিত নথির '+parts.length+'টি ধারার বাংলা ব্যাখ্যা।',bodyHtml:x.original.body+intro+s.images.map((_,k)=>'<p>[[IMAGE:'+k+']]</p>').join('')+parts.join('')+app};
review={clauses:parts.length,assembledFromReviewedTranslations:true};
}
let $=load(draft.bodyHtml),words=draft.bodyHtml.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length;
if(/{{|cơ|\[object Object\]|undefined/.test(draft.bodyHtml)||!draft.bodyHtml.includes(x.sourceUrl)||s.images.some((_,k)=>draft.bodyHtml.split('[[IMAGE:'+k+']]').length!==2))throw Error('content '+i);
if(words<s.words)console.log('short',i,words,s.words);
r.bodySha256=hash(draft.bodyHtml);save(r.file,{draft,review:{...review,decision:'pass',issues:[]},checks:{words,bodySha256:r.bodySha256}});
}
save(F+'/promotion-expected.json',read(F+'/native-before.json').images);save(F+'/frozen-candidates.json',{records});
