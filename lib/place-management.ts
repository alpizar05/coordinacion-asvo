import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import type {StaffPrincipal} from './authorization';
import type {PlaceOwnFields,PlaceMutationResult} from './place-types';
import {parsePlaceCommand,placeInputFeedback} from './place-validation';
import {chainVersion,placeFingerprint} from './place-hierarchy';
import {audit,type Transaction} from './registration';
import {PlaceFailure,placeFail,placeField,placePrincipal,placeLock,requirePlaceOperation,placeChain,requirePlaceDetail,placeImpact,ownStorage,type PlaceDb} from './place-store';
import {allows} from './authorization';
type ChangeValue=string|number|boolean|null|string[];
type Changes=Record<string,{before:ChangeValue;after:ChangeValue}>;
const saved=(p:{id:string;version:string},outcome:'created'|'updated'|'moved'|'status-changed'|'unchanged'|'replayed'):PlaceMutationResult=>({saved:true,id:p.id,version:p.version,outcome});
async function recordChange(tx:Transaction,actor:string,id:string,operation:string,before:string|null,after:string,changes:Changes){
 await tx`insert into place_changes(place_id,actor,operation,before_version,after_version,changes) values(${id},${actor},${operation},${before},${after},${tx.json(changes)})`;
 await audit(tx,actor,'Gestionó lugar',id,`Operación ${operation}; versión ${before??'nueva'} → ${after}; campos: ${Object.keys(changes).join(', ')}`);
}
async function mutation(db:PlaceDb,user:StaffPrincipal,operation:'places.create'|'places.update'|'places.move'|'places.set-status',callback:(tx:Transaction,actor:string)=>Promise<PlaceMutationResult>):Promise<PlaceMutationResult>{
 if(!user?.subject)return {error:'No tenés permiso para esta operación de Lugares.'};
 try{return await db.begin(async tx=>{
  await requirePlaceOperation(tx,user,operation,true);await placeLock(tx,true);
  const principal=await placePrincipal(tx,user,true);if(!allows(principal,operation))placeFail('Ya no tenés permiso para esta operación de Lugares.');
  return callback(tx,principal.subject);
 });}catch(error){return error instanceof PlaceFailure?error.feedback:{error:'No se pudo confirmar el guardado del lugar. Conservá los datos para reintentar.'};}
}
async function createPlaceRecord(tx:Transaction,actor:string,input:unknown):Promise<PlaceMutationResult>{
  const parsed=parsePlaceCommand(input,'create');if(!parsed.data)return placeInputFeedback(parsed.fieldErrors);const c=parsed.data;
  const payload=placeFingerprint(c);
  const [previous]=await tx<{id:string;version:string;creation_payload_hash:string}[]>`select id,version::text,creation_payload_hash from places where created_by=${actor} and creation_intent_id=${c.creationIntent}`;
  if(previous){if(previous.creation_payload_hash!==payload)placeFail('Esta intención ya creó un lugar con otros datos. Revisá el resultado antes de iniciar otra creación.');return saved(previous,'replayed');}
  const chain=c.parentId?await placeChain(tx,c.parentId):[];
  if(c.parentId&&!chain.length)placeField('parentId','El lugar superior ya no está disponible.');
  if(c.parentId&&chainVersion(chain)!==c.expectedChainVersion)placeFail('El superior o su cadena cambiaron. Revisá la selección.');
  if(c.active&&chain.some(n=>!n.active))placeField('parentId','Para crear un lugar activo, elegí una cadena activa o crealo explícitamente inactivo.');
  const {name,kind,fields}=ownStorage(c.values);
  const [created]=await tx<{id:string;version:string}[]>`insert into places(name,kind,parent_id,active,fields,created_by,creation_intent_id,creation_payload_hash) values(${name},${kind},${c.parentId},${c.active},${tx.json(fields)},${actor},${c.creationIntent},${payload}) returning id,version::text`;
  const changes:Changes={name:{before:null,after:name},kind:{before:null,after:kind},parentId:{before:null,after:c.parentId},active:{before:null,after:c.active}};
  for(const key of Object.keys(fields) as (keyof typeof fields)[])if(fields[key]!==null&&(!Array.isArray(fields[key])||fields[key].length))changes[key]={before:null,after:fields[key]};
  await recordChange(tx,actor,created.id,'create',null,created.version,changes);return saved(created,'created');
}
/** Shared transaction boundary for the guarded local catalogue applicator. */
export async function createPlaceInTransaction(tx:Transaction,user:StaffPrincipal,input:unknown):Promise<PlaceMutationResult>{
 const principal=await requirePlaceOperation(tx,user,'places.create',true);await placeLock(tx,true);
 return createPlaceRecord(tx,principal.subject,input);
}
export async function createPlace(db:PlaceDb,user:StaffPrincipal,input:unknown):Promise<PlaceMutationResult>{
 return mutation(db,user,'places.create',(tx,actor)=>createPlaceRecord(tx,actor,input));
}

