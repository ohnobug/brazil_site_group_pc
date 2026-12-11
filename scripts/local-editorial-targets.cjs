function parseReviewSelection(args,read){
 const path=args.find(a=>a.startsWith('--ids-file='))?.slice(11),recheckExisting=args.includes('--recheck-existing'),refreshSources=args.includes('--fresh-facts');
 if((recheckExisting||refreshSources)&&!path)throw Error('An explicit ids file is required for rechecking existing drafts');
 if(refreshSources&&!recheckExisting)throw Error('Fresh facts mode requires explicit existing-draft rechecking');
 let targetIds=null;
 if(path){const ids=read(path).ids;if(!Array.isArray(ids)||!ids.length||ids.length>1598||ids.some(id=>typeof id!=='string'||!/^region_(?:art|home)_[a-z0-9_]+$/.test(id)))throw Error('Invalid scoped review ids');targetIds=new Set(ids);}
 return {targetIds,recheckExisting,refreshSources};
}
module.exports={parseReviewSelection};
