import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'));
const cache=path.join(root,'.cache');fs.mkdirSync(cache,{recursive:true});
const read=async(url,name)=>{const p=path.join(cache,name);if(fs.existsSync(p))return fs.readFileSync(p,'utf8');const r=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(url+': '+r.status);const s=await r.text();fs.writeFileSync(p,s);return s;};
const clean=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#8217;|&#039;/g,"'").replace(/&nbsp;|\u00a0/g,' ').replace(/&#\d+;/g,'').replace(/\s+/g,' ').trim();
const entries=new Map();const log=[];
const robots=await read('https://basicenglishspeaking.com/robots.txt','robots.txt');
if(/Disallow:\s*\/\s*$/m.test(robots))throw Error('Source robots disallows collection');
for(const letter of [...'abcdefghijklmnopqrstuvw','y-z']){
 const url=`https://basicenglishspeaking.com/${letter}/`;
 const html=await read(url,letter+'.html');
 const section=html.split(/<h1[^>]*>/)[1]?.split(/<footer>/)[0];if(!section)throw Error('Missing word list '+letter);
 let count=0;
 for(const m of section.matchAll(/<a\b[^>]*href=["']?(https:\/\/basicenglishspeaking\.com\/[^\s"'>]+)[^>]*>([\s\S]*?)<\/a>/g)){
  let word=clean(m[2]).toLowerCase();if(!word||word.length>55||/3000|image|lesson/.test(word))continue;
  word=word.replace(/among\(amongst\)/,'among; amongst').replace(/anyone anybody/,'anyone; anybody').replace(/no one nobody/,'no one; nobody').replace('stomachstone','stomach; stone').replace('visiblevision','visible; vision');
  for(let v of word.split(/;|,|\s+\/\s+/)){
   v=v.trim().replace(/\([^)]*\)/g,'').trim();
   if(!/^[a-z][a-z '\-]*$/.test(v))continue;
   entries.set(v,{word:v,slug:v.replace(/[^a-z0-9]+/g,'-'),letter:v[0].toUpperCase(),reference:m[1]});count++;
  }
 }
 log.push({url,count,sha256:crypto.createHash('sha256').update(html).digest('hex')});console.log(letter,count);
 await new Promise(r=>setTimeout(r,450));
}
const tei=await read('https://raw.githubusercontent.com/freedict/fd-dictionaries/master/eng-por/eng-por.tei','eng-por.tei');
const ipa=await read('https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_US.txt','en_US.txt');
const pronunciations=new Map(ipa.split('\n').map(l=>l.split('\t')));
const translations=new Map();let source=tei.slice(0,tei.indexOf('<text>'))+'<text><body>\n';
for(const m of tei.matchAll(/<entry[\s>][\s\S]*?<\/entry>/g)){
 const orth=clean(m[0].match(/<orth[^>]*>([\s\S]*?)<\/orth>/)?.[1]||'').toLowerCase();
 if(!entries.has(orth))continue;
 const quotes=[...m[0].matchAll(/<quote[^>]*>([\s\S]*?)<\/quote>/g)].map(x=>clean(x[1])).filter(Boolean);
 const pron=clean(m[0].match(/<pron[^>]*>([\s\S]*?)<\/pron>/)?.[1]||'');
 translations.set(orth,{meaning:[...new Set(quotes)].slice(0,5).join('; '),pos:clean(m[0].match(/<pos[^>]*>([\s\S]*?)<\/pos>/)?.[1]||''),pron});source+=m[0]+'\n';
}
const words=[...entries.values()].sort((a,b)=>a.word.localeCompare(b.word)).map(w=>{const t=translations.get(w.word);return {...w,meaning:t?.meaning||'',pos:t?.pos||'',ipa:pronunciations.get(w.word)?.trim()||(t?.pron?'/'+t.pron+'/':''),dictionary:!!t};});
fs.mkdirSync(path.join(root,'data'),{recursive:true});
fs.writeFileSync(path.join(root,'data','words.json'),JSON.stringify(words,null,2));
fs.writeFileSync(path.join(root,'data','dictionary-source.tei'),source+'</body></text></TEI>');
fs.writeFileSync(path.join(root,'data','collection.json'),JSON.stringify({collectedAt:new Date().toISOString(),source:'https://basicenglishspeaking.com/3000-most-common-words/',pages:log,total:words.length,missingMeaning:words.filter(w=>!w.meaning).map(w=>w.word),missingIPA:words.filter(w=>!w.ipa).map(w=>w.word)},null,2));
for(const [url,name] of [['https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/LICENSE','IPA-LICENSE.txt'],['https://raw.githubusercontent.com/spdx/license-list-data/main/text/GPL-2.0-or-later.txt','GPL-2.0.txt']]){let s=await read(url,name);fs.writeFileSync(path.join(root,'data',name),s);}
console.log(JSON.stringify({total:words.length,missingMeaning:words.filter(w=>!w.meaning).length,missingIPA:words.filter(w=>!w.ipa).length}));
