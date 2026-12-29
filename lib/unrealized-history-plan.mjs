import {createHash} from 'node:crypto';
import {validFormDate} from './form-dates.mjs';
export const unrealizedHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
/** Explicitly authorized rule: equal canonical destinations and intersecting requested periods. */
export function groupUnrealizedHistory(sources){
 if(!Array.isArray(sources))throw Error('INVALID_SOURCES');
 const seen=new Set(),buckets=new Map(),blocked=[];
 for(const s of sources){
  if(!s||!/^[a-f0-9]{64}$/.test(s.id)||!/^[a-f0-9]{64}$/.test(s.revisionId)||!/^\d+$/.test(s.managementVersion)||seen.has(s.id)||!['cancelada por voluntariado','cancelada por coordinación'].includes(s.status)||!Array.isArray(s.placeIds))throw Error('INVALID_SOURCE');seen.add(s.id);
  if(!validFormDate(s.starts)||!validFormDate(s.ends)||s.starts>s.ends){blocked.push({id:s.id,reason:'Fechas no documentadas o inválidas'});continue;}
  const places=[...new Set(s.placeIds)].sort();if(!places.length){blocked.push({id:s.id,reason:'Lugar no documentado'});continue;}
  if(places.some(id=>typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)))throw Error('INVALID_PLACES');
  const key=places.join(',');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({...s,placeIds:places});
 }
 const groups=[];
 for(const rows of buckets.values()){
  rows.sort((a,b)=>a.starts.localeCompare(b.starts)||a.ends.localeCompare(b.ends)||a.id.localeCompare(b.id));let group;
  for(const s of rows){if(!group||s.starts>group.ends){group={starts:s.starts,ends:s.ends,placeIds:s.placeIds,sources:[]};groups.push(group);}group.ends=group.ends>s.ends?group.ends:s.ends;group.sources.push(s);}
 }
 return {groups:groups.map(g=>({...g,key:unrealizedHash(['unrealized-history-v1',g.sources.map(s=>s.id).sort()]),location:g.sources[0].location,unit:g.sources.every(s=>s.unit&&s.unit===g.sources[0].unit)?g.sources[0].unit:null,sources:g.sources.sort((a,b)=>a.id.localeCompare(b.id))})).sort((a,b)=>a.key.localeCompare(b.key)),blocked:blocked.sort((a,b)=>a.id.localeCompare(b.id))};
}
