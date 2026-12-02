const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;const app=path.join(root,'app');const out=path.join(root,'release');
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','sobre.html','robots.txt','sitemap.xml','MIT-LICENSE.txt','images','dist'])fs.cpSync(path.join(app,name),path.join(out,name),{recursive:true,filter:s=>!s.endsWith('.map')});
const worker='src/js/libs/gifjs/gif.worker.js';fs.mkdirSync(path.dirname(path.join(out,worker)),{recursive:true});fs.copyFileSync(path.join(app,worker),path.join(out,worker));
console.log('Packaged static editor with local GIF worker and license notices');
