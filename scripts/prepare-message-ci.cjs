const fs=require('node:fs');
fs.mkdirSync('reports/site-messages-2026-12-09',{recursive:true});
let code=fs.readFileSync('scripts/ci-regional-editorial.cjs','utf8');
code=code.replaceAll('reports/regional-editorial-2026-12-09','reports/site-messages-2026-12-09').replaceAll("variant==='pc-compat'?'codex/regional-editorial-assets-20261209':'codex/regional-editorial-20261209'","'codex/site-messages-20261209'").replace("'-editorial'+(variant==='pc-compat'?'-compat':'')+'-20261209'","'-messages-20261209'");
fs.writeFileSync('scripts/ci-site-messages.cjs',code);
