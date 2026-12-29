import 'server-only';
import type postgres from 'postgres';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalText,historicalId} from './historical-reading';
import {unrealizedHash,groupUnrealizedHistory} from './unrealized-history-plan.mjs';
import {regularizationId} from './historical-regularization';
import {audit} from './registration';
import type {FormResult} from './form-result';
export type UnrealizedSource={id:string;revisionId:string;managementVersion:string;starts:string;ends:string;status:string;unit:string|null;placeIds:string[];location:string;reference?:string};
type Group={key:string;starts:string;ends:string;placeIds:string[];location:string;unit:string|null;sources:UnrealizedSource[]};
export type UnrealizedPlan={key:string;reason:string;groups:Group[];blocked:{id:string;reason:string}[]};
type Receipt={outings:{id:string;key:string;registrations:number}[];registrations:number};
type SourceRow={id:string;batch_id:string;revision_id:string;management_version:string;management_conflict:boolean;entity:string;scope:string;raw:unknown;associated_outing_id:string|null;operational_registration_id:string|null;management_places:unknown};
type PlaceRow={place_id:string;snapshot:{version:string;path:{id:string;name:string;version:string}[]}};
export function validateUnrealizedPlan(plan:UnrealizedPlan){
 if(!plan||!/^[-a-z0-9]{1,120}$/.test(plan.key)||typeof plan.reason!=='string'||!plan.reason.trim()||plan.reason.length>2000||!Array.isArray(plan.groups)||!plan.groups.length||plan.groups.length>100||!Array.isArray(plan.blocked))throw Error('PLAN_INVALIDO');
 const rebuilt=groupUnrealizedHistory(plan.groups.flatMap(g=>g.sources));
 if(rebuilt.blocked.length||JSON.stringify(rebuilt.groups)!==JSON.stringify(plan.groups)||plan.blocked.some(b=>!historicalId(b.id)||plan.groups.some(g=>g.sources.some(s=>s.id===b.id))))throw Error('AGRUPACION_DIFIERE');
 return unrealizedHash(plan);
}
/** Closed attempts only: original cancellations are linked, never copied into registrations. */
export async function createUnrealizedHistory(db:postgres.Sql,user:StaffPrincipal,plan:UnrealizedPlan,approval:{confirmed:boolean;planHash:string},now=new Date()):Promise<FormResult<string,{receipt:Receipt;replayed:boolean}>>{
 try{const planHash=validateUnrealizedPlan(plan);if(approval?.confirmed!==true||approval.planHash!==planHash)return {error:'Confirmá el plan exacto.'};
 return await db.begin(async tx=>{
  if(!user?.subject)return {error:'Iniciá sesión.'};
  const grants=await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject} for share`;if(!allows({subject:user.subject,grants},'history.manage'))return {error:'Solo Coordinación general puede crear estos registros históricos.'};
  await tx`select pg_advisory_xact_lock(622617810)`;
  const[prior]=await tx<{plan_hash:string;receipt:Receipt}[]>`select plan_hash,receipt from asvo_history.unrealized_runs where key=${plan.key}`;
  if(prior){if(prior.plan_hash!==planHash)throw Error('PLAN_EXISTENTE_DISTINTO');return {saved:true,receipt:prior.receipt,replayed:true} as const;}
  for(const id of plan.groups.flatMap(g=>g.sources.map(s=>s.id)).sort()){await tx`select pg_advisory_xact_lock(hashtextextended(${'history-management:'+id},0))`;await tx`select id from asvo_history.records where id=${id} for update`;}
  const receipt:Receipt={outings:[],registrations:0};
  for(const g of plan.groups){
   let snapshots:PlaceRow[]=[];
   for(const s of g.sources){
    const[r]=await tx<SourceRow[]>`${historicalDocumentsQuery(tx,'management')} select * from visible where id=${s.id}`;
    if(!r||r.entity!=='inscripciones'||r.scope!=='reserva'||r.management_conflict||r.revision_id!==s.revisionId||r.management_version!==s.managementVersion||r.associated_outing_id||r.operational_registration_id||r.management_places!==null||historicalText(r.raw,'estado')!==s.status||historicalText(r.raw,'llegada')!==s.starts||historicalText(r.raw,'regreso')!==s.ends||(historicalText(r.raw,'unidad')||null)!==s.unit)throw Error('ORIGEN_CAMBIO');
    const places=await tx<PlaceRow[]>`select distinct l.place_id,l.snapshot from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference join asvo_history.catalogue_history_runs run on run.id=d.run_id where run.completed and d.record_id=${s.id} and d.reserve_batch_id=${r.batch_id} order by l.place_id`;
    if(JSON.stringify(places.map(p=>p.place_id))!==JSON.stringify(g.placeIds))throw Error('LUGAR_CAMBIO');snapshots=places;
   }
   if(g.unit&&!(await tx`select 1 from units where name=${g.unit} for share`).length)throw Error('UNIDAD_NO_DISPONIBLE');
   const[duplicate]=await tx`select id from outings o where starts=${g.starts} and ends=${g.ends} and exists(select 1 from outings_place_destinations p where p.owner_id=o.id and p.place_id=any(${g.placeIds}::uuid[])) limit 1`;
   const[historicalDuplicate]=await tx`${historicalDocumentsQuery(tx,'management')} select id from visible d where entity='salidas' and raw->>'inicio'=${g.starts} and raw->>'fin'=${g.ends} and exists(select 1 from asvo_history.catalogue_history_documents h join asvo_history.catalogue_history_place_links l on l.run_id=h.run_id and l.reference=h.reference where h.record_id=d.id and l.place_id=any(${g.placeIds}::uuid[])) limit 1`;
   if(duplicate||historicalDuplicate)throw Error('SALIDA_EXISTENTE_REVISAR');
   const prepared=[];
   for(const p of snapshots){const current=await tx<{id:string;name:string;version:string}[]>`select id,name,version::text from places where id in ${tx(p.snapshot.path.map(n=>n.id))} for share`;if(current.length!==p.snapshot.path.length||p.snapshot.path.some(n=>!current.some(c=>c.id===n.id&&c.name===n.name&&c.version===String(n.version))))throw Error('LUGAR_CAMBIO');
    const label=p.snapshot.path.map(n=>n.name).join(' › ');prepared.push({format:1,placeId:p.place_id,version:String(p.snapshot.version),name:p.snapshot.path.at(-1)?.name,path:p.snapshot.path.map(n=>({...n,version:String(n.version)})),label,labelSource:'catalogue',fields:{location:{value:label,sourceId:p.place_id,sourceVersion:String(p.snapshot.version)}},actor:user.subject,incorporatedAt:now.toISOString()});}
   const placeSnapshot={...prepared[0],...(prepared.length>1?{destinations:prepared.slice(1)}:{})},location=prepared.map(p=>p.name).join(' + '),title='Solicitud no concretada · '+snapshots.map(p=>p.snapshot.path.at(-1)?.name).join(' + ');
   if(title.length>240||location.length>240)throw Error('ETIQUETA_REQUIERE_REVISION');
   const id=regularizationId(plan.key,'unrealized-outing',g.key),request=regularizationId(plan.key,'unrealized-request',g.key);
   await tx`insert into requests(id,organization,activity,area,outing_defaults,place_id,place_snapshot)values(${request},'Organización no documentada','Actividad no documentada',${location},${tx.json({title,location,unrealizedHistory:true,regularizationKey:plan.key,reasonDocumented:false})},${snapshots[0].place_id},${tx.json(placeSnapshot)})`;
   await tx`insert into outings(id,request_id,title,location,unit,starts,ends,flexible,capacity,status,listed,registration_deadline,place_id,place_snapshot)values(${id},${request},${title},${location},${g.unit},${g.starts},${g.ends},null,null,'no concretada',false,null,${snapshots[0].place_id},${tx.json(placeSnapshot)})`;
   const[o]=await tx<{version:string}[]>`select md5(to_jsonb(o)::text) version from outings o where id=${id}`;
   for(const s of g.sources){await tx`insert into asvo_history.cancelled_associations(record_id,revision_id,historical_outing_id,operational_outing_id,cancelled_status,source_management_version,target_version,plan_hash,actor,reason)values(${s.id},${s.revisionId},null,${id},${s.status},${s.managementVersion},${o.version},${planHash},${user.subject},${plan.reason})`;await audit(tx,user.subject,'Asoció cancelación a solicitud no concretada',s.id,JSON.stringify({outingId:id,sourceRevision:s.revisionId,statusPreserved:s.status,planHash,reason:plan.reason}));receipt.registrations++;}
   await audit(tx,user.subject,'Creó salida histórica no concretada',id,JSON.stringify({planHash,run:plan.key,reason:plan.reason,grouping:'mismos destinos y periodos superpuestos',capacity:null,flexible:null,unit:g.unit,reasonDocumented:false}));receipt.outings.push({id,key:g.key,registrations:g.sources.length});
  }
  await tx`insert into asvo_history.unrealized_runs(key,plan_hash,actor,reason,receipt)values(${plan.key},${planHash},${user.subject},${plan.reason},${tx.json(receipt)})`;
  return {saved:true,receipt,replayed:false} as const;
 });
 }catch(e){return {error:e instanceof Error&&['PLAN_INVALIDO','AGRUPACION_DIFIERE','INVALID_SOURCE','INVALID_SOURCES','INVALID_PLACES','PLAN_EXISTENTE_DISTINTO','ORIGEN_CAMBIO','LUGAR_CAMBIO','UNIDAD_NO_DISPONIBLE','SALIDA_EXISTENTE_REVISAR','ETIQUETA_REQUIERE_REVISION'].includes(e.message)?e.message:'No se confirmó la creación. Revisá el recibo del mismo plan antes de reintentar.'};}
}
