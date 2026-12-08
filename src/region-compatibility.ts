import type {Request,Response,NextFunction} from 'express';
import generated from './generated/region-portals.json';
type Profile={id:string;domain:string;language:string;entries:{id:string;path:string;sourcePath:string;slug?:string}[]};
const profiles=Object.values(generated) as unknown as Profile[];
/** Native article access retained when the independent regional UI is reverted. */
export function regionCompatibilityMiddleware(req:Request,res:Response,next:NextFunction){
 if(!['GET','HEAD'].includes(req.method))return next();
 const host=(req.headers.host||'').replace(/:\d+$/,'').toLowerCase();
 const p=profiles.find(p=>p.domain===host);if(!p||req.path==='/'||req.path.startsWith('/articles/')||['/sitemap.xml','/robots.txt','/api/content','/healthz'].includes(req.path))return next();
 const entry=p.entries.find(e=>e.path===req.path||e.sourcePath===req.path);
 if(entry){const parts=entry.path.split('/').filter(Boolean);return res.redirect(302,'/articles/'+encodeURIComponent(parts[parts.length-1]||'home'));}
 if(['/games','/guides','/about','/privacy','/safer-play','/directory','/search'].includes(req.path)||req.path.startsWith('/topics/'))return res.redirect(302,'/');
 return next();
}
