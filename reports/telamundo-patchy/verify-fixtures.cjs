const fs=require('node:fs');
const assert=require('node:assert/strict');
const {readPsd}=require('ag-psd');
for(const [name,expected] of [['input.psd','Brasil'],['edited.psd','Brasil 2026'],['roundtrip.psd','Brasil 2026']]){
 const psd=readPsd(fs.readFileSync(__dirname+'/'+name),{skipLayerImageData:true,skipCompositeImageData:true});
 assert.equal(psd.width,400);assert.equal(psd.height,240);assert.equal(psd.children.length,3);
 assert(psd.children.some(layer=>layer.text?.text.trim()===expected));assert(psd.children.some(layer=>layer.mask));
 console.log(name+': 400x240, 3 layers, editable text and mask retained');
}
