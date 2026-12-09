/* Adapt the existing verified PC-only release workflow; never mutate the original job. */
const fs=require('fs'),path=require('path');
const root=path.resolve('.').replaceAll('\\','/'),folder=root+'/reports/sixty-distinct-design-2026-12-09/',source='E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/';
let code=fs.readFileSync('E:/brazil_site_group/.codex-tmp/ph-bd-release-20261208.cjs','utf8');
code=code.replace("const root='C:/Users/22815/.codex/worktrees/ph-bd-portals-20261208/pc',folder=root+'/reports/ph-bd-portals-2026-12-08/';",`const root=${JSON.stringify(root)},folder=${JSON.stringify(folder)},source=${JSON.stringify(source)};`)
 .replace("folder+'regional-content-quality.json'","source+'regional-content-quality.json'")
 .replace("folder+'provenance.json'","source+'provenance.json'")
 .replace("folder+'runtime-before.json'","source+'runtime-before.json'")
 .replaceAll('ph-bd-candidate-20261208','sixty-distinct-candidate-20261209')
 .replaceAll('ph-bd-portals-20261208','sixty-distinct-design-20261209')
 .replace("['PC_IMAGE','ADMIN_IMAGE']","['PC_IMAGE','ADMIN_IMAGE','API_IMAGE']")
 .replace("'services':['pc','admin']","'services':['pc']")
 .replace("runtime.promote({'pc':image,'admin':'46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:bab225be41aa6d0f96d2e98b117244be5629c30a'})","runtime.promote({'pc':image})")
 .replace("for s in ['pc','admin']","for s in ['pc']");
code=code.replace("build.actions?.find(a=>a.lastBuiltRevision?.SHA1)?.lastBuiltRevision.SHA1","build.actions?.filter(a=>a.lastBuiltRevision?.SHA1).at(-1)?.lastBuiltRevision.SHA1");
const gate=`\nconst qa=JSON.parse(fs.readFileSync(folder+'local-browser-validation.json','utf8'));if(qa.results.length!==240||qa.results.some(r=>!r.passed))throw Error('Four-width design checks incomplete');\n`;
code=code.replace('const before=JSON.parse',gate+'const before=JSON.parse');
code=code.replace("const verifier=fs.readFileSync(root+'/scripts/verify-ph-bd-runtime.cjs','utf8');",String.raw`const crypto=require('node:crypto');
const uiFiles=[...fs.readdirSync(root+'/views/regions/distinct',{recursive:true}).filter(f=>f.endsWith('.ejs')).map(f=>'views/regions/distinct/'+f.split(String.fromCharCode(92)).join('/')),...['distinct.css','atoms.css','compositions.css','distinct-responsive.css'].map(f=>'public/regions/'+f)];
packet.uiFiles=uiFiles.map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(root+'/'+file)).digest('hex')}));
const verifier=fs.readFileSync(root+'/scripts/verify-ph-bd-runtime.cjs','utf8').replace(' for(const p of packet.profiles){'," for(const asset of packet.uiFiles){if(crypto.createHash('sha256').update(fs.readFileSync(asset.file)).digest('hex')!==asset.sha256)throw Error('UI artifact differs: '+asset.file);}\n for(const p of packet.profiles){").replace('   pages++;',"   if(e.kind==='home'&&!r.body.includes('data-design=\"'+p.key+'\"'))throw Error('New UI absent: '+p.domain);\n   pages++;");`);
fs.writeFileSync('scripts/release-distinct-regions.cjs',code);
console.log('Prepared isolated PC release controller');
