import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {groundingIssues}=createRequire(import.meta.url)('../scripts/local-editorial-guards.cjs');
const audit=(body,facts=[])=>groundingIssues({kind:'game'},{title:'Reading guide',summary:'Reference notes',bodyHtml:body},{approvedFacts:facts.map(text=>({text}))});

test('unverified game percentages are rejected in Bengali and Arabic digits as well as Latin digits',()=>{
 for(const number of ['96.48%','৯৬.৪৮%','٩٦.٤٨%','۹۶.۴۸%'])assert.ok(audit('<p>RTP '+number+'</p>').some(i=>i.type==='unverified-game-parameter'),number);
});
test('a Bengali hotline label and digits cannot bypass the unverified-contact check',()=>{
 assert.ok(audit('<p>হেল্পলাইন ১০৯৯</p>').some(i=>i.type==='unverified-contact'));
});
test('an approved layout written as words is accepted when the article uses Bengali digits',()=>{
 assert.equal(audit('<p>৩×৩</p>',['Three reels and three rows.']).length,0);
});
test('a multiplier cannot be justified by a matching numeric suffix in a different multiplier',()=>{
 assert.ok(audit('<p>56x</p>',['Multiplier symbols can combine up to 256x.']).some(i=>i.type==='unverified-game-parameter'));
 assert.equal(audit('<p>২৫৬x</p>',['Multiplier symbols can combine up to 256x.']).length,0);
});
