const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const text=fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch2-certificates-20261211.cjs','utf8').replaceAll('C:/Users/22815/.codex/worktrees/ph-bd-portals-20261208/pc',root.replaceAll('\\','/')).replaceAll('batch2','batch3').replaceAll('indo2','indo3').replaceAll('2026-12-11','2026-12-12').replaceAll('20261211','20261212');
fs.writeFileSync(root+'/scripts/certificates-indonesia-batch3.cjs',text);
