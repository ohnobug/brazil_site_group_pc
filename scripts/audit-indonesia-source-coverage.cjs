// Independent comparison against the archived rendered DOM, not just page totals.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const root=path.resolve('reports/indonesia-portals-2026-12-07'),read=n=>JSON.parse(fs.readFileSync(path.join(root,n+'.json'),'utf8'));
const mapping=read('mapping').sites,seed=read('seed'),provenance=read('provenance');
const extracted=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-source-content-20261207.json','utf8'));
const translations=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-translation-cache-20261207.json','utf8'));
const overrides=require('./indonesia-translation-overrides.json').bySource;
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),norm=s=>s.replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim(),compact=s=>s.replace(/\s+/g,'');
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const results=[],missing=[],links=[];
for(const site of mapping){
 const folder=path.join('E:/brazil_site_group/competitor-mirrors/2026-12-04',site.reference),manifest=JSON.parse(fs.readFileSync(path.join(folder,'_mirror/manifest.json'),'utf8'));
 const known=new Set(manifest.pages.flatMap(p=>[p.url,p.finalUrl].filter(Boolean).map(u=>{try{return new URL(u).pathname;}catch{return ''}})));
 const localRecords=extracted.records.filter(r=>r.siteId===site.id),mask=s=>s.replace(new RegExp(escapeRE(site.reference),'gi'),'[[REF_DOMAIN]]').replace(new RegExp('\\b'+escapeRE(site.reference.split('.')[0])+'\\b','gi'),'[[REF_NAME]]');
 const localize=s=>s.replaceAll('[[REF_NAME]]',site.reference.split('.')[0]).replaceAll('[[REF_DOMAIN]]',site.reference);
 for(const record of localRecords){
  const html=fs.readFileSync(path.join(folder,record.sourceFile),'utf8'),$=load(html),ledger=provenance.pages.find(p=>p.siteId===site.id&&p.sourceFile===record.sourceFile),article=seed.articles.find(a=>a.id===ledger.articleId);
  if(sha(html)!==ledger.sourceSha256)throw Error('Archived original changed: '+site.domain+record.sourceFile);
  $('a[href],[data-href],[data-url],[onclick]').each((_i,node)=>{for(const attr of ['href','data-href','data-url','onclick']){const value=$(node).attr(attr);if(!value)continue;const candidates=attr==='onclick'?[...value.matchAll(/['"]([^'"]+)['"]/g)].map(m=>m[1]):[value];for(const candidate of candidates){try{const u=new URL(candidate,record.sourceUrl);if(!['http:','https:'].includes(u.protocol)||!(u.hostname===site.reference||u.hostname.endsWith('.'+site.reference))||/\.(?:css|js|png|jpg|jpeg|webp|gif|svg|ico|pdf|apk|zip|woff2?|ttf|json|xml|txt)$/i.test(u.pathname))continue;if(!known.has(u.pathname)&&!known.has(u.pathname+'index.html')&&!known.has(u.pathname.replace(/\/index\.html$/,'/')))links.push({domain:site.domain,sourcePage:record.sourceUrl,url:u.href});}catch{}}}});
  const sourceTitle=norm($('h1').first().text())||norm(manifest.pages.find(p=>p.file===record.sourceFile)?.title||$('title').text());
  let scope=$('main').first();if(!scope.length)scope=$('article').first();if(!scope.length)scope=$('body');
  const excluded=scope.find('script,style,noscript,nav,svg,canvas,iframe,video,audio,source,link,meta,template,[aria-hidden="true"]');
  const excludedCounts={navigation:scope.find('nav').length,scriptsAndStyles:scope.find('script,style').length,hidden:scope.find('[aria-hidden="true"]').length};excluded.remove();
  const mainTitle=norm(scope.find('h1').first().text());
  scope.find('h1').first().remove();
  let textSegments=0;const expectedKeys=[];
  function translate(text,where){const original=norm(text);if(!original)return '';if(!/[\p{L}]/u.test(original))return original;const source=mask(original),key=sha(source).slice(0,24);expectedKeys.push(key);textSegments++;if(!Object.hasOwn(translations,key)&&!Object.hasOwn(overrides,source)){missing.push({domain:site.domain,file:record.sourceFile,where,source,key});return '';}return localize(Object.hasOwn(overrides,source)?overrides[source]:translations[key]);}
  function walk(node){if(node.type==='text')return translate(node.data,'body text');if(node.type!=='tag')return '';if(['input','textarea'].includes(node.name))return translate(node.attribs?.placeholder||node.attribs?.['aria-label']||'','form label');if(node.name==='img')return '';return (node.children||[]).map(walk).join('');}
  const expectedText=(scope[0].children||[]).map(walk).join('');
  const target=load(article.body,null,false),actualText=target.root().text();
  const paragraphTags=['p','li','td','th','dt','dd','h2','h3','h4','h5','h6','figcaption','summary'];
  const counts=dom=>Object.fromEntries(paragraphTags.map(tag=>[tag,dom.find(tag).filter((_i,n)=>norm(load(n).text()).length>0).length]));
  const originalCounts=counts(scope),targetCounts=counts(target.root());
  const missingStructures=paragraphTags.filter(tag=>targetCounts[tag]<originalCounts[tag]);
  const titleTranslation=translate(sourceTitle,'page title');
  const titleMatches=article.title===titleTranslation||article.title===titleTranslation.slice(0,200);
  const titleTruncated=titleTranslation.length>200;
  const bodyMatches=compact(expectedText)===compact(actualText);
  const row={domain:site.domain,file:record.sourceFile,sourceUrl:record.sourceUrl,articleId:article.id,sourceWords:record.sourceWords,bodyTextSegments:textSegments-1,originalCounts,targetCounts,bodyMatches,titleMatches,titleTruncated,sourceTitleMatchesMain:!mainTitle||sourceTitle===mainTitle,allBodyKeysRecorded:expectedKeys.every(k=>record.translationKeys.includes(k)),missingStructures,excludedCounts};
  row.passed=row.bodyMatches&&row.titleMatches&&!row.titleTruncated&&row.sourceTitleMatchesMain&&row.allBodyKeysRecorded&&!missingStructures.length;
  if(!row.passed)row.diagnostic={expectedLength:compact(expectedText).length,actualLength:compact(actualText).length,expectedStart:expectedText.slice(0,200),actualStart:actualText.slice(0,200)};
  results.push(row);
 }
}
const uniqueLinks=[...new Map(links.map(r=>[r.url,r])).values()];
const sumCounts=rows=>Object.fromEntries(['p','li','td','th','dt','dd','h2','h3','h4','h5','h6','figcaption','summary'].map(tag=>[tag,{source:rows.reduce((n,r)=>n+r.originalCounts[tag],0),translated:rows.reduce((n,r)=>n+r.targetCounts[tag],0)}]));
const report={checkedAt:new Date().toISOString(),basis:'2026-12-04 Playwright-rendered source archive; first main/article scope, native visible article text, heading moved to page title; navigation/scripts/hidden embeds excluded',sites:30,pages:results.length,passed:results.filter(r=>r.passed).length,structureCounts:sumCounts(results),missingTranslationSegments:missing,uncapturedInternalLinks:uniqueLinks,perSite:mapping.map(s=>({domain:s.domain,reference:s.reference,pages:results.filter(r=>r.domain===s.domain).length,passed:results.filter(r=>r.domain===s.domain&&r.passed).length,sourceWords:results.filter(r=>r.domain===s.domain).reduce((n,r)=>n+r.sourceWords,0),structureCounts:sumCounts(results.filter(r=>r.domain===s.domain))})),results};
fs.writeFileSync(path.join(root,'source-coverage-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sites:30,pages:report.pages,passed:report.passed,missingSegments:missing.length,uncapturedLinks:uniqueLinks.length,failures:results.filter(r=>!r.passed).slice(0,8)},null,2));
if(report.passed!==1021||missing.length)process.exitCode=1;
