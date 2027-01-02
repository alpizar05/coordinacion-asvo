import 'server-only';
import type postgres from 'postgres';
import {createHash} from 'node:crypto';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalId,historicalText} from './historical-reading';
import {validFormDate} from './form-dates.mjs';
import {audit} from './registration';
import type {FormResult} from './form-result';
export type ActivityGroupingPlan={key:string;reason:string;groups:{key:string;title:string;starts:string;ends:string;category:'curso'|null;placeIds:string[];sources:{id:string;revision:string;version:string;person:string;starts:string;ends:string;state:string;originalState:string}[]}[]};
export type ActivityGroupingReceipt={groups:{id:string;callId:string;key:string;members:number}[];members:number};
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function activityGroupingHash(plan:ActivityGroupingPlan){
 if(!plan||!/^[-a-z0-9]{1,100}$/.test(plan.key)||!plan.reason?.trim()||plan.reason.length>2000||!Array.isArray(plan.groups)||!plan.groups.length||plan.groups.length>100)throw Error('PLAN_INVALIDO');
 const keys=new Set(),sources=new Set();for(const g of plan.groups){
 if(!g.key||keys.has(g.key)||g.key.length>100||!g.title?.trim()||g.title.length>500||!validFormDate(g.starts)||!validFormDate(g.ends)||g.starts>g.ends||g.category!==null&&g.category!=='curso'||!g.placeIds.length||g.placeIds.length>32||new Set(g.placeIds).size!==g.placeIds.length||!g.sources.length)throw Error('GRUPO_INVALIDO');keys.add(g.key);
 const people=new Set();for(const s of g.sources){if(!historicalId(s.id)||!historicalId(s.revision)||!/^\d+$/.test(s.version)||!s.person||people.has(s.person)||sources.has(s.id)||!validFormDate(s.starts)||!validFormDate(s.ends)||s.starts>s.ends||s.starts<g.starts||s.ends>g.ends||!['completada','Cancelada por voluntariado'].includes(s.originalState))throw Error('FUENTE_INVALIDA');sources.add(s.id);people.add(s.person);}
 if(g.starts!==g.sources.reduce((a,s)=>a<s.starts?a:s.starts,g.sources[0].starts)||g.ends!==g.sources.reduce((a,s)=>a>s.ends?a:s.ends,g.sources[0].ends))throw Error('PERIODO_DIFIERE');
 }
 return hash(plan);
}
export async function applyHistoricalActivityGroups(db:postgres.Sql,user:StaffPrincipal,plan:ActivityGroupingPlan,approval:{confirmed:boolean;planHash:string}):Promise<FormResult<string,{receipt:ActivityGroupingReceipt;replayed:boolean}>>{
 try{const planHash=activityGroupingHash(plan);if(!approval.confirmed||approval.planHash!==planHash)return {error:'Confirmá el plan exacto.'};
 return await db.begin(async tx=>{
 const grants=user?.subject?await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject} for share`:[];
 if(!user||!allows({subject:user.subject,grants},'history.manage'))throw Error('ACCESO_DENEGADO');
 await tx`select pg_advisory_xact_lock(622617810)`;
 const [prior]=await tx<{plan_hash:string;receipt:ActivityGroupingReceipt}[]>`select plan_hash,receipt from asvo_history.activity_group_runs where key=${plan.key}`;
 if(prior){if(prior.plan_hash!==planHash)throw Error('PLAN_EXISTENTE_DISTINTO');return {saved:true,receipt:prior.receipt,replayed:true} as const;}
 const receipt:ActivityGroupingReceipt={groups:[],members:0};
 const sourceIds=plan.groups.flatMap(g=>g.sources.map(s=>s.id)).sort();
 await tx`select pg_advisory_xact_lock(hashtextextended('history-management:'||id,0)) from (select unnest(${sourceIds}::text[]) id order by id) locks`;
 await tx`select id from asvo_history.records where id in ${tx(sourceIds)} order by id for update`;
 const currentSources=await tx`${historicalDocumentsQuery(tx,'management')} select d.*,exists(select 1 from edges e join visible p on p.id=e.parent_id and p.batch_id=e.batch_id where e.child_id=d.id and p.entity='salidas') has_parent_outing from visible d where d.id in ${tx(sourceIds)}`;
 const sourceIndex=new Map(currentSources.map(r=>[r.id,r]));
 const catalogue=await tx<{record_id:string;reserve_batch_id:string|null;principal_batch_id:string|null;id:string;path:{id:string;name:string;version:string}[]}[]>`select distinct d.record_id,d.reserve_batch_id,d.principal_batch_id,l.place_id id,l.snapshot->'path' path from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference join asvo_history.catalogue_history_runs cr on cr.id=d.run_id where cr.completed and d.record_id in ${tx(sourceIds)} and (d.reserve_batch_id in (select id from asvo_history.reserve_batches) or d.principal_batch_id in (select id from asvo_history.batches)) order by d.record_id,id`;
 const lockedPlaces=await tx<{id:string;version:string;name:string}[]>`select id,version::text,name from places order by id for share`;
 for(const g of plan.groups){
 let approvedPlaces:{id:string;path:{id:string;name:string;version:string}[]}[]=[];
 for(const s of g.sources){
 const r=sourceIndex.get(s.id);
 if(!r||r.entity!=='inscripciones'||r.scope!=='reserva'||r.management_conflict||r.revision_id!==s.revision||r.management_version!==s.version||r.volunteer_id!==s.person||r.operational_registration_id||r.associated_outing_id||historicalText(r.raw,'llegada')!==s.starts||historicalText(r.raw,'regreso')!==s.ends||historicalText(r.raw,'estado')!==s.state||historicalText(r.original_raw,'estado_original')!==s.originalState||(r.activity_category||null)!==g.category)throw Error('ORIGEN_CAMBIO');
 if(r.has_parent_outing)throw Error('ORIGEN_YA_TIENE_SALIDA');
 const places=Array.isArray(r.management_places)?r.management_places.map(p=>({id:historicalText(p,'placeId'),path:p.path})):catalogue.filter(p=>p.record_id===s.id&&(p.reserve_batch_id===r.batch_id||p.principal_batch_id===r.batch_id));
 if(JSON.stringify(places.map(p=>p.id).sort())!==JSON.stringify([...g.placeIds].sort()))throw Error('LUGARES_CAMBIARON');
 if(places.some(p=>!Array.isArray(p.path)||p.path.some(n=>/no indicad[oa]|no especificad[oa]/iu.test(n.name))))throw Error('LUGAR_INSUFICIENTE');approvedPlaces=places;
 }
 for(const p of approvedPlaces){if(p.path.some(n=>!lockedPlaces.some(r=>r.id===n.id&&r.name===n.name&&r.version===String(n.version))))throw Error('CATALOGO_CAMBIO');}
 const id=hash(['approved-history-group',plan.key,g.key]),callId=hash(['approved-history-call',plan.key,g.key]);
 await tx`insert into asvo_history.activity_groups(id,call_id,run_key,group_key,title,starts,ends,category,places,actor)values(${id},${callId},${plan.key},${g.key},${g.title},${g.starts},${g.ends},${g.category},${tx.json(approvedPlaces)},${user.subject})`;
 await tx`insert into asvo_history.activity_group_members ${tx(g.sources.map(s=>({record_id:s.id,revision_id:s.revision,source_management_version:s.version,group_id:id})))}`;
 await audit(tx,user.subject,'Agrupó actividad histórica aprobada',id,JSON.stringify({planHash,run:plan.key,group:g.key,sourceRecords:g.sources.map(s=>s.id),reason:plan.reason}));receipt.groups.push({id,callId,key:g.key,members:g.sources.length});receipt.members+=g.sources.length;
 }
 await tx`insert into asvo_history.activity_group_runs(key,plan_hash,actor,reason,receipt)values(${plan.key},${planHash},${user.subject},${plan.reason},${tx.json(receipt)})`;
 return {saved:true,receipt,replayed:false} as const;
 });
 }catch(e){return {error:e instanceof Error?['PLAN_INVALIDO','GRUPO_INVALIDO','FUENTE_INVALIDA','PERIODO_DIFIERE','ACCESO_DENEGADO','PLAN_EXISTENTE_DISTINTO','ORIGEN_CAMBIO','ORIGEN_YA_TIENE_SALIDA','LUGARES_CAMBIARON','LUGAR_INSUFICIENTE','CATALOGO_CAMBIO'].includes(e.message)?e.message:'No se confirmó la agrupación; revisá el recibo antes de reintentar.':'No se confirmó la agrupación.'};}
}

export async function readHistoricalActivityGroup(db:postgres.Sql,user:StaffPrincipal,id:string){
 if(!user?.subject||!historicalId(id))return null;
 return db.begin('isolation level repeatable read read only',async tx=>{
 const grants=await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject}`;
 if(!allows({subject:user.subject,grants},'history.read'))return null;
 const [group]=await tx<{id:string;call_id:string;title:string;starts:string;ends:string;category:string|null;places:{id:string;path:{name:string}[]}[]}[]>`select id,call_id,title,starts::text,ends::text,category,places from asvo_history.activity_groups where id=${id} or call_id=${id}`;
 if(!group)return null;
 const members=await tx<{id:string;person_name:string;volunteer_id:string;raw:unknown;original_raw:unknown;historical_completed:boolean;course_completed:boolean}[]>`${historicalDocumentsQuery(tx,'management')} select d.id,d.person_name,d.volunteer_id,d.raw,d.original_raw,d.historical_completed,d.course_completed from visible d join asvo_history.activity_group_members gm on gm.record_id=d.id where gm.group_id=${group.id} order by d.person_name,d.id`;
 return {group,members:members.map(r=>({id:r.id,name:r.person_name,personId:r.volunteer_id,starts:historicalText(r.raw,'llegada'),ends:historicalText(r.raw,'regreso'),state:r.historical_completed||r.course_completed?'completada':historicalText(r.raw,'estado')||historicalText(r.original_raw,'estado_original')||'Sin estado documentado'}))};
 });
}
