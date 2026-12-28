import {historyDestination,assertProductionHistoryScope} from './historical-production-permit';
import {projectReserve,type ReserveProjection} from './historical-review/reserve-projection.mjs';
import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import type postgres from 'postgres';
import {allows,type StaffPrincipal} from './authorization';
import type {FormResult} from './form-result';
import type {ExtendedHistoricalReview,HistoricalRecord} from './historical-review/extended-contract.mjs';
import {isExtendedHistoricalReview} from './historical-review/extended-contract.mjs';
import {profileVersion} from './historical-review/contract.mjs';
import {sha256} from './historical-review/plan.mjs';
import {placeCatalogLock} from './place-hierarchy';
type Db=postgres.Sql;type Tx=postgres.TransactionSql;
type Selection={correspondenceRef:string;placeId:string};
type PersonMatch={recordId:string;identification:string;volunteerId:string};
type PlaceMatch={recordId:string;field:string;correspondenceRef:string;placeId:string;snapshot:{placeId:string;version:string;path:{id:string;name:string;parentId:string|null;version:string;active:boolean}[]}};
export type LocalArchiveReview={reviewHash:string;batchId:string;contentHash:string;namespaceVersion:number;target:string;profileVersion:string;personMatches:PersonMatch[];placeMatches:PlaceMatch[];changes:{recordId:string;before:string|null;after:string}[];selections:Selection[]};
class ArchiveFailure extends Error{}
function fail(message:string):never{throw new ArchiveFailure(message);}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
/** Local by default; a scoped, content-bound production permit exists only inside the manual executor. */
const destination=historyDestination;
async function principal(tx:Tx,user:StaffPrincipal,write=false){
 if(!user?.subject)fail('No tenés permiso para revisar o guardar el archivo local.');
 const grants=write?await tx<{role:string;unit:string}[]>`select role,unit from public.grants where subject=${user.subject} order by role,unit for share`:await tx<{role:string;unit:string}[]>`select role,unit from public.grants where subject=${user.subject} order by role,unit`;
 const actor={subject:user.subject,grants};if(!allows(actor,write?'history.local.apply':'history.local.review'))fail('No tenés permiso para revisar o guardar el archivo local.');return actor.subject;
}
function checked(value:unknown):ExtendedHistoricalReview{
 if(isExtendedHistoricalReview(value))return value;
 return fail('La representación de revisión no es válida.');
}
function validateRecords(ext:ExtendedHistoricalReview){
 const a=ext.archive,ids=new Set(a.records.map(r=>r.originId));
 if(a.sourceStructurallyValid!==true||a.issues.length||!a.records.length||a.records.length>100000||ids.size!==a.records.length||a.sourceFindings.some(f=>object(f)&&f.category==='estructural')||a.records.some(r=>['asistencia','fotos'].includes(r.entity)||r.relations.some(l=>l.status!=='resuelta_entre_archivos')||Object.values(r.fields).some(f=>f.knowledge==='no_resuelto')))fail('El conjunto contiene conflictos o excede el alcance archivístico local.');
 for(const r of a.records.filter(r=>r.entity==='informes')){const ref=r.relations.find(l=>l.field==='responsable_inscripcion_ref');const lead=a.records.find(v=>v.originId===ref?.originId);if(!lead||lead.raw.salida_ref!==r.raw.salida_ref||lead.raw.identificacion!==r.raw.responsable_identificacion)fail('El responsable histórico no corresponde a la inscripción y salida.');}
}
function selections(value:unknown,ext:ExtendedHistoricalReview):Selection[]{
 if(value===undefined)return [];if(!Array.isArray(value)||value.length>ext.places.correspondences.length*32)fail('La selección de lugares no es válida.');const seen=new Set(),out:Selection[]=[];
 for(const v of value){if(!object(v)||Object.keys(v).some(k=>!['correspondenceRef','placeId'].includes(k))||typeof v.correspondenceRef!=='string'||!uuid(v.placeId)||seen.has(JSON.stringify([v.correspondenceRef,v.placeId]))||!ext.places.correspondences.some(c=>c.reference===v.correspondenceRef&&!!c.original))fail('Revisá las correspondencias de lugares seleccionadas.');seen.add(JSON.stringify([v.correspondenceRef,v.placeId]));if(out.filter(s=>s.correspondenceRef===v.correspondenceRef).length>=32)fail('Usá hasta 32 lugares por campo histórico.');out.push({correspondenceRef:v.correspondenceRef,placeId:v.placeId});}return out.sort((a,b)=>a.correspondenceRef.localeCompare(b.correspondenceRef,'en')||a.placeId.localeCompare(b.placeId,'en'));
}
async function review(tx:Tx,ext:ExtendedHistoricalReview,target:string,selected:Selection[]):Promise<LocalArchiveReview>{
 const a=ext.archive,[ns]=await tx<{version:number}[]>`select version::int from asvo_history.namespaces where name=${a.namespace}`,namespaceVersion=ns?.version??0;
 const people:PersonMatch[]=[],places:PlaceMatch[]=[],changes:LocalArchiveReview['changes']=[];
 for(const r of a.records){
  const [old]=await tx<{revision_id:string}[]>`select m.revision_id from asvo_history.members m join asvo_history.batches b on b.id=m.batch_id where m.record_id=${r.originId} and b.namespace=${a.namespace} order by b.namespace_version desc limit 1`;
  if(old?.revision_id!==r.revisionKey)changes.push({recordId:r.originId,before:old?.revision_id??null,after:r.revisionKey});
  if(r.entity==='inscripciones'){
   const rows=await tx<{id:string;identification:string}[]>`select id,identification from public.volunteers where identification=${r.raw.identificacion}`;
   if(rows.length!==1)fail('Una identificación no tiene una correspondencia única en el padrón local; revisá el plan.');people.push({recordId:r.originId,identification:r.raw.identificacion,volunteerId:rows[0].id});
  }
 }
 for(const s of selected){const c=ext.places.correspondences.find(c=>c.reference===s.correspondenceRef);if(!c)fail('La correspondencia ya no está disponible.');
  const path=await tx<{id:string;name:string;parentId:string|null;version:string;active:boolean;cycle:boolean}[]>`with recursive chain as (
   select id,name,parent_id,version,active,array[id] visited,false cycle,0 depth from public.places where id=${s.placeId}
   union all select p.id,p.name,p.parent_id,p.version,p.active,c.visited||p.id,p.id=any(c.visited),c.depth+1 from public.places p join chain c on p.id=c.parent_id where not c.cycle
  ) select id,name,parent_id as "parentId",version::text,active,cycle from chain order by depth desc`;
  if(!path.length||path[0].parentId!==null||path.some(p=>p.cycle))fail('La ficha o jerarquía de lugar requiere revisión.');
  const nodes=path.map(({id,name,parentId,version,active})=>({id,name,parentId,version,active}));places.push({recordId:c.originId,field:c.field,correspondenceRef:s.correspondenceRef,placeId:s.placeId,snapshot:{placeId:s.placeId,version:nodes[nodes.length-1].version,path:nodes}});
 }
 const contentHash=sha256(JSON.stringify(ext)),batchId=sha256(JSON.stringify({namespace:a.namespace,contentHash,target,profileVersion,personMatches:people,placeMatches:places,selections:selected})),data={batchId,contentHash,namespaceVersion,target,profileVersion,personMatches:people,placeMatches:places,changes,selections:selected};return {reviewHash:sha256(JSON.stringify(data)),...data};
}
export async function reviewLocalArchive(db:Db,user:StaffPrincipal,value:unknown,placeSelections?:unknown):Promise<{data:LocalArchiveReview}|{error:string}>{
 try{const target=await destination(db),ext=checked(value);assertProductionHistoryScope(db,'principal',sha256(JSON.stringify(ext)),user?.subject);validateRecords(ext);const selected=selections(placeSelections,ext);return {data:await db.begin('read only',async tx=>{await principal(tx,user);await tx`select pg_advisory_xact_lock_shared(${placeCatalogLock.namespace}::int,${placeCatalogLock.resource}::int)`;return review(tx,ext,target,selected);})};}
 catch(e){return {error:e instanceof ArchiveFailure?e.message:'No se pudo revisar el archivo local. No se guardaron datos.'};}
}
const val=(r:HistoricalRecord,key:string)=>r.fields[key]?.value??null;
export async function applyLocalArchive(db:Db,user:StaffPrincipal,value:unknown,authorization:unknown):Promise<FormResult<string,{batchId:string;replayed:boolean}>>{
 try{
  const target=await destination(db),ext=checked(value);assertProductionHistoryScope(db,'principal',sha256(JSON.stringify(ext)),user?.subject);validateRecords(ext);
  if(!object(authorization)||Object.keys(authorization).some(k=>!['confirmed','reviewHash','expectedNamespaceVersion','placeSelections'].includes(k))||authorization.confirmed!==true||typeof authorization.reviewHash!=='string'||!/^[a-f0-9]{64}$/.test(authorization.reviewHash)||!Number.isSafeInteger(authorization.expectedNamespaceVersion))fail('Confirmá expresamente la revisión local vigente antes de guardar.');
  const reviewHash=authorization.reviewHash,expectedVersion=authorization.expectedNamespaceVersion,selected=selections(authorization.placeSelections,ext),a=ext.archive;
  return await db.begin(async tx=>{
   const actor=await principal(tx,user,true);assertProductionHistoryScope(db,'principal',sha256(JSON.stringify(ext)),actor);await tx`select pg_advisory_xact_lock_shared(${placeCatalogLock.namespace}::int,${placeCatalogLock.resource}::int)`;
   await tx`insert into asvo_history.namespaces(name) values(${a.namespace}) on conflict do nothing`;
   const [ns]=await tx<{version:number}[]>`select version::int from asvo_history.namespaces where name=${a.namespace} for update`;
   const [existing]=await tx<{id:string;content_hash:string;review_snapshot:LocalArchiveReview}[]>`select id,content_hash,review_snapshot from asvo_history.batches where review_hash=${reviewHash}`;
   if(existing){if(existing.content_hash!==sha256(JSON.stringify(ext))||existing.review_snapshot.target!==target||existing.review_snapshot.namespaceVersion!==expectedVersion||!isDeepStrictEqual(existing.review_snapshot.selections,selected))fail('La autorización corresponde a otro contenido.');return {saved:true,batchId:existing.id,replayed:true} as const;}
   if(ns.version!==expectedVersion)fail('El archivo local cambió desde la revisión; volvé a revisar antes de guardar.');
   const current=await review(tx,ext,target,selected);if(current.reviewHash!==reviewHash)fail('Los datos o correspondencias cambiaron desde la revisión.');
   const batchId=current.batchId;
   if((await tx`select 1 from asvo_history.batches where id=${batchId}`).length)return {saved:true,batchId,replayed:true} as const;
   await tx`insert into asvo_history.batches(id,review_hash,namespace,namespace_version,content_hash,package_hash,contract_version,profile_version,actor,reserve_summary,source_review,place_annex,review_snapshot) values(${batchId},${reviewHash},${a.namespace},${ns.version+1},${current.contentHash},${a.packageFingerprint},${a.version},${profileVersion},${actor},${tx.json(a.reserve.counts)},${tx.json({decisions:a.decisions,findings:a.sourceFindings})},${tx.json(ext.places)},${tx.json(current)})`;
   for(const r of a.records){
    await tx`insert into asvo_history.records(id,namespace,entity,source_ref) values(${r.originId},${a.namespace},${r.entity},${r.reference}) on conflict do nothing`;
    const [identity]=await tx<{namespace:string;entity:string;source_ref:string}[]>`select namespace,entity,source_ref from asvo_history.records where id=${r.originId}`;if(identity.namespace!==a.namespace||identity.entity!==r.entity||identity.source_ref!==r.reference)fail('La identidad de origen entra en conflicto con un registro previo.');
    await tx`insert into asvo_history.revisions(id,record_id,transformer_version,raw,fields) values(${r.revisionKey},${r.originId},${a.transformerVersion},${tx.json(r.raw)},${tx.json(r.fields)}) on conflict do nothing`;
    const [revision]=await tx<{record_id:string;raw:unknown;fields:unknown}[]>`select record_id,raw,fields from asvo_history.revisions where id=${r.revisionKey}`;
    if(revision.record_id!==r.originId||!isDeepStrictEqual(revision.raw,r.raw)||!isDeepStrictEqual(revision.fields,r.fields))fail('La revisión existente entra en conflicto con el contenido.');
    await tx`insert into asvo_history.members(batch_id,namespace,record_id,revision_id,entity) values(${batchId},${a.namespace},${r.originId},${r.revisionKey},${r.entity})`;
   }
   const link=(r:HistoricalRecord,field:string)=>r.relations.find(l=>l.field===field)?.originId??fail('Falta una relación histórica requerida.');
   for(const r of a.records){
    if(r.entity==='convocatorias')await tx`insert into asvo_history.convocatorias(batch_id,record_id) values(${batchId},${r.originId})`;
    else if(r.entity==='salidas')await tx`insert into asvo_history.salidas(batch_id,record_id,convocatoria_id,starts,ends,capacity,flexible,status,visibility) values(${batchId},${r.originId},${link(r,'convocatoria_ref')},${val(r,'inicio')},${val(r,'fin')},${val(r,'cupo')},${val(r,'fechas_flexibles')},${val(r,'estado')},${val(r,'visibilidad')})`;
    else if(r.entity==='inscripciones')await tx`insert into asvo_history.inscripciones(batch_id,record_id,salida_id,identification,starts,ends,status,received_at) values(${batchId},${r.originId},${link(r,'salida_ref')},${r.raw.identificacion},${val(r,'llegada')},${val(r,'regreso')},${val(r,'estado')},${val(r,'recibida_en')})`;
    else if(r.entity==='informes')await tx`insert into asvo_history.informes(batch_id,record_id,salida_id,lead_registration_id,lead_identification,status,starts,ends) values(${batchId},${r.originId},${link(r,'salida_ref')},${link(r,'responsable_inscripcion_ref')},${r.raw.responsable_identificacion},${val(r,'estado')},${val(r,'inicio_real')},${val(r,'fin_real')})`;
    else if(r.entity==='revisiones')await tx`insert into asvo_history.revisiones(batch_id,record_id,subject_id,subject_entity,field,review_state,classification) values(${batchId},${r.originId},${link(r,'registro_ref')},${r.raw.archivo.replace(/\.csv$/,'')},${r.raw.campo},${r.raw.estado_revision},${r.reviewClassification??null})`;
   }
   for(const p of current.personMatches)await tx`insert into asvo_history.person_matches(batch_id,registration_id,identification,volunteer_id) values(${batchId},${p.recordId},${p.identification},${p.volunteerId})`;
   for(const p of current.placeMatches)await tx`insert into asvo_history.place_matches(batch_id,record_id,field,correspondence_ref,place_id,snapshot) values(${batchId},${p.recordId},${p.field},${p.correspondenceRef},${p.placeId},${tx.json(p.snapshot)})`;
   await tx`insert into asvo_history.events(batch_id,actor,operation) values(${batchId},${actor},'stored-local-archive')`;
   assertProductionHistoryScope(db,'principal',sha256(JSON.stringify(ext)),actor);await tx`update asvo_history.namespaces set version=version+1 where name=${a.namespace}`;
   return {saved:true,batchId,replayed:false} as const;
  });
 }catch(e){return {error:e instanceof ArchiveFailure?e.message:'No se pudo confirmar el guardado archivístico local. Volvé a revisar antes de reintentar.'};}
}

