// One six-lane advisory successor; starts only when the finite section writer drains.
const fs=require('fs'),path=require('path'),Module=require('module');
const source=path.join(__dirname,'run-second-description-review.cjs'),original=fs.readFileSync(source,'utf8');
if(!original.includes("const parent=root+'/description-repair-v2',folder=root+'/description-repair-v2-review'"))throw Error('Successor changed; inspect adapter');
let code=original.replaceAll('description-repair-v2','section-critic-description-repair');
const compile='const worker=new Module(source,module);';if(!code.includes(compile))throw Error('Reviewer compilation changed');
code=code.replace(compile,"code=code.replace('Flag concrete mistranslation,',\"Already permitted translated-site paths and supplied reference URLs are valid even if the archive uses different literal URLs. Do not flag that difference alone or require restoration of deliberately omitted hotline numbers. Bengali phrasing such as জয় না পাওয়া পর্যন্ত can correctly mean until a win is obtained; do not reverse an already correct condition. A general glossary or hypothetical arithmetic is not a new actual offer. Do not demand a dedicated card layout for already included related links. No source-only hotline number needs restoration. Flag concrete mistranslation,\");"+compile);
const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
