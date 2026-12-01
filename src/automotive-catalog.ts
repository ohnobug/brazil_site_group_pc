export interface AutomotiveCar { id: string; name: string; brand: string; type: string; electric: boolean; image: string; summary?: string; sourceUrl?: string; sourceModelId?: number | null; managedId?: string }
const legacyModelIds: Record<string,number> = {'car-1':3996,'car-2':4313,'car-3':3715,'car-4':31012,'car-5':30474,'car-7':30536,'car-8':2824,'car-9':1603,'car-10':631,'car-11':3225,'car-12':4550,'car-13':29159,'car-14':1633,'car-15':30342,'car-16':28462,'car-17':424,'car-18':90,'car-19':99,'car-20':28871,'car-21':26651};
const key=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');

export function mergeAutomotiveCars(managed:AutomotiveCar[], reference:AutomotiveCar[], authoritative=false):AutomotiveCar[] {
  if(!managed.length)return authoritative?[]:reference;
  const matched=new Set<string>(),full=authoritative||managed.some(row=>row.sourceModelId);
  const featured=reference.flatMap(car=>{
    const live=managed.find(row=>(row.sourceModelId&&row.sourceModelId===legacyModelIds[car.id])||key(row.name)===key(car.name));
    if(live){matched.add(live.id);return [{...car,...live,id:car.id,managedId:live.id}];}
    return full?[]:[car];
  });
  return [...featured,...managed.filter(row=>!matched.has(row.id)).sort((a,b)=>a.brand.localeCompare(b.brand)||a.name.localeCompare(b.name))];
}