export async function editPlace(db:PlaceDb,user:StaffPrincipal,input:unknown):Promise<PlaceMutationResult>{
 return mutation(db,user,'places.update',async(tx,actor)=>{
  const parsed=parsePlaceCommand(input,'update');if(!parsed.data)return placeInputFeedback(parsed.fieldErrors);const c=parsed.data,p=await requirePlaceDetail(tx,c.id,c.expectedVersion);
  const changes:Changes={};
  for(const key of Object.keys(c.values) as (keyof PlaceOwnFields)[])if(!isDeepStrictEqual(p.values[key],c.values[key]))changes[key]={before:p.values[key],after:c.values[key]};
  if(!Object.keys(changes).length)return saved(p,'unchanged');
  const {name,kind,fields}=ownStorage(c.values);
  const [updated]=await tx<{id:string;version:string}[]>`update places set name=${name},kind=${kind},fields=${tx.json(fields)},version=version+1,updated_at=clock_timestamp() where id=${c.id} returning id,version::text`;
  await recordChange(tx,actor,p.id,'update',p.version,updated.version,changes);return saved(updated,'updated');
 });
}
function confirmImpact(confirmed:boolean){if(!confirmed)placeField('confirmEligibilityImpact','Confirmá que revisaste el efecto sobre la estructura y las nuevas selecciones.');}
export async function movePlace(db:PlaceDb,user:StaffPrincipal,input:unknown):Promise<PlaceMutationResult>{
 return mutation(db,user,'places.move',async(tx,actor)=>{
  const parsed=parsePlaceCommand(input,'move');if(!parsed.data)return placeInputFeedback(parsed.fieldErrors);const c=parsed.data,p=await requirePlaceDetail(tx,c.id,c.expectedVersion),impact=await placeImpact(tx,c.id,c.parentId);
  if(impact.chainVersion!==c.expectedChainVersion)placeFail('La estructura o sus descendientes cambiaron. Volvé a revisar el movimiento.');
  if(p.parentId===c.parentId)return saved(p,'unchanged');confirmImpact(c.confirmEligibilityImpact);
  const [updated]=await tx<{id:string;version:string}[]>`update places set parent_id=${c.parentId},version=version+1,updated_at=clock_timestamp() where id=${c.id} returning id,version::text`;
  await recordChange(tx,actor,p.id,'move',p.version,updated.version,{parentId:{before:p.parentId,after:c.parentId}});return saved(updated,'moved');
 });
}
export async function setPlaceStatus(db:PlaceDb,user:StaffPrincipal,input:unknown):Promise<PlaceMutationResult>{
 return mutation(db,user,'places.set-status',async(tx,actor)=>{
  const parsed=parsePlaceCommand(input,'status');if(!parsed.data)return placeInputFeedback(parsed.fieldErrors);const c=parsed.data,p=await requirePlaceDetail(tx,c.id,c.expectedVersion),impact=await placeImpact(tx,c.id,p.parentId);
  if(impact.chainVersion!==c.expectedChainVersion)placeFail('La estructura o sus descendientes cambiaron. Volvé a revisar el estado.');
  if(c.active===p.active)return saved(p,'unchanged');confirmImpact(c.confirmEligibilityImpact);
  if(c.active&&!impact.parentEligible)placeField('active','Activá primero los lugares superiores o reubicá el lugar bajo una cadena activa.');
  const [updated]=await tx<{id:string;version:string}[]>`update places set active=${c.active},version=version+1,updated_at=clock_timestamp() where id=${c.id} returning id,version::text`;
  await recordChange(tx,actor,p.id,c.active?'activate':'deactivate',p.version,updated.version,{active:{before:p.active,after:c.active}});return saved(updated,'status-changed');
 });
}
