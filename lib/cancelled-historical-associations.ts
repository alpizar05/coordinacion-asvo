import 'server-only';
import type postgres from 'postgres';
import {createHash} from 'node:crypto';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalId,historicalText} from './historical-reading';
import {uuid,audit} from './registration';
import type {FormResult} from './form-result';
type Association={recordId:string;revisionId:string;managementVersion:string;outingId:string;targetVersion:string};
export type CancelledAssociationPlan={reason:string;associations:Association[]};
type Row={id:string;revision_id:string;management_version:string;management_conflict:boolean;raw:unknown;entity:string;scope:string;operational_registration_id:string|null};
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function cancelledAssociationHash(plan:CancelledAssociationPlan){
 if(!plan||typeof plan.reason!=='string'||!plan.reason.trim()||plan.reason.length>2000||!Array.isArray(plan.associations)||!plan.associations.length||plan.associations.length>100)throw Error('PLAN_INVALIDO');
 const seen=new Set();for(const a of plan.associations){if(!a||!historicalId(a.recordId)||!historicalId(a.revisionId)||typeof a.managementVersion!=='string'||!/^\d+$/.test(a.managementVersion)||!historicalId(a.outingId)&&!uuid(a.outingId)||typeof a.targetVersion!=='string'||!a.targetVersion||seen.has(a.recordId))throw Error('ASOCIACION_INVALIDA');seen.add(a.recordId);}return hash(plan);
}
async function source(tx:postgres.TransactionSql,id:string){const[r]=await tx<Row[]>`${historicalDocumentsQuery(tx,'management')} select * from visible where id=${id}`;return r;}
async function places(tx:postgres.TransactionSql,id:string){
 const[r]=await tx<{management_places:unknown;batch_id:string}[]>`${historicalDocumentsQuery(tx,'management')} select management_places,batch_id from visible where id=${id}`;
 if(!r)throw Error('ORIGEN_NO_DISPONIBLE');
 if(Array.isArray(r.management_places))return r.management_places.map(p=>historicalText(p,'placeId')).filter(Boolean).sort();
 const rows=await tx<{place_id:string}[]>`select distinct l.place_id from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference join asvo_history.catalogue_history_runs run on run.id=d.run_id where run.completed and d.record_id=${id} and (d.principal_batch_id=${r.batch_id} or d.reserve_batch_id=${r.batch_id}) order by l.place_id`;
 return rows.map(r=>r.place_id);
}
/** User-approved cancelled associations only; never normalize states, duplicate registrations or notify. */
export async function associateCancelled(db:postgres.Sql,user:StaffPrincipal,plan:CancelledAssociationPlan,approval:{confirmed:boolean;planHash:string}):Promise<FormResult<string,{linked:number;replayed:number}>>{
 try{const planHash=cancelledAssociationHash(plan);if(!approval?.confirmed||approval.planHash!==planHash)return {error:'Confirmá el plan exacto de asociaciones.'};
 return await db.begin(async tx=>{
  if(!user?.subject)return {error:'Iniciá sesión.'};
  const grants=await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject} for share`;if(!allows({subject:user.subject,grants},'history.manage'))return {error:'Solo Coordinación general puede asociar estos documentos.'};
  await tx`select pg_advisory_xact_lock(622617810)`;
  for(const id of [...new Set(plan.associations.flatMap(a=>[a.recordId,...(historicalId(a.outingId)?[a.outingId]:[])]))].sort())await tx`select pg_advisory_xact_lock(hashtextextended(${'history-management:'+id},0))`;
  let linked=0,replayed=0;
  for(const a of [...plan.associations].sort((a,b)=>a.recordId.localeCompare(b.recordId))){
   const[existing]=await tx`select * from asvo_history.cancelled_associations where record_id=${a.recordId}`;
   if(existing){if(existing.plan_hash!==planHash||existing.revision_id!==a.revisionId||(existing.historical_outing_id??existing.operational_outing_id)!==a.outingId)throw Error('ASOCIACION_EXISTENTE_DISTINTA');replayed++;continue;}
   const r=await source(tx,a.recordId);if(!r||r.scope!=='reserva'||r.entity!=='inscripciones'||r.management_conflict||r.revision_id!==a.revisionId||r.management_version!==a.managementVersion||r.operational_registration_id)throw Error('ORIGEN_CAMBIO');
   const state=historicalText(r.raw,'estado');if(!['cancelada por voluntariado','cancelada por coordinación'].includes(state))throw Error('INSCRIPCION_NO_CANCELADA');
   let starts:string,ends:string,targetPlaces:string[];
   if(historicalId(a.outingId)){const o=await source(tx,a.outingId);if(!o||o.entity!=='salidas'||o.management_conflict||`${o.revision_id}/${o.management_version}`!==a.targetVersion)throw Error('SALIDA_CAMBIO');starts=historicalText(o.raw,'inicio');ends=historicalText(o.raw,'fin');targetPlaces=await places(tx,o.id);}
   else{const[o]=await tx<{starts:string;ends:string;version:string}[]>`select starts::text,ends::text,md5(to_jsonb(o)::text) version from outings o where id=${a.outingId} for update`;if(!o||o.version!==a.targetVersion)throw Error('SALIDA_CAMBIO');starts=o.starts;ends=o.ends;targetPlaces=(await tx<{place_id:string}[]>`select place_id from outings_place_destinations where owner_id=${a.outingId} order by place_id`).map(p=>p.place_id);}
   const sourcePlaces=await places(tx,r.id);if(!starts||!ends||historicalText(r.raw,'llegada')!==starts||historicalText(r.raw,'regreso')!==ends||!sourcePlaces.length||JSON.stringify(sourcePlaces)!==JSON.stringify(targetPlaces))throw Error('NO_COINCIDENCIA_EXACTA');
   await tx`insert into asvo_history.cancelled_associations(record_id,revision_id,historical_outing_id,operational_outing_id,cancelled_status,source_management_version,target_version,plan_hash,actor,reason)values(${r.id},${r.revision_id},${historicalId(a.outingId)?a.outingId:null},${uuid(a.outingId)?a.outingId:null},${state},${a.managementVersion},${a.targetVersion},${planHash},${user.subject},${plan.reason})`;
   await audit(tx,user.subject,'Vinculó inscripción histórica cancelada',r.id,JSON.stringify({reason:plan.reason,outingId:a.outingId,sourceRevision:r.revision_id,statePreserved:state,planHash}));linked++;
  }return {saved:true,linked,replayed} as const;
 });
 }catch(e){return {error:e instanceof Error&&['PLAN_INVALIDO','ASOCIACION_INVALIDA','ASOCIACION_EXISTENTE_DISTINTA','ORIGEN_CAMBIO','INSCRIPCION_NO_CANCELADA','SALIDA_CAMBIO','NO_COINCIDENCIA_EXACTA','ORIGEN_NO_DISPONIBLE'].includes(e.message)?e.message:'No se confirmó el vínculo. Conservá el mismo plan para revisar el resultado.'};}
}
