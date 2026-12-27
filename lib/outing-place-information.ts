import type {FieldErrors} from './form-result';
import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {informationInput,informationSources,informationTargets,isInformationTarget,parsePlaceInformation,type PlaceInformation,type InformationProposal} from './place-information';
import {PlaceAssociationError} from './outing-place-association';
import {authorizePlaceSelection} from './place-queries';
import {placePrincipal,placeLock,placeChain,requirePlaceDetail,PlaceFailure,type PlaceDb} from './place-store';
import {chainVersion} from './place-hierarchy';
import {audit,type Transaction} from './registration';
import type {StaffPrincipal} from './authorization';
import type {PlaceSelectionContext,PlaceQueryResult} from './place-types';
import {uuid} from './form-input';
function fail(message:string):never{throw new PlaceAssociationError({error:message});}
export function storedInformation(value:unknown):PlaceInformation{const result=parsePlaceInformation(value??{});if(!result)fail('La procedencia de la información del lugar requiere revisión. No se guardaron cambios.');return result;}
async function sources(tx:Transaction,actor:string,context:PlaceSelectionContext,id:string,write:boolean):Promise<InformationProposal>{
 try{await placePrincipal(tx,{subject:actor,grants:[]},write);await authorizePlaceSelection(tx,{subject:actor,grants:[]},context);await placeLock(tx,false);await authorizePlaceSelection(tx,{subject:actor,grants:[]},context);if(!uuid(id))fail('Seleccioná primero un lugar vinculado válido.');const path=await placeChain(tx,id);if(!path.length||path.some(p=>!p.active))fail('El lugar o un superior está inactivo. La copia anterior se conserva; no se puede incorporar información vigente.');
 const rows:InformationProposal['sources']=[];for(const p of path){const d=await requirePlaceDetail(tx,p.id);rows.push({id:p.id,name:p.name,version:p.version,path:path.slice(0,path.findIndex(n=>n.id===p.id)+1).map(n=>n.name).join(' › '),values:{description:d.values.description,access:d.values.access,equipment:d.values.equipment,transport:d.values.transport,food:d.values.food,lodging:d.values.lodging}});}return {anchorId:id,chainVersion:chainVersion(path),sources:rows};}
 catch(e){if(e instanceof PlaceFailure)fail(e.feedback.error||'No se pudo comprobar el origen autorizado.');throw e;}
}
export async function reviewPlaceInformation(db:PlaceDb,user:StaffPrincipal,context:PlaceSelectionContext,id:string):Promise<PlaceQueryResult<InformationProposal>>{
 if(!user)return {error:'No tenés permiso para revisar información de Lugares.'};try{return {data:await db.begin('read only',tx=>sources(tx,user.subject,context,id,false))};}catch(e){return {error:e instanceof PlaceAssociationError?e.feedback.error||'Revisá el origen.':'No se pudo revisar. Los datos actuales se conservan.'};}
}
export async function resolvePlaceInformation(tx:Transaction,options:{form:FormData;actor:string;context:PlaceSelectionContext;anchorId:string|null;before:unknown;values:Record<string,unknown>;allowed?:ReadonlySet<string>}):Promise<{information:PlaceInformation;validation:string|null}>{
 const {form,actor,context,values,allowed}=options,parsed=informationInput(form);if(Object.keys(parsed.fieldErrors).length)throw new PlaceAssociationError({fieldErrors:parsed.fieldErrors});
 const information={...storedInformation(options.before)};for(const target of informationTargets)if(information[target]&&information[target]?.value!==String(values[target]??''))delete information[target];
 let proposal:InformationProposal|undefined;const tokens:string[]=[],fieldErrors:FieldErrors={};
 for(const c of parsed.choices){if(allowed&&!allowed.has(c.target)){fieldErrors.placeInformation='Personalizá o seleccioná el alcance del campo antes de incorporar su información.';continue;}
 if(c.operation==='clear'){try{await placePrincipal(tx,{subject:actor,grants:[]},true);await authorizePlaceSelection(tx,{subject:actor,grants:[]},context);}catch(e){if(e instanceof PlaceFailure)fail(e.feedback.error||'No tenés permiso.');throw e;}if(String(values[c.target]??'')!==''){fieldErrors[c.target]='El borrado requiere dejar vacío el campo y confirmar explícitamente.';continue;}information[c.target]={value:'',operation:'clear',source:null,actor,incorporatedAt:new Date().toISOString()};continue;}
 if(options.anchorId!==c.anchorId)fail('El lugar vinculado cambió. Volvé a revisar la información antes de guardarla.');proposal??=await sources(tx,actor,context,c.anchorId,true);
 if(proposal.chainVersion!==c.chainVersion)fail('La ficha o la jerarquía cambiaron desde la revisión. Volvé a revisar las diferencias; no se aplicó la versión nueva.');
 const source=proposal.sources.find(s=>s.id===c.sourceId&&s.version===c.sourceVersion);const mapping=informationSources.find(s=>s.name===c.sourceField&&s.target===c.target);if(!source||!mapping)fail('El origen seleccionado ya no pertenece a la cadena revisada.');const value=source.values[mapping.name];if(value===null){fieldErrors.placeInformation='Un dato desconocido no se puede copiar ni usar para borrar.';continue;}
 if(String(values[c.target]??'')!==value){fieldErrors[c.target]='El texto cambió desde la propuesta. Retirá la selección de copia para conservar una personalización.';continue;}
 // Persist only approved source metadata, never the master record or internal notes.
 const path=await placeChain(tx,c.anchorId);information[c.target]={value,operation:'copy',actor,incorporatedAt:new Date().toISOString(),source:{anchorId:c.anchorId,id:source.id,name:source.name,version:source.version,field:mapping.name,path:path.map(({id,name,version})=>({id,name,version}))}};tokens.push(c.chainVersion);
 }
 if(Object.keys(fieldErrors).length)throw new PlaceAssociationError({fieldErrors});
 return {information,validation:tokens.length?tokens.join(':'):null};
}
export async function writePlaceInformation(tx:Transaction,kind:'request'|'outing',id:string,before:unknown,after:PlaceInformation,actor:string){const old=storedInformation(before);if(isDeepStrictEqual(old,after))return;
 if(kind==='request')await tx`update requests set place_information=${tx.json(after)} where id=${id}`;else await tx`update outings set place_information=${tx.json(after)} where id=${id}`;
 await audit(tx,actor,'Actualizó información de lugar',id,JSON.stringify({before:old,after}));
}
export function copyInformationFields(before:unknown,common:unknown,names:readonly string[]):PlaceInformation{const result={...storedInformation(before)},source=storedInformation(common);for(const n of names){if(!isInformationTarget(n))continue;const target=n;if(source[target])result[target]=source[target];else delete result[target];}return result;}
