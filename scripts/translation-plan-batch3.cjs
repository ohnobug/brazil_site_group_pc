const fs=require('fs');
const s=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch3-source-content-20261212.json'));
const cache=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch3-translation-cache-20261212.json'));
const keys=new Set(s.records.filter(r=>!['home','policy'].includes(r.kind)).flatMap(r=>[...r.bodyTemplate.matchAll(/@@T_([a-f0-9]{24})@@/g)].map(m=>m[1])));
fs.writeFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch3-required-keys-20261212.json',JSON.stringify([...keys]));
let src=fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch2-localize-launch-20261211.cjs','utf8').replaceAll('batch2','batch3').replaceAll('20261211','20261212');
fs.writeFileSync('scripts/launch-indonesia-batch3-localize.cjs',src);
const missing=s.segments.filter(r=>keys.has(r.key)&&!cache[r.key]);console.log(JSON.stringify({required:keys.size,cached:keys.size-missing.length,missing:missing.length,characters:missing.reduce((n,r)=>n+r.source.length,0),perSite:s.sites.map(p=>({domain:p.domain,kinds:s.records.filter(r=>r.siteId===p.id).reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{})}))}));
