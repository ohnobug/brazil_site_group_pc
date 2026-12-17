/* Run with sharp available to Node. Source records are the collector's done.ndjson. */
const fs = require('node:fs'),path = require('node:path'),crypto = require('node:crypto');
const sharp = require('sharp');
const root = path.resolve(__dirname,'..'), out = path.join(root,'public/slots-gallery-20261217');
const deploy = path.join(root,'deploy/slots-gallery-20261217');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const items = new Map(fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(s=>{const v=JSON.parse(s);return [v.index,v]}));
const ids=fs.readFileSync(path.join(deploy,'selection.txt'),'utf8').trim().split(/\s+/).map(Number);
if(new Set(ids).size!==ids.length)throw Error('duplicate ID');
const shuffle=(a,b)=>hash('covers/'+a).localeCompare(hash('covers/'+b));
ids.sort(shuffle);
fs.mkdirSync(out,{recursive:true});
async function build(){
 const records=[];
 for(const [slot,id] of ids.entries()){
  const {name,author,link,url,filename,sha}=items.get(id);
  const original=fs.readFileSync(path.join(process.argv[3],filename));
  if(hash(original)!==sha)throw Error(filename);
  const result=await sharp(original).resize({width:520,withoutEnlargement:true}).webp({quality:84,effort:5}).toBuffer();
  fs.writeFileSync(path.join(out,slot+'.webp'),result);
  records.push({slot,id,name,author,link,url,sha,webp:hash(result)});
 }
 fs.writeFileSync(path.join(deploy,'sources.json'),JSON.stringify(records,null,2)+'\n');
 const hosts=Object.keys(require('../deploy/promotions-20261216/domains.json')).sort(shuffle);
 if(ids.length!==417) throw Error('update gallery size and rerun coverage checks');
 console.log(hosts.length,records.length);
}
build().catch(e=>{console.error(e);process.exitCode=1});
