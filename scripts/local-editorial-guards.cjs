// Conservative publication-readiness checks, independent of model verdicts.
// A competitor's own wording is not verification of current game parameters,
// laws, support contacts, timings, app availability or operator services.
function groundingIssues(input,draft,payload){
 const digitValue=c=>{const n=c.codePointAt(0);return String(n>=0x09e6&&n<=0x09ef?n-0x09e6:n>=0x0660&&n<=0x0669?n-0x0660:n-0x06f0);};
 const text=[draft.title,draft.summary,draft.bodyHtml].join(' ').replace(/<[^>]+>/g,' ').replace(/[০-৯٠-٩۰-۹]/g,digitValue),facts=payload.approvedFacts.map(f=>f.text).join(' '),issues=[];
 if(input.kind==='game'){
  const numberWords={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10},normalize=s=>s.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g,w=>numberWords[w]).replace(/\s+by\s+|×/g,'x').replace(/(?<=\d),(?=\d)/g,'.'),normalizedFacts=normalize(facts);
  const layouts=[...normalizedFacts.matchAll(/(\d+)[\s-]*(?:reels?|columns?)[\s,]*(?:and\s+|with\s+)?(\d+)[\s-]*rows?/g)].map(m=>m[1]+'x'+m[2]);
  const metrics=text.match(/\b\d+(?:[.,]\d+)?\s*%|\b(?:19|20)\d{2}\b|\b\d+\s*[x×]\s*\d+\b|\b\d[\d,.]*\s*x\b/gi)||[];
  for(const metric of [...new Set(metrics)]){const value=normalize(metric).replace(/\s+/g,''),escaped=value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),present=new RegExp('(?:^|[^0-9])'+escaped+'(?:[^0-9]|$)').test(normalizedFacts.replace(/\s+/g,''));if(!present&&!layouts.includes(value))issues.push({quote:metric,type:'unverified-game-parameter',reason:'A numeric game parameter or release year requires an approved primary fact. A competitor data card, even with a disclaimer, does not verify it.'});}
 }
 if(/(?:hotline|helpline|crisis|NCMH|lifeline|হেল্পলাইন|হটলাইন|মানসিক স্বাস্থ্য)[\s\S]{0,100}\d{3,}/i.test(text))issues.push({quote:'Unverified help-line contact',type:'unverified-contact',reason:'Do not introduce hotline numbers or crisis-service claims from translated source content. They require separate authoritative verification and are not part of this task evidence.'});
 if(/(?:usually|typically|normally)\s+(?:less than|within)|(?:response|review|withdrawal)\s+(?:takes?|within)\s+\d/i.test(text))issues.push({quote:'Unverified processing-time promise',type:'operator-promise',reason:'No operator response, account-review or payment deadline has been verified for this information website.'});
 if(/(?:stores? only (?:the |a )?(?:web )?address|does not install any program)/i.test(text))issues.push({quote:'Home-screen install assertion',type:'unverified-browser-behavior',reason:'A home-screen entry does not establish an independent app; installation behavior varies by browser and site manifest. Do not claim that every prompt only stores a URL or installs no software.'});
 if(/href=["']\/(?:accounts|payments)\/[^"']*["'][^>]*>\s*(?:<strong>)?\s*(?:Login|Register|Cashier|Deposit|Withdraw)\s*(?:<\/strong>)?\s*<\/a>/i.test(draft.bodyHtml))issues.push({quote:'Operator action label on an information-guide link',type:'misleading-internal-link',reason:'Internal account and payment routes are explanatory articles, not account login, registration, cashier, deposit or withdrawal actions. Use an accurate guide label.'});
 return issues;
}
module.exports={groundingIssues,policyVersion:3};
