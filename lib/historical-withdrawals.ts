import 'server-only';
import type postgres from 'postgres';
import {createHash} from 'node:crypto';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalId,historicalText} from './historical-reading';
import {uuid,audit} from './registration';
import type {FormResult} from './form-result';
export type HistoricalWithdrawalPlan={volunteerId:string;reason:string;sources:{id:string;revisionId:string;version:string}[]};
export function historicalWithdrawalHash(plan:HistoricalWithdrawalPlan){
 if(!plan||!uuid(plan.volunteerId)||typeof plan.reason!=='string'||!plan.reason.trim()||plan.reason.length>2000||!Array.isArray(plan.sources)||!plan.sources.length||plan.sources.length>50)throw Error('PLAN_INVALIDO');
 const seen=new Set();for(const s of plan.sources){if(!s||!historicalId(s.id)||!historicalId(s.revisionId)||typeof s.version!=='string'||!/^\d+$/.test(s.version)||seen.has(s.id))throw Error('ORIGEN_INVALIDO');seen.add(s.id);}return createHash('sha256').update(JSON.stringify(plan)).digest('hex');
}
/** Unknown reserve registrations only; never remove a person, cancellation, completion or original. */
export async function withdrawHistoricalRegistrations(db:postgres.Sql,user:StaffPrincipal,plan:HistoricalWithdrawalPlan,approval:{confirmed:boolean;planHash:string}):Promise<FormResult<string,{withdrawn:number;replayed:number}>>{
 try{const planHash=historicalWithdrawalHash(plan);if(approval?.confirmed!==true||approval.planHash!==planHash)return {error:'Confirmá los registros exactos a retirar.'};
 return await db.begin(async tx=>{
  if(!user?.subject)return {error:'Iniciá sesión.'};const grants=await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject} for share`;if(!allows({subject:user.subject,grants},'history.manage'))return {error:'Solo Coordinación general puede retirar estos registros.'};
  await tx`select pg_advisory_xact_lock(622617810)`;
  let withdrawn=0,replayed=0;
  for(const s of [...plan.sources].sort((a,b)=>a.id.localeCompare(b.id))){
   await tx`select pg_advisory_xact_lock(hashtextextended(${'history-management:'+s.id},0))`;await tx`select id from asvo_history.records where id=${s.id} for update`;
   const[prior]=await tx`select revision_id,plan_hash from asvo_history.withdrawals where record_id=${s.id}`;if(prior){if(prior.revision_id!==s.revisionId||prior.plan_hash!==planHash)throw Error('RETIRO_EXISTENTE_DISTINTO');replayed++;continue;}
   const[r]=await tx`${historicalDocumentsQuery(tx,'management')} select * from visible where id=${s.id}`;
   if(!r||r.entity!=='inscripciones'||r.scope!=='reserva'||r.revision_id!==s.revisionId||r.management_version!==s.version||r.management_conflict||r.volunteer_id!==plan.volunteerId||historicalText(r.raw,'estado').trim()||historicalText(r.original_raw,'estado_original').trim()||historicalText(r.original_raw,'estado').trim()||r.operational_registration_id||r.associated_outing_id)throw Error('ORIGEN_CAMBIO_O_NO_RETIRABLE');
   if((await tx`select 1 from asvo_history.informes where lead_registration_id=${s.id} limit 1`).length)throw Error('ORIGEN_CON_INFORME');
   await tx`insert into asvo_history.withdrawals(record_id,revision_id,management_version,plan_hash,actor,reason)values(${s.id},${s.revisionId},${s.version},${planHash},${user.subject},${plan.reason})`;
   await audit(tx,user.subject,'Retiró inscripción histórica sin estado',s.id,JSON.stringify({sourceRevision:s.revisionId,sourceVersion:s.version,reason:plan.reason,planHash,originalPreserved:true,dependentReviewsHidden:true}));withdrawn++;
  }return {saved:true,withdrawn,replayed} as const;
 });
 }catch(e){return {error:e instanceof Error&&['PLAN_INVALIDO','ORIGEN_INVALIDO','RETIRO_EXISTENTE_DISTINTO','ORIGEN_CAMBIO_O_NO_RETIRABLE','ORIGEN_CON_INFORME'].includes(e.message)?e.message:'No se confirmó el retiro. Revisá los mismos registros antes de reintentar.'};}
}
