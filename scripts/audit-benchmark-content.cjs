const fs=require('node:fs');
const articles=JSON.parse(fs.readFileSync('reports/benchmark-content-2026-12-04/articles.json','utf8'));
const references=JSON.parse(fs.readFileSync('reports/benchmark-content-2026-12-04/provenance.json','utf8'));
const european=/telemóvel|ficheiro|ecrã|utilizador|descarregar|registo/i;
const issues=[];
for(const a of articles){
 const visible=a.title+' '+a.summary+' '+a.body.replace(/<[^>]*>/g,' ');
 if(a.language!=='pt-BR')issues.push(a.id+': incorrect locale');
 if([...visible].some(c=>c.codePointAt(0)>=0x3400&&c.codePointAt(0)<=0x9fff))issues.push(a.id+': CJK text');
 if(european.test(visible))issues.push(a.id+': European Portuguese vocabulary');
 if(!references.some(p=>p.articleId===a.id&&p.sourceUrl===a.sourceUrl&&fs.existsSync(p.captureFile)))issues.push(a.id+': missing captured reference');
}
if(articles.length!==60||new Set(articles.map(a=>a.siteId)).size!==10)issues.push('Incomplete ten-site content set');
const result={checkedAt:new Date().toISOString(),articles:articles.length,locale:'pt-BR',references:references.length,uniqueSourceUrls:new Set(references.map(p=>p.sourceUrl)).size,issues};
fs.writeFileSync('reports/benchmark-content-2026-12-04/language-audit.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));if(issues.length)process.exitCode=1;
