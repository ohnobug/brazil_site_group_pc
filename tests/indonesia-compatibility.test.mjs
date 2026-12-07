import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{indonesiaCompatibilityMiddleware}=require('../dist/src/indonesia-compatibility');
const profiles=Object.values(require('../src/generated/indonesia-portals.json'));
const seed=require('../reports/indonesia-portals-2026-12-07/seed.json');
test('compatibility rollback retains every new article through native routes',()=>{for(const p of profiles)for(const e of p.entries.filter(e=>e.path!=='/'))for(const route of [e.path,e.sourcePath]){let result;indonesiaCompatibilityMiddleware({method:'GET',path:route,headers:{host:p.domain}},{redirect:(status,to)=>result={status,to}},()=>{throw Error('Missing new article redirect')});const article=seed.articles.find(a=>a.id===e.id);assert.deepEqual(result,{status:302,to:'/articles/'+article.slug});}});
test('compatibility does not redirect existing sites or the native article route',()=>{let count=0;for(const req of [{method:'GET',path:'/',headers:{host:profiles[0].domain}},{method:'GET',path:'/articles/anything',headers:{host:profiles[0].domain}},{method:'GET',path:'/permainan',headers:{host:'brasilgiro.com'}}])indonesiaCompatibilityMiddleware(req,{redirect:()=>{throw Error('Unrelated redirect')}},()=>count++);assert.equal(count,3);});
