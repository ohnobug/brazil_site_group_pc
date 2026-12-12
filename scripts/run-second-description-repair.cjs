// Separate output generation: preserve every previously reviewed draft and verdict.
// Advisory issues are suggestions; this worker has no publication capability.
const fs=require('fs'),Module=require('module'),path=require('path');
const source=path.join(__dirname,'run-continuous-source-revision.cjs');
let code=fs.readFileSync(source,'utf8');
function replaceOnce(before,after){if(!code.includes(before))throw Error('Underlying worker changed; inspect before adapting');code=code.replace(before,after)}
replaceOnce("const parent=root+'/continuous-source-quality',folder=root+'/continuous-source-revision'","const parent=root+'/revised-description-review',folder=root+'/description-repair-v2'");
replaceOnce("const errors=parent+'/errors/repairing-source-drafts'","const errors=root+'/continuous-source-revision/errors'");
// The old error directory contains failures subsequently repaired. Exclude those
// if a valid revision exists, unless the new semantic review requests revision.
replaceOnce("if(f.endsWith('.json'))ids.add(read(errors+'/'+f).id)","if(f.endsWith('.json')){const id=read(errors+'/'+f).id;if(!fs.existsSync(root+'/continuous-source-revision/drafts/'+id+'.json'))ids.add(id)}");
replaceOnce("for(const dir of [parent+'/drafts',root+'/continuous-source-coverage/drafts'])","for(const dir of [root+'/continuous-source-revision/drafts',root+'/continuous-source-quality/drafts',root+'/continuous-source-coverage/drafts'])");
replaceOnce('Use the actual full captured subject and retain useful coverage.',`Use the actual full captured subject and retain useful coverage. This is a second practical editorial pass, not literal translation policing. Explicitly reject advisory objections based only on material being absent word-for-word from the source: useful general terminology, hypothetical examples and conditional reader questions are permitted. The supplied permittedLinks are the translated site's valid mapped paths; do not change them back to Portuguese paths. A readable source attribution link is allowed even when the source path concerns login or payment. Do not import critic claims that an official-store qualifier or a cautious 'may' is itself a defect. Correct genuine false service ownership, incorrect claims, misleading absolutes, wrong language, repetition, conflicting figures and unsupported mechanisms. Retain useful source detail and rich explanation; never solve these by replacing the article with disclaimers.`);
const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
