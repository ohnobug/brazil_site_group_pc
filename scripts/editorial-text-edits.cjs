function applyTextEdits(draft,edits){
 if(!Array.isArray(edits)||edits.length>24)throw Error('Invalid text-edit count');
 const next=structuredClone(draft);let inserted=0;
 for(const edit of edits){
  if(!['title','summary','bodyHtml'].includes(edit.field)||typeof edit.find!=='string'||!edit.find||typeof edit.replace!=='string')throw Error('Invalid text-edit field or value');
  inserted+=edit.replace.length;if(inserted>100000)throw Error('Oversized text edits');
  const text=next[edit.field];if(typeof text!=='string')throw Error('Missing editable field');
  const matches=text.split(edit.find).length-1;if(!matches||(!edit.all&&matches!==1))throw Error('Text-edit anchor is absent or ambiguous');
  next[edit.field]=edit.all?text.replaceAll(edit.find,edit.replace):text.replace(edit.find,edit.replace);
 }
 return next;
}
module.exports={applyTextEdits};
