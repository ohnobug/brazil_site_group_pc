// A header inside main/article can contain the actual hero, title and source art.
// Removing every header/footer before selecting main silently loses that content.
const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
module.exports=function capturedContent(file){
 const bytes=fs.readFileSync(file),$=load(bytes);
 $('script,style,nav,form').remove();
 let scope=$('main').first(),scopeKind='main';
 if(!scope.length){scope=$('article').first();scopeKind='article'}
 if(!scope.length){scope=$('body');scopeKind='body';
  // In fallback documents, remove only explicit site chrome outside content.
  scope.find('header.site-header,footer.site-footer,header[role="banner"],footer[role="contentinfo"]').filter((i,e)=>!$(e).closest('main,article').length).remove();
 }
 if(!scope.length){scope=$.root();scopeKind='root'}
 const html=scope.html();if(!html?.trim())throw Error('Captured content is empty: '+file);
 const text=scope.text().replace(/\s+/g,' ').trim();
 return{file,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),html,text,words:text.split(/\s+/).filter(Boolean).length,extractionVersion:2,scopeKind,preservedContentHeaders:scope.find('header').length,images:scope.find('img,image').map((index,e)=>({index,src:$(e).attr('src')||$(e).attr('data-src')||$(e).attr('href')||$(e).attr('xlink:href'),alt:$(e).attr('alt')||'',srcset:$(e).attr('srcset')||null})).get()};
};