export type LocalReserveArchiveReview={reviewHash:string;batchId:string;contentHash:string;namespaceVersion:number;target:string;personMatches:{recordId:string;identification:string;volunteerId:string|null;status:'exacta'|'sin_correspondencia'}[];summary:ReserveProjection['summary']};
async function reserveReview(tx:Tx,p:ReserveProjection,target:string,locking=false):Promise<LocalReserveArchiveReview>{
 const [ns]=await tx<{version:number}[]>`select version::int from asvo_history.namespaces where name=${p.namespace}`;
 const scope=await tx`select 1 from asvo_history.document_scopes where record_id=any(${p.documents.map(r=>r.recordId)}::text[]) and scope<>'reserva'`;
 if(scope.length)fail('Un documento ya pertenece al archivo principal. No se puede cambiar su ámbito implícitamente.');
 const personMatches:LocalReserveArchiveReview['personMatches']=[];
 for(const r of p.documents.filter(r=>r.entity==='inscripciones')){
  const rows=locking?await tx<{id:string}[]>`select id from public.volunteers where identification=${r.raw.identificacion} for share`:await tx<{id:string}[]>`select id from public.volunteers where identification=${r.raw.identificacion}`;
  if(rows.length>1)fail('Una identificación tiene varias correspondencias. Revisá el padrón antes de guardar.');
  personMatches.push({recordId:r.recordId,identification:r.raw.identificacion,volunteerId:rows[0]?.id??null,status:rows.length?'exacta':'sin_correspondencia'});
 }
 const batchId=sha256(JSON.stringify([p.namespace,p.contentHash,target,personMatches])),data={batchId,contentHash:p.contentHash,namespaceVersion:ns?.version??0,target,personMatches,summary:p.summary};
 return {...data,reviewHash:sha256(JSON.stringify(data))};
}
function reserveFeedback(e:unknown,fallback:string){return {error:e instanceof ArchiveFailure?e.message:e instanceof Error&&e.message==='RESERVA_DOCUMENTAL_INVALIDA'?'La reserva contiene datos, relaciones o asignaciones inválidas. Revisá el documento antes de guardar.':fallback};}
export async function reviewLocalReserveArchive(db:Db,user:StaffPrincipal,value:unknown):Promise<{data:LocalReserveArchiveReview}|{error:string}>{
 try{const target=await destination(db),projection=projectReserve(value);assertProductionHistoryScope(db,'reserve',sha256(JSON.stringify(value)),user?.subject);return {data:await db.begin('read only',async tx=>{await principal(tx,user);return reserveReview(tx,projection,target);})};}
 catch(e){return reserveFeedback(e,'No se pudo revisar la reserva local. No se guardaron datos.');}
}
export async function applyLocalReserveArchive(db:Db,user:StaffPrincipal,value:unknown,authorization:unknown):Promise<FormResult<string,{batchId:string;replayed:boolean}>>{
 try{
  const target=await destination(db),p=projectReserve(value);assertProductionHistoryScope(db,'reserve',sha256(JSON.stringify(value)),user?.subject);
  if(!object(authorization)||Object.keys(authorization).some(k=>!['confirmed','reviewHash','expectedNamespaceVersion'].includes(k))||authorization.confirmed!==true||typeof authorization.reviewHash!=='string'||!/^[a-f0-9]{64}$/.test(authorization.reviewHash)||!Number.isSafeInteger(authorization.expectedNamespaceVersion))fail('Confirmá expresamente la revisión local de la reserva antes de guardar.');
  const reviewHash=authorization.reviewHash,version=authorization.expectedNamespaceVersion;
  return await db.begin(async tx=>{
   const actor=await principal(tx,user,true);assertProductionHistoryScope(db,'reserve',sha256(JSON.stringify(value)),actor);
   await tx`insert into asvo_history.namespaces(name) values(${p.namespace}) on conflict do nothing`;
   const[ns]=await tx<{version:number}[]>`select version::int from asvo_history.namespaces where name=${p.namespace} for update`;
   const[old]=await tx<{id:string;content_hash:string;review_snapshot:LocalReserveArchiveReview}[]>`select id,content_hash,review_snapshot from asvo_history.reserve_batches where review_hash=${reviewHash}`;
   if(old){if(old.content_hash!==p.contentHash||old.review_snapshot.target!==target||old.review_snapshot.namespaceVersion!==version)fail('La confirmación corresponde a otra revisión de reserva.');return {saved:true,batchId:old.id,replayed:true} as const;}
   if(ns.version!==version)fail('El archivo cambió desde la revisión. Volvé a revisar la reserva.');
   const current=await reserveReview(tx,p,target,true);if(current.reviewHash!==reviewHash)fail('Los documentos o correspondencias cambiaron desde la revisión.');
   if((await tx`select 1 from asvo_history.reserve_batches where id=${current.batchId}`).length)return {saved:true,batchId:current.batchId,replayed:true} as const;
   const batch=current.batchId;
   await tx`insert into asvo_history.reserve_batches(id,review_hash,namespace,namespace_version,content_hash,source_fingerprint,input_hash,contract_version,actor,summary,review_snapshot) values(${batch},${reviewHash},${p.namespace},${ns.version+1},${p.contentHash},${p.sourceFingerprint},${p.inputHash},${p.version},${actor},${tx.json(p.summary)},${tx.json(current)})`;
   for(const r of p.documents){
    await tx`insert into asvo_history.records(id,namespace,entity,source_ref) values(${r.recordId},${p.namespace},${r.entity},${r.reference}) on conflict do nothing`;
    const [identity]=await tx<{namespace:string;entity:string;source_ref:string}[]>`select namespace,entity,source_ref from asvo_history.records where id=${r.recordId}`;
    if(identity.namespace!==p.namespace||identity.entity!==r.entity||identity.source_ref!==r.reference)fail('La identidad documental entra en conflicto con otro registro.');
    await tx`insert into asvo_history.revisions(id,record_id,transformer_version,raw,fields) values(${r.revisionId},${r.recordId},${p.version},${tx.json(r.raw)},${tx.json(r.fields)}) on conflict do nothing`;
    const[previous]=await tx<{raw:unknown;fields:unknown}[]>`select raw,fields from asvo_history.revisions where id=${r.revisionId}`;
    if(!isDeepStrictEqual(previous.raw,r.raw)||!isDeepStrictEqual(previous.fields,r.fields))fail('La versión documental existente no coincide con su contenido.');
    await tx`insert into asvo_history.reserve_members(batch_id,namespace,record_id,revision_id,entity,scope) values(${batch},${p.namespace},${r.recordId},${r.revisionId},${r.entity},'reserva')`;
   }
   for(const r of p.documents){
    if(r.entity==='inscripciones'){
     const match=current.personMatches.find(m=>m.recordId===r.recordId);if(!match||!r.assignment)fail('Falta la evidencia de correspondencia documental.');
     await tx`insert into asvo_history.reserve_inscripciones(batch_id,record_id,identification,starts,ends,status,received_at,source_outing_ref,volunteer_id,match_status,assignment) values(${batch},${r.recordId},${r.raw.identificacion},${r.fields.llegada.value},${r.fields.regreso.value},${r.fields.estado.value},${r.fields.recibida_en.value},${r.fields.salida_ref.value},${match.volunteerId},${match.status},${tx.json(r.assignment)})`;
    }else await tx`insert into asvo_history.reserve_revisiones(batch_id,record_id,subject_id,field,review_state) values(${batch},${r.recordId},${r.subjectId},${r.raw.campo},${r.raw.estado_revision})`;
   }
   await tx`insert into asvo_history.reserve_events(batch_id,actor,operation) values(${batch},${actor},'stored-local-reserve')`;
   assertProductionHistoryScope(db,'reserve',sha256(JSON.stringify(value)),actor);await tx`update asvo_history.namespaces set version=version+1 where name=${p.namespace}`;
   return {saved:true,batchId:batch,replayed:false} as const;
  });
 }catch(e){return reserveFeedback(e,'No se pudo confirmar el guardado local de la reserva. Volvé a revisar antes de reintentar.');}
}
