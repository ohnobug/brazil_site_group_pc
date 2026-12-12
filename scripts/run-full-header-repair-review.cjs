// One advisory review of the new concrete-defect repairs after the writer drains.
// The same draft hash cannot produce a second request; no approval/publication.
const fs=require('fs'),path=require('path'),Module=require('module');
const source=path.join(__dirname,'run-second-description-review.cjs'),original=fs.readFileSync(source,'utf8');
if(!original.includes("const parent=root+'/description-repair-v2',folder=root+'/description-repair-v2-review'"))throw Error('Successor changed; inspect adapter');
const code=original.replaceAll('description-repair-v2','full-header-description-repair');
const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
