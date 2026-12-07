import type {Request,Response,NextFunction} from 'express';
import generated from './generated/indonesia-portals.json';

type MinimalProfile={domain:string;key:string;entries:{path:string;sourcePath:string}[]};
const profiles=Object.values(generated) as unknown as MinimalProfile[];

/** Keep new content and images readable through the native article renderer on rollback. */
export function indonesiaCompatibilityMiddleware(req:Request,res:Response,next:NextFunction){
 if(req.method!=='GET'||req.path==='/')return next();
 const host=(req.headers.host||'').split(':')[0].toLowerCase();
 const profile=profiles.find(p=>p.domain===host||p.key+'.indonesia.test'===host);
 if(!profile)return next();
 const entry=profile.entries.find(e=>e.path===req.path||e.sourcePath===req.path);
 if(entry&&entry.path!=='/')return res.redirect(302,'/articles/'+entry.path.split('/').pop());
 if(req.path==='/index.html'||['/permainan','/panduan','/promosi','/cari','/tentang','/privasi-situs'].includes(req.path)||req.path.startsWith('/kategori/'))return res.redirect(302,'/');
 return next();
}
