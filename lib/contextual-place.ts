import 'server-only';
import {allows,type StaffPrincipal} from './authorization';
import {uuid,type Transaction} from './registration';
import {parsePlaceCommand,placeInputFeedback,inputObject} from './place-validation';
import {placeFingerprint,selectionItem} from './place-hierarchy';
import {createPlaceInTransaction} from './place-management';
import {authorizePlaceSelection,authorizeMeetingPlaceSelection} from './place-queries';
import {PlaceFailure,placeFail,placeLock,placePrincipal,requirePlaceOperation,requirePlaceDetail,type PlaceDb} from './place-store';
import type {PlaceKind,PlaceCreateCommand,PlaceSelectionContext,MeetingPlaceSelectionContext,PlaceMutationResult,PlaceQueryResult} from './place-types';
export type ContextualPlaceTarget=PlaceSelectionContext|MeetingPlaceSelectionContext|{kind:'parent';exclude?:string};
export type ContextualPlaceOption={id:string;name:string;kind:PlaceKind;path:{id:string;name:string}[];selectionVersion:string};
export type ContextualPlaceReview={token:string;matches:{id:string;name:string;path:string[]}[];total:number};
async function authorize(tx:Transaction,user:StaffPrincipal,target:ContextualPlaceTarget){
 if(!inputObject(target))placeFail('El contexto no es válido.');
 if(target.kind==='parent'){
  if(Object.keys(target).some(k=>!['kind','exclude'].includes(k))||(target.exclude!==undefined&&!uuid(target.exclude)))placeFail('El contexto del superior no es válido.');
  await requirePlaceOperation(tx,user,'places.read');if(target.exclude)await requirePlaceDetail(tx,target.exclude);
 }else if(target.kind==='meeting'||target.kind==='meeting-create')await authorizeMeetingPlaceSelection(tx,user,target);
 else await authorizePlaceSelection(tx,user,target);
}
const failure=(error:unknown)=>error instanceof PlaceFailure?error.feedback:{error:'No se pudo confirmar la operación. Conservá los datos y revisá antes de reintentar.'};
export async function contextualPlaceCapability(db:PlaceDb,user:StaffPrincipal,target:ContextualPlaceTarget):Promise<boolean>{
 try{return await db.begin('read only',async tx=>{await authorize(tx,user,target);return allows(await placePrincipal(tx,user),'places.create');});}catch{return false;}
}
async function review(tx:Transaction,command:PlaceCreateCommand):Promise<ContextualPlaceReview>{
 // Exact normalized names are candidates, not identities. Homonyms remain allowed after explicit review.
 const rows=await tx<{id:string;name:string;version:string;parentId:string|null}[]>`select id,name,version::text,parent_id as "parentId" from places where lower(translate(name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun'))=lower(translate(${command.values.name},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')) order by id`;
 const matches=[];for(const row of rows.slice(0,25)){const p=await requirePlaceDetail(tx,row.id);matches.push({id:p.id,name:p.name,path:p.path.map(n=>n.name)});}
 return {token:placeFingerprint({command,rows}),matches,total:rows.length};
}
export async function reviewContextualPlace(db:PlaceDb,user:StaffPrincipal,target:ContextualPlaceTarget,input:unknown):Promise<PlaceQueryResult<ContextualPlaceReview>|Exclude<PlaceMutationResult,{saved:true}>>{
 try{return await db.begin('read only',async tx=>{await requirePlaceOperation(tx,user,'places.create');await authorize(tx,user,target);await placeLock(tx,false);const parsed=parsePlaceCommand(input,'create');if(!parsed.data)return placeInputFeedback(parsed.fieldErrors);return {data:await review(tx,parsed.data)};});}catch(error){return failure(error);}
}
export async function createContextualPlace(db:PlaceDb,user:StaffPrincipal,target:ContextualPlaceTarget,input:unknown,token:string):Promise<PlaceMutationResult>{
 try{return await db.begin(async tx=>{
  const principal=await requirePlaceOperation(tx,user,'places.create',true);await authorize(tx,user,target);await placeLock(tx,true);
  const parsed=parsePlaceCommand(input,'create');if(!parsed.data)return placeInputFeedback(parsed.fieldErrors);const command=parsed.data;
  // A confirmed creation can be recovered even if the catalogue changed after its commit.
  const previous=await tx`select 1 from places where created_by=${principal.subject} and creation_intent_id=${command.creationIntent}`;
  if(!previous.length&&(!token||token!==(await review(tx,command)).token))placeFail('Las coincidencias o los datos cambiaron. Revisá las coincidencias nuevamente antes de crear.');
  return createPlaceInTransaction(tx,user,command);
 });}catch(error){return failure(error);}
}
export async function resolveContextualPlace(db:PlaceDb,user:StaffPrincipal,target:ContextualPlaceTarget,id:string):Promise<PlaceQueryResult<ContextualPlaceOption>>{
 try{return await db.begin('read only',async tx=>{
  await authorize(tx,user,target);await placeLock(tx,false);if(!uuid(id))placeFail('La ficha no es válida.');const p=await requirePlaceDetail(tx,id);
  if(!p.eligible||target.kind==='parent'&&p.path.some(n=>n.id===target.exclude))placeFail('La ficha existe, pero no es elegible para esta selección. Revisala desde Lugares.');
  const item=selectionItem(p.path);if(!item)placeFail('La ficha requiere revisión.');return {data:item};
 });}catch(error){return {error:failure(error).error||'No se pudo recuperar la opción. La ficha creada se conserva.'};}
}
