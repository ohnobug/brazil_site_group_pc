const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const folder='reports/indonesia-batch2-2026-12-11';
const seed=JSON.parse(fs.readFileSync(folder+'/seed.json','utf8')),profiles=Object.values(require('../src/generated/indonesia-batch2.json'));
const source=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch2-source-content-20261211.json','utf8'));
const content=JSON.parse(fs.readFileSync(folder+'/content-audit.json','utf8'));
const ledger=JSON.parse(fs.readFileSync(folder+'/provenance.json','utf8'));
const sourceStrings=new Map(source.segments.map(s=>[s.key,s.source]));
const verifiedGames={dragon:{url:'https://www.pgsoft.com/en/games/52/'},bass:{url:'https://www.pragmaticplay.com/en/news/pragmatic-play-turns-fishing-to-spins-in-big-bass-bonanza/'}};
const issues=[],results=[];
if(!content.translationComplete)issues.push({type:'translation-incomplete',missing:content.requiredSegments-content.translatedSegments});
const foreign=/\b(?:PIX|CPF|CNPJ|ANPD|LGPD|Brasil|Brazilian|Brazil|brasileir[oa]s?)\b|ব্রাজিল|পিক্স(?!েল)|সিপিএফ|সিএনপিজে|R\$\s*\d|\+55\s*\(?\d{2}|\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/i;
const portuguese=/\b(?:cadastro|saque|depósito|usuário|jogando|português|privacidade)\b/i;
for(const p of profiles){
 const site=seed.sites.find(s=>s.id===p.id),articles=seed.articles.filter(a=>a.siteId===p.id);
 if(!site||site.language!==p.language||site.timezone!==p.timezone||articles.length!==p.entries.length)issues.push({domain:p.domain,type:'identity-or-page-count'});
 let words=0;
 for(const e of p.entries){
  const a=articles.find(a=>a.id===e.id);if(!a){issues.push({domain:p.domain,type:'article-missing',id:e.id});continue;}
  const $=load(a.body,null,false),text=$.text(),visible=a.title+' '+a.summary+' '+text+' '+$('img').map((i,n)=>$(n).attr('alt')||'').get().join(' ');words+=text.split(/\s+/).length;
  if(/[\u3400-\u9fff\u0980-\u09ff]/.test(visible))issues.push({id:a.id,type:'unexpected-script'});
  if(a.language!==p.language)issues.push({id:a.id,type:'language-tag'});
  if(/@@T_|@@LINK_|\[\[REF_|\[\[NUM_/.test(visible))issues.push({id:a.id,type:'unresolved-token'});
  if(foreign.test(visible))issues.push({id:a.id,type:'foreign-market-copy',sample:visible.match(foreign)?.[0]});
  if(portuguese.test(visible))issues.push({id:a.id,type:'portuguese-residue',sample:visible.match(portuguese)?.[0]});
  if(/<script\b|<iframe\b|<form\b|\son\w+=/i.test(a.body))issues.push({id:a.id,type:'unsafe-embedded-source'});
  const original=source.records.find(r=>r.siteId===p.id&&r.sourcePath===e.sourcePath);
  const raw=original?.bodyTemplate.replace(/@@T_([a-f0-9]{24})@@/g,(_m,k)=>sourceStrings.get(k)||'')||'';
  if(e.kind==='game'&&raw.includes('Tigre da Sorte')&&!e.sourcePath.includes('fortune-tiger')&&!ledger.pages.find(r=>r.articleId===a.id)?.officialReference)issues.push({id:a.id,type:'mismatched-source-game-template'});
  if(e.kind==='game'&&/id="src-(?:nota|ranking|avaliacao)/i.test(a.body))issues.push({id:a.id,type:'unverified-source-review-score'});
  $('img').each((i,n)=>{const src=$(n).attr('src');if(!src?.startsWith('/nusantara2/source/'+p.key+'/')||!fs.existsSync('public'+src))issues.push({id:a.id,type:'invalid-image',src});});
  $('a').each((i,n)=>{const href=$(n).attr('href')||'';const target=href.split('#')[0];if(Object.values(verifiedGames).some(f=>f.url===href))return;if(!target.startsWith('/')||!p.entries.some(e=>e.path===target))issues.push({id:a.id,type:'cross-site-or-missing-link',href});});
  if(p.language==='bn-BD'&&!/[\u0980-\u09ff]/.test(visible))issues.push({id:a.id,type:'bengali-script-missing'});
 }
 results.push({domain:p.domain,country:p.country,language:p.language,pages:articles.length,sourcePages:source.records.filter(r=>r.siteId===p.id).length,words,reference:p.reference});
}
for(const image of ledger.images){const bytes=fs.readFileSync(path.join('public',image.src));if(crypto.createHash('sha256').update(bytes).digest('hex')!==image.sha256)issues.push({type:'source-image-hash',src:image.src});}
const result={checkedAt:new Date().toISOString(),sites:profiles.length,pages:seed.articles.length,images:ledger.images.length,verifiedGameRewrites:ledger.pages.filter(r=>r.officialReference).length,officialGameReferences:Object.keys(verifiedGames).length,translationComplete:content.translationComplete,issues,results,passed:!issues.length};
fs.writeFileSync(folder+'/regional-content-quality.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,results:undefined,issues:issues.slice(0,30)}));if(issues.length)process.exitCode=1;
