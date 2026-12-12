const fs=require('fs'),path=require('path'),crypto=require('crypto'),dns=require('dns/promises');
const {folder}=require('./batch3-tools.cjs'),domains=require('./indonesia-batch3-domains-20261212.json');
const runtime=require(folder+'/runtime-before.json'),production=require(folder+'/production-before.json');
const host=v=>{try{return new URL(v).hostname.replace(/^www\./,'')}catch{return ''}};
const used=new Set([...runtime.native.sites,...production.native.sites].map(s=>host(s.referenceUrl)).filter(Boolean));
for(const f of ['E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/mapping.json','E:/brazil_site_group/reports/indonesia-batch2-2026-12-11/mapping.json']){
 const rows=JSON.parse(fs.readFileSync(f)).sites;for(const s of rows)if(s.reference)used.add(s.reference);
}
const archive='E:/brazil_site_group/competitor-mirrors/2026-12-04',all=JSON.parse(fs.readFileSync(archive+'/summary.json')).sites;
const candidates=all.filter(s=>!used.has(s.domain)&&s.status==='complete'&&s.pages>=12&&s.pages<=60).sort((a,b)=>a.failedAssets-b.failedAssets||b.pages-a.pages||a.domain.localeCompare(b.domain));
if(candidates.length<30)throw Error('Not enough complete unused sources');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const chosen=candidates.slice(0,30).sort((a,b)=>sha(a.domain).localeCompare(sha(b.domain)));
if(domains.some(d=>[...runtime.native.sites,...production.native.sites].some(s=>s.domain===d)))throw Error('A target domain already exists');
const sites=domains.map((domain,i)=>{const key=domain.split('.')[0],source=chosen[i];return {id:'indo3_'+key,key,domain,name:key.replace(/(jackpot|spin|kasino|reel|slot|bet|koin|putar)/g,' $1 ').trim().replace(/\s+/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),reference:source.domain,referenceUrl:'https://'+source.domain+'/',language:'id-ID',timezone:'Asia/Jakarta',country:'ID',layout:i%12,palette:i%15,sourcePages:source.pages}});
if(new Set(sites.map(s=>s.reference)).size!==30||sites.some(s=>used.has(s.reference)))throw Error('Source reuse');
fs.writeFileSync(folder+'/mapping.json',JSON.stringify({createdAt:new Date().toISOString(),host:'46.250.237.49',candidatePool:candidates.length,usedArchiveSourcesExcluded:all.filter(s=>used.has(s.domain)).length,sites},null,2)+'\n');
fs.writeFileSync(folder+'/source-candidates.json',JSON.stringify({archived:all.length,usedSources:used.size,unusedComplete:all.filter(s=>!used.has(s.domain)&&s.status==='complete').length,structuredCandidates:candidates.length,candidates},null,2)+'\n');
fs.writeFileSync(folder+'/.gitignore','seed.json\nprovenance.json\n*.log\nscreenshots/\n');
console.log(JSON.stringify({sites:30,candidates:candidates.length,unusedComplete:all.filter(s=>!used.has(s.domain)&&s.status==='complete').length,pages:sites.reduce((n,s)=>n+s.sourcePages,0),references:sites.map(s=>s.reference)}));
(async()=>{const resolver=new dns.Resolver({timeout:3000,tries:1});const out=[];let next=0;await Promise.all(Array.from({length:5},async()=>{for(;;){const domain=domains[next++];if(!domain)return;const row={domain};for(const t of ['A','NS'])try{row[t]=await resolver.resolve(domain,t)}catch(e){row[t]=e.code}out.push(row)}}));fs.writeFileSync(folder+'/domain-preflight.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({dns:out}));})().catch(e=>{console.error(e);process.exitCode=1});
