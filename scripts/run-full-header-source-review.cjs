// One advisory pass after the finite full-header writer drains. No publication.
const fs=require('fs'),path=require('path'),Module=require('module');
const source=path.join(__dirname,'run-second-description-review.cjs');
const original=fs.readFileSync(source,'utf8');
if(!original.includes("const parent=root+'/description-repair-v2',folder=root+'/description-repair-v2-review'"))throw Error('Successor changed; inspect adapter');
const code=original.replaceAll('description-repair-v2','full-header-source-revision');
const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
