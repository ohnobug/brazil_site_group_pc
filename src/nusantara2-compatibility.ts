import type {Request,Response,NextFunction} from 'express';
import generated from './generated/indonesia-batch2.json';
type Profile={domain:string;entries:{path:string;sourcePath:string}[]};
const profiles=Object.values(generated) as unknown as Profile[];
/** Keep native article access when the independent new-domain presentation is reverted. */
export function nusantara2Compatibility(req:Request,res:Response,next:NextFunction){
 if(!['GET','HEAD'].includes(req.method))return next();
 const host=(req.headers.host||'').replace(/:\d+$/,'').toLowerCase(),p=profiles.find(p=>p.domain===host);
 if(!p||req.path==='/'||req.path.startsWith('/articles/')||['/sitemap.xml','/robots.txt','/api/content','/healthz'].includes(req.path))return next();
 const entry=p.entries.find(e=>e.path===req.path||e.sourcePath===req.path);
 if(entry)return res.redirect(302,'/articles/'+encodeURIComponent(entry.path.split('/').filter(Boolean).pop()||'beranda'));
 if(['/games','/guides','/search','/directory','/about','/privacy','/safer-play'].includes(req.path)||req.path.startsWith('/topics/'))return res.redirect(302,'/');
 return next();
}
