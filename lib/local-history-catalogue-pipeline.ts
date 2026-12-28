import {assertProductionHistoryScope} from './historical-production-permit';
import 'server-only';
import type postgres from 'postgres';
import type {StaffPrincipal} from './authorization';
import {allows} from './authorization';
import type {FormResult} from './form-result';
import {isDeepStrictEqual} from 'node:util';
import {sha256} from './historical-review/plan.mjs';
import {preparePlaceCreation} from './historical-review/place-creation-plan.mjs';
import {projectReserve} from './historical-review/reserve-projection.mjs';
import {isExtendedHistoricalReview} from './historical-review/extended-contract.mjs';
import {reviewLocalPlaceCatalogue,applyLocalPlaceCatalogue} from './local-place-catalogue';
import {reviewLocalArchive,applyLocalArchive,reviewLocalReserveArchive,applyLocalReserveArchive} from './historical-archive';
import {placeLock,placeDetail} from './place-store';
type Db=postgres.Sql;type Tx=postgres.TransactionSql;
type Run={id:string;principal_batch_id:string|null;reserve_batch_id:string|null;completed:boolean};
class PipelineFailure extends Error{}
function fail(message:string):never{throw new PipelineFailure(message);}
function data<T>(r:{data:T}|{error:string}):T{if('error' in r)fail(r.error);return r.data;}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
async function principal(tx:Tx,user:StaffPrincipal){if(!user?.subject)fail('No tenés permiso para esta integración local.');const grants=await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject} order by role,unit for share`;const p={subject:user.subject,grants};if(!allows(p,'history.local.apply')||!allows(p,'places.create'))fail('No tenés permiso para esta integración local.');return p;}
export function validateHistoryCatalogueInputs(extended:unknown,full:unknown){
 if(!isExtendedHistoricalReview(extended)||!obj(full)||!obj(full.placeAnnex)||full.namespace!==extended.archive.namespace||full.sourceFingerprint!==extended.archive.packageFingerprint||!Array.isArray(full.records))fail('Las entradas no pertenecen al mismo paquete histórico.');
 projectReserve(full);const plan=preparePlaceCreation(full.placeAnnex);
 if(plan.namespace!==extended.archive.namespace||plan.sourceFingerprint!==extended.archive.packageFingerprint)fail('El catálogo no corresponde a la historia.');
 const records=new Map<string,{raw:unknown;scope:string}>();for(const r of full.records){if(!obj(r)||typeof r.originId!=='string'||typeof r.scope!=='string'||!obj(r.raw))fail('Documento histórico inválido.');records.set(r.originId,{raw:r.raw,scope:r.scope});}
 if(extended.archive.records.length!==[...records.values()].filter(r=>r.scope==='principal').length||extended.archive.records.some(r=>!isDeepStrictEqual(records.get(r.originId)?.raw,r.raw)))fail('Los documentos principales no coinciden.');
 for(const c of plan.correspondences){if(!c.originId||!records.has(c.originId))fail('Correspondencia sin documento histórico.');}
 const inputHash=sha256(JSON.stringify([extended,full]));return{extended,full,plan,records,inputHash,id:sha256(JSON.stringify([plan.namespace,inputHash]))};
}
async function prepare(db:Db,user:StaffPrincipal,extended:unknown,full:unknown){
 const input=validateHistoryCatalogueInputs(extended,full);assertProductionHistoryScope(db,'pipeline',input.inputHash,user?.subject);const cat=data(await reviewLocalPlaceCatalogue(db,user,input.full.placeAnnex));
 const run=await db.begin(async tx=>{await principal(tx,user);const [r]=await tx<Run[]>`select id,principal_batch_id,reserve_batch_id,completed from asvo_history.catalogue_history_runs where id=${input.id}`;return r;});
 const phase=run?.completed?'completed':!cat.completed?'places':!run?.principal_batch_id?'principal':!run.reserve_batch_id?'reserva':'links';
 const documents=await db`select reference,document from asvo_history.place_catalogue_correspondences where namespace=${input.plan.namespace} order by reference`;
 const map=new Map<string,unknown>(documents.map(r=>[r.reference,r.document]));const selections:{correspondenceRef:string;placeId:string}[]=[];
 if(cat.completed){if(cat.planFingerprint!==input.plan.planFingerprint||documents.length!==input.plan.correspondences.length)fail('El ledger no corresponde al plan.');for(const c of input.extended.places.correspondences){const d=map.get(c.reference);if(!obj(d)||!Array.isArray(d.targets)||d.original!==c.original)fail('Falta una correspondencia principal exacta.');for(const t of d.targets){if(!obj(t)||typeof t.placeId!=='string')fail('Destino de ledger inválido.');selections.push({correspondenceRef:c.reference,placeId:t.placeId});}}}
 const main=phase==='principal'?data(await reviewLocalArchive(db,user,input.extended,selections)):null;const reserve=phase==='reserva'?data(await reviewLocalReserveArchive(db,user,input.full)):null;

 const reviewHash=sha256(JSON.stringify([input.id,cat.reviewHash,run??null,phase,main??null,reserve??null]));
 return {input,cat:cat,run,phase,main,reserve,selections,reviewHash};
}
export async function reviewLocalHistoryCatalogue(db:Db,user:StaffPrincipal,extended:unknown,full:unknown){try{const s=await prepare(db,user,extended,full);return {data:{runId:s.input.id,reviewHash:s.reviewHash,phase:s.phase,placesCreated:s.cat.created,totalPlaces:s.cat.total,completed:s.phase==='completed'}};}catch(e){return {error:e instanceof PipelineFailure?e.message:'No se pudo revisar la integración local.'};}}
export async function applyLocalHistoryCatalogue(db:Db,user:StaffPrincipal,extended:unknown,full:unknown,confirmation:{confirmed:boolean;reviewHash:string},placeStepLimit=100):Promise<FormResult<string,{runId:string;phase:string;completed:boolean}>>{
 try{if(!user?.subject)fail('No tenés permiso para esta integración local.');if(confirmation?.confirmed!==true)fail('Confirmá la fase revisada.');const s=await prepare(db,user,extended,full);if(s.reviewHash!==confirmation.reviewHash)fail('La fase cambió; revisá nuevamente.');const {input}=s;
 await db.begin(async tx=>{await principal(tx,user);assertProductionHistoryScope(db,'pipeline',input.inputHash,user.subject);await tx`insert into asvo_history.catalogue_history_runs(id,namespace,input_hash,actor)values(${input.id},${input.plan.namespace},${input.inputHash},${user.subject}) on conflict do nothing`;});
 if(s.phase==='completed')return {saved:true,runId:input.id,phase:s.phase,completed:true};
 if(s.phase==='places'){const r=await applyLocalPlaceCatalogue(db,user,input.full.placeAnnex,{confirmed:true,reviewHash:s.cat.reviewHash},placeStepLimit);if(r.saved!==true)return {error:r.error??'No se confirmó la creación local.'};return {saved:true,runId:input.id,phase:'places',completed:false};}
 if(s.phase==='principal'||s.phase==='reserva'){
 const r=s.phase==='principal'&&s.main?await applyLocalArchive(db,user,input.extended,{confirmed:true,reviewHash:s.main.reviewHash,expectedNamespaceVersion:s.main.namespaceVersion,placeSelections:s.selections}):s.reserve?await applyLocalReserveArchive(db,user,input.full,{confirmed:true,reviewHash:s.reserve.reviewHash,expectedNamespaceVersion:s.reserve.namespaceVersion}):fail('Falta revisar la fase.');
 if(r.saved!==true)return {error:r.error??'No se confirmó el archivo local.'};
 await db.begin(async tx=>{await principal(tx,user);assertProductionHistoryScope(db,'pipeline',input.inputHash,user.subject);const [run]=await tx<Run[]>`select * from asvo_history.catalogue_history_runs where id=${input.id} for update`;if(!run||run.completed)fail('La ejecución ya cambió.');if(s.phase==='principal'){if(run.principal_batch_id&&run.principal_batch_id!==r.batchId)fail('Conflicto en lote principal.');if(!run.principal_batch_id)await tx`update asvo_history.catalogue_history_runs set principal_batch_id=${r.batchId} where id=${input.id}`;}else{if(run.reserve_batch_id&&run.reserve_batch_id!==r.batchId)fail('Conflicto en lote de reserva.');if(!run.reserve_batch_id)await tx`update asvo_history.catalogue_history_runs set reserve_batch_id=${r.batchId} where id=${input.id}`;}await tx`insert into asvo_history.catalogue_history_events(run_id,phase,actor)values(${input.id},${s.phase},${user.subject}) on conflict do nothing`;});return {saved:true,runId:input.id,phase:s.phase,completed:false};
 }
 await db.begin(async tx=>{await principal(tx,user);await placeLock(tx,false);await tx`lock table places in share mode`;const [run]=await tx<Run[]>`select * from asvo_history.catalogue_history_runs where id=${input.id} for update`;if(!run?.principal_batch_id||!run.reserve_batch_id)fail('Faltan fases de archivo.');if(run.completed)return;
 const recheck=data(await reviewLocalPlaceCatalogue(db,user,input.full.placeAnnex));if(recheck.reviewHash!==s.cat.reviewHash)fail('El catálogo cambió antes de finalizar.');
 const rows=await tx`select document from asvo_history.place_catalogue_correspondences where namespace=${input.plan.namespace} order by reference`;
 for(const row of rows){const d:unknown=row.document;if(!obj(d)||typeof d.reference!=='string'||typeof d.originId!=='string'||!Array.isArray(d.targets))fail('Correspondencia inválida.');const source=input.records.get(d.originId);if(!source)fail('No existe el documento de origen.');const scope=source.scope;if(!['principal','reserva'].includes(scope))fail('Ámbito inválido.');await tx`insert into asvo_history.catalogue_history_documents(run_id,reference,record_id,scope,principal_batch_id,reserve_batch_id,document)values(${input.id},${d.reference},${d.originId},${scope},${scope==='principal'?run.principal_batch_id:null},${scope==='reserva'?run.reserve_batch_id:null},${row.document})`;
 for(const target of d.targets){if(!obj(target)||typeof target.placeId!=='string'||typeof target.candidateRef!=='string'||typeof target.placeVersion!=='string')fail('Destino inválido.');const place=await placeDetail(tx,target.placeId);if(!place||place.version!==target.placeVersion)fail('La ficha cambió; revisá los vínculos.');await tx`insert into asvo_history.catalogue_history_place_links(run_id,reference,candidate_ref,place_id,version,snapshot)values(${input.id},${d.reference},${target.candidateRef},${target.placeId},${target.placeVersion},${tx.json({placeId:place.id,version:place.version,path:place.path})})`;}}
 assertProductionHistoryScope(db,'pipeline',input.inputHash,user.subject);
 await tx`update asvo_history.catalogue_history_runs set completed=true where id=${input.id}`;await tx`insert into asvo_history.catalogue_history_events(run_id,phase,actor)values(${input.id},'completed',${user.subject})`;});
 return {saved:true,runId:input.id,phase:'completed',completed:true};
 }catch(e){return {error:e instanceof PipelineFailure?e.message:'No se confirmó la fase local. Los commits anteriores se conservan; revisá el progreso antes de reintentar.'};}
}
