import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {digest,field,audit,type Transaction} from './registration';
import {validatePlaceAssociation,parsePlaceSnapshot,parsePlaceDestinations,type PlaceGroup,type PlaceSnapshot} from './place-association';
import type {FormResult} from './form-result';
import type {PlaceSelectionContext} from './place-types';
import {authorizePlaceSelection} from './place-queries';
import {placePrincipal,placeLock,placeChain,PlaceFailure} from './place-store';
import {chainVersion} from './place-hierarchy';
export class PlaceAssociationError extends Error {feedback:FormResult;constructor(feedback:FormResult){super('Place association rejected');this.feedback=feedback;}}
const fail=(message:string):never=>{throw new PlaceAssociationError({error:message});};
export function placeGroupVersion(group:{place_id?:unknown;place_snapshot?:unknown;location?:unknown}){return digest(JSON.stringify([group.place_id??null,parsePlaceSnapshot(group.place_snapshot),String(group.location??'')]));}
export function storedPlaceGroup(row:{place_id?:unknown;place_snapshot?:unknown;location?:unknown}):PlaceGroup{
 const location=String(row.location??'');if(row.place_id==null&&row.place_snapshot==null)return {place_id:null,place_snapshot:null,location};
 const snapshot=parsePlaceSnapshot(row.place_snapshot);if(!snapshot||snapshot.placeId!==row.place_id||snapshot.label!==location)return fail('La copia histórica del lugar requiere revisión. No se modificaron sus datos.');
 return {place_id:snapshot.placeId,place_snapshot:snapshot,location};
}
async function authorizeBindingWrite(tx:Transaction,actor:string,context:PlaceSelectionContext){
 try{await placePrincipal(tx,{subject:actor,grants:[]},true);await authorizePlaceSelection(tx,{subject:actor,grants:[]},context);}catch(error){if(error instanceof PlaceFailure)fail(error.feedback.error||'No se pudo comprobar el permiso del lugar.');throw error;}
}
async function eligible(tx:Transaction,actor:string,context:PlaceSelectionContext,id:string){
 // Resource locks already held by the caller. Grants BEFORE catalogue; never the reverse with row locks.
 await authorizeBindingWrite(tx,actor,context);
 try{await authorizePlaceSelection(tx,{subject:actor,grants:[]},context);await placeLock(tx,false);await authorizePlaceSelection(tx,{subject:actor,grants:[]},context);const path=await placeChain(tx,id);if(!path.length||path.some(p=>!p.active))fail('El lugar o un superior ya no está disponible para nuevas asociaciones. Revisá la selección.');return path;}
 catch(error){if(error instanceof PlaceFailure)fail(error.feedback.error||'No se pudo comprobar el lugar autorizado.');throw error;}
}
export async function resolveOutingPlace(tx:Transaction,{actor,context,form,current,location,inherit,creating=false}:{actor:string;context:PlaceSelectionContext;form:FormData;current:PlaceGroup;location:string;inherit?:PlaceGroup;creating?:boolean}):Promise<{group:PlaceGroup;catalogueVersion:string|null}>{
 const errors=validatePlaceAssociation(form);if(Object.keys(errors).length)throw new PlaceAssociationError({fieldErrors:errors});
 const mode=field(form,'placeMode')||'keep';
 if(inherit){
  if(mode!=='keep')throw new PlaceAssociationError({fieldErrors:{placeMode:'Usá Personalizar este bloque para cambiar su lugar.'}});
  const currentIds=new Set([current.place_id,...(current.place_snapshot?.destinations?.map(d=>d.placeId)||[])]);const tokens:string[]=[];for(const id of [inherit.place_id,...(inherit.place_snapshot?.destinations?.map(d=>d.placeId)||[])])if(id&&!currentIds.has(id))tokens.push(chainVersion(await eligible(tx,actor,context,id)));const token=tokens.length?tokens.join(':'):null;
  return {group:{...inherit,location},catalogueVersion:token};
 }
 if(mode==='detach'){await authorizeBindingWrite(tx,actor,context);return {group:{place_id:null,place_snapshot:null,location},catalogueVersion:null};}
 if(mode==='select'){
  const path=await eligible(tx,actor,context,field(form,'placeId'));const version=chainVersion(path);
  if(version!==field(form,'placeVersion'))fail('El lugar o su cadena cambiaron desde la selección. Volvé a buscarlo y revisá la propuesta.');
  const source=path[path.length-1];const snapshot:PlaceSnapshot={format:1,placeId:source.id,version:source.version,name:source.name,path:path.map(({id,name,version})=>({id,name,version})),label:location,labelSource:location===source.name?'catalogue':'custom',fields:{location:{value:location,sourceId:source.id,sourceVersion:source.version}},actor,incorporatedAt:new Date().toISOString()};
  const destinations=parsePlaceDestinations(field(form,'placeDestinations'),source.id);if(!destinations)throw new PlaceAssociationError({fieldErrors:{placeId:'Revisá los destinos seleccionados.'}});const additional:PlaceSnapshot[]=[],tokens=[version];
  for(const d of destinations){const chain=await eligible(tx,actor,context,d.id),token=chainVersion(chain);if(token!==d.version)fail('Un destino o su jerarquía cambió. Volvé a revisar todos los lugares seleccionados.');const node=chain[chain.length-1];additional.push({...snapshot,placeId:node.id,version:node.version,name:node.name,path:chain.map(({id,name,version})=>({id,name,version})),label:node.name,labelSource:'catalogue',fields:{location:{value:node.name,sourceId:node.id,sourceVersion:node.version}}});tokens.push(token);}
  return {group:{place_id:source.id,place_snapshot:additional.length?{...snapshot,destinations:additional}:snapshot,location},catalogueVersion:tokens.join(':')};
 }
 if(mode==='label'){
  await authorizeBindingWrite(tx,actor,context);
  if(!current.place_snapshot)throw new PlaceAssociationError({fieldErrors:{placeMode:'Primero seleccioná un lugar o conservá el texto libre.'}});
  const s={...current.place_snapshot,label:location,labelSource:'custom' as const,actor,incorporatedAt:new Date().toISOString(),fields:{location:{...current.place_snapshot.fields.location,value:location}}};return {group:{...current,place_snapshot:s,location},catalogueVersion:null};
 }
 if(current.place_id&&location!==current.location)throw new PlaceAssociationError({fieldErrors:{placeMode:'El texto cambió: elegí conservar el vínculo con etiqueta personalizada o retirarlo explícitamente.'}});
 let token:string|null=null;
 if(creating&&current.place_id){
  if(field(form,'placeSourceVersion')!==placeGroupVersion(current))fail('El lugar de la convocatoria de origen cambió. Recargá y revisá la fuente antes de crear el bloque.');
  const tokens:string[]=[];for(const id of [current.place_id,...(current.place_snapshot?.destinations?.map(d=>d.placeId)||[])])tokens.push(chainVersion(await eligible(tx,actor,context,id)));token=tokens.join(':');
 }
 return {group:{...current,location},catalogueVersion:token};
}
/** Same transaction as text/state/photos; no provider calls or unsolicited notifications. */
export async function writeOutingPlace(tx:Transaction,kind:'request'|'outing',id:string,before:PlaceGroup,after:PlaceGroup,actor:string){
 if(isDeepStrictEqual(before,after))return;
 if(kind==='request')await tx`update requests set place_id=${after.place_id},place_snapshot=${after.place_snapshot?tx.json(after.place_snapshot):null} where id=${id}`;
 else await tx`update outings set place_id=${after.place_id},place_snapshot=${after.place_snapshot?tx.json(after.place_snapshot):null} where id=${id}`;
 // Unlinked text-only edits keep the existing audit, not an extra place event.
 if(before.place_id||after.place_id)await audit(tx,actor,'Actualizó lugar de convocatoria',id,JSON.stringify({before,after}));
}
