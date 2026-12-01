import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { mergeAutomotiveCars } = createRequire(import.meta.url)('../dist/src/automotive-catalog.js');

const reference=[{id:'car-2',name:'Audi A6L',brand:'Audi',type:'Sedã',electric:false,image:'/old.jpg'},{id:'car-6',name:'Reference concept',brand:'Chery',type:'Hatch',electric:true,image:'/concept.jpg'}];
test('live catalog replaces reference duplicates while preserving old model links',()=>{
 const live=[{id:'pcauto-sg-4313',sourceModelId:4313,name:'Audi A6L',brand:'Audi',type:'Executivo',electric:false,image:'/actual.jpg'},{id:'pcauto-sg-99',sourceModelId:99,name:'Volkswagen Passat',brand:'Volkswagen',type:'Médio',electric:true,image:'/passat.jpg'}];
 const rows=mergeAutomotiveCars(live,reference);
 assert.equal(rows.length,2);assert.equal(rows[0].id,'car-2');assert.equal(rows[0].managedId,'pcauto-sg-4313');assert.equal(rows[0].image,'/actual.jpg');assert.equal(rows[1].electric,true);
 assert.ok(!rows.some(row=>row.id==='car-6'));
});
test('reference catalog remains available before real cars are ingested',()=>{
 assert.deepEqual(mergeAutomotiveCars([],reference),reference);
 assert.equal(mergeAutomotiveCars([{id:'manual',name:'Manual car',brand:'Brand',type:'SUV',electric:false,image:''}],reference).length,3);
});
test('an established catalog never restores hidden inventory from reference data',()=>{
 assert.deepEqual(mergeAutomotiveCars([],reference,true),[]);
 assert.equal(mergeAutomotiveCars([{id:'manual',name:'Manual car',brand:'Brand',type:'SUV',electric:false,image:''}],reference,true).length,1);
});
