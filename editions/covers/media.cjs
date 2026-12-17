// Rebuild responsive files from the original local library, keeping source files unmodified.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const [out,repo,archive,cache]=process.argv.slice(2);
const sharp=require(require.resolve("sharp",{paths:[out]}));
const digest=b=>crypto.createHash("sha256").update(b).digest('hex');
const sources=JSON.parse(fs.readFileSync(path.join(repo,'deploy/slots-gallery-20261217/sources.json')));
const originals=new Map(fs.readdirSync(archive).filter(x=>/^\d{5} /.test(x)).map(f=>[+f.slice(0,5),f]));
const dir=path.join(out,'media');fs.mkdirSync(dir,{recursive:true});
const index={},jobs=[];
function schedule(name,b,width,quality){
 jobs.push(async()=>{
   const result=await sharp(b).resize({width,withoutEnlargement:true}).webp({quality,effort:5}).toBuffer();
   fs.writeFileSync(path.join(dir,name+'.webp'),result);
   index[name]={size:result.length,sha:digest(result)};
 });
}
for(const {slot,id,sha} of sources){
 const b=fs.readFileSync(path.join(archive,originals.get(id)));
 if(digest(b)!==sha)throw Error('Mismatched original '+id);
 for(const [w,q] of [[32,40],[224,78],[384,81]])schedule(w+'-'+slot,b,w,q);
}
const urls=JSON.parse(fs.readFileSync(path.join(cache,'cache-urls.json')));
for(const key in urls){
 if(!/^\/art\/[\w-]+\.webp$/.test(key))continue;
 const file=path.join(cache,'cache',digest(key));
 if(fs.existsSync(file))schedule('g-'+path.basename(key,'.webp'),fs.readFileSync(file),240,87);
}
for(const animal of ['Rabbit','Tiger','Dragon']){
 const raw=fs.readFileSync(path.join(__dirname,'../art',animal+'1686.webp'));
 schedule(animal,raw,680,84);schedule(animal+'-sm',raw,400,82);
}
async function worker(){while(jobs.length)await jobs.shift()()}
(async()=>{await Promise.all(Array.from({length:6},worker));
fs.writeFileSync(path.join(out,'media.json'),JSON.stringify(index));
for(const prefix of ['224-','384-','g-']){const sizes=Object.entries(index).filter(([k])=>k.startsWith(prefix)).map(([k,v])=>v.size);console.log(prefix,sizes.length,Math.round(sizes.reduce((a,b)=>a+b,0)/sizes.length))}
})();
