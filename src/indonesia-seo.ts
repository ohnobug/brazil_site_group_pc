import policy from './generated/indonesia-index-policy.json';
type Decision={indexable:boolean;reason:string;representativeId:string};
const decisions=policy.decisions as Record<string,Decision>;
export function indonesiaIndexDecision(id:string):Decision{return decisions[id]||{indexable:false,reason:'unreviewed_source_archive',representativeId:id};}
export function indonesiaRobots(domain:string):string{return domain.endsWith('.test')?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /healthz\nSitemap: https://'+domain+'/sitemap.xml\n';}
export function publicationDate(value?:string):string|undefined{if(!value)return undefined;const date=new Date(value);return Number.isFinite(date.getTime())&&date.getTime()<=Date.now()?date.toISOString().slice(0,10):undefined;}
