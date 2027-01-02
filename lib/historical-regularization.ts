import 'server-only';
import type postgres from 'postgres';
import {createHash} from 'node:crypto';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalId,historicalText} from './historical-reading';
import {validFormDate} from './form-dates.mjs';
import {audit} from './registration';
import type {FormResult} from './form-result';

type Source={id:string;revision:string;version:string;starts:string;ends:string;originalStatus?:'confirmada'|'completada'};
export type RegularizationGroup={key:string;title:string;location:string;unit:string;starts:string;ends:string;capacity:number;flexible:boolean;status:'confirmada'|'completada';sources:Source[]};
export type RegularizationPlan={key:string;reason:string;groups:RegularizationGroup[]};
type Receipt={outings:{key:string;id:string;status:string;capacity:number;registrations:string[]}[];registrations:number};
type SourceRow={associated_outing_id:string|null;id:string;revision_id:string;management_version:string;management_conflict:boolean;scope:string;entity:string;raw:unknown;original_raw:unknown;batch_id:string;volunteer_id:string|null};
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function regularizationId(key:string,entity:string,reference:string){const h=hash(['historical-regularization-v1',key,entity,reference]);return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;}
/** Explicit groups; never infer a grouping from a date/location overlap. */
export function validateRegularization(plan:RegularizationPlan){
 if(!plan||typeof plan.key!=='string'||!/^[-a-z0-9]{1,120}$/.test(plan.key)||typeof plan.reason!=='string'||!plan.reason.trim()||plan.reason.length>2000||!Array.isArray(plan.groups)||!plan.groups.length||plan.groups.length>24)throw Error('PLAN_INVALIDO');
 const keys=new Set<string>(),sources=new Set<string>();
 for(const g of plan.groups){
  if(!g||typeof g.key!=='string'||!/^[-a-z0-9]{1,120}$/.test(g.key)||keys.has(g.key)||typeof g.title!=='string'||!g.title.trim()||g.title.length>240||typeof g.location!=='string'||!g.location.trim()||g.location.length>240||!['Voluntariado General','Control y Protección/COVIRENA','BRIF','UEA'].includes(g.unit)||!validFormDate(g.starts)||!validFormDate(g.ends)||g.ends<g.starts||!Number.isSafeInteger(g.capacity)||g.capacity<1||g.capacity>10000||typeof g.flexible!=='boolean'||!['confirmada','completada'].includes(g.status)||!Array.isArray(g.sources)||!g.sources.length||g.capacity<g.sources.length)throw Error('GRUPO_INVALIDO');keys.add(g.key);
  for(const s of g.sources){if(!s||(s.originalStatus!==undefined&&!['confirmada','completada'].includes(s.originalStatus))||!historicalId(s.id)||!historicalId(s.revision)||sources.has(s.id)||typeof s.version!=='string'||!/^\d+$/.test(s.version)||!validFormDate(s.starts)||!validFormDate(s.ends)||s.ends<s.starts||s.starts<g.starts||s.ends>g.ends||!g.flexible&&(s.starts!==g.starts||s.ends!==g.ends))throw Error('INSCRIPCION_INVALIDA');sources.add(s.id);}
 }
 return hash(plan);
}
/** Bounded, explicitly approved creation. Original archive, people, policies and mail are untouched. */
export async function regularizeHistorical(db:postgres.Sql,user:StaffPrincipal,plan:RegularizationPlan,approval:{confirmed:boolean;planHash:string},now=new Date()):Promise<FormResult<string,{receipt:Receipt;replayed:boolean}>>{
 try{
  const planHash=validateRegularization(plan);if(approval?.confirmed!==true||approval.planHash!==planHash)return {error:'La confirmación no corresponde al plan revisado.'};
  return await db.begin(async tx=>{
   if(!user?.subject)return {error:'Iniciá sesión.'};
   const grants=await tx<{role:string;unit:string}[]>`select role,unit from public.grants where subject=${user.subject} for share`;
   if(!allows({subject:user.subject,grants},'history.manage'))return {error:'Solo Coordinación general puede regularizar estas inscripciones.'};
   await tx`select pg_advisory_xact_lock(622617809)`;
   const [prior]=await tx<{plan_hash:string;receipt:Receipt}[]>`select plan_hash,receipt from asvo_history.operational_runs where key=${plan.key}`;
   if(prior){if(prior.plan_hash!==planHash)return {error:'Ese identificador ya corresponde a otro plan.'};return {saved:true,receipt:prior.receipt,replayed:true} as const;}
   const receipt:Receipt={outings:[],registrations:0};
   for(const g of plan.groups){
    if(g.status==='completada'&&g.ends>=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Costa_Rica',year:'numeric',month:'2-digit',day:'2-digit'}).format(now))throw Error('COMPLETADA_ANTES_DEL_REGRESO');
    if(!(await tx`select 1 from units where name=${g.unit} for share`).length)throw Error('UNIDAD_NO_DISPONIBLE');
    const sourceRows:SourceRow[]=[];
    for(const s of [...g.sources].sort((a,b)=>a.id.localeCompare(b.id))){
     await tx`select pg_advisory_xact_lock(hashtextextended(${'history-management:'+s.id},0))`;
     await tx`select id from asvo_history.records where id=${s.id} for update`;
     const [r]=await tx<SourceRow[]>`${historicalDocumentsQuery(tx,'management')} select * from visible where id=${s.id}`;
     if(!r||r.entity!=='inscripciones'||r.scope!=='reserva'||r.management_conflict||r.revision_id!==s.revision||r.management_version!==s.version||historicalText(r.raw,'estado')!=='confirmada'||historicalText(r.original_raw,'estado_original').trim().toLowerCase()!==(s.originalStatus??'confirmada')||historicalText(r.raw,'llegada')!==s.starts||historicalText(r.raw,'regreso')!==s.ends||!r.volunteer_id)throw Error('ORIGEN_CAMBIO_O_NO_ADMISIBLE');
     if(r.associated_outing_id||(await tx`select 1 from asvo_history.operational_links where record_id=${s.id}`).length)throw Error('ORIGEN_YA_VINCULADO');
     sourceRows.push(r);
    }
    const people=sourceRows.map(r=>r.volunteer_id);if(new Set(people).size!==people.length)throw Error('PERSONA_REPETIDA_EN_SALIDA');
    const outingId=regularizationId(plan.key,'outing',g.key),requestId=regularizationId(plan.key,'request',g.key);
    const placeRows=await tx<{place_id:string;snapshot:{version:string;path:{id:string;name:string;version:string}[]}}[]>`select distinct l.place_id,l.snapshot from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference join asvo_history.catalogue_history_runs run on run.id=d.run_id where run.completed and d.record_id=${sourceRows[0].id} and d.reserve_batch_id=${sourceRows[0].batch_id} order by l.place_id`;
    const snapshots:object[]=[];
    for(const p of placeRows){const current=await tx<{id:string;version:string;name:string}[]>`select id,version::text,name from places where id in ${tx(p.snapshot.path.map(n=>n.id))} for share`;if(current.length!==p.snapshot.path.length||p.snapshot.path.some(n=>!current.some(c=>c.id===n.id&&c.version===String(n.version)&&c.name===n.name)))throw Error('LUGAR_CAMBIO');snapshots.push({format:1,placeId:p.place_id,version:String(p.snapshot.version),name:p.snapshot.path.at(-1)?.name,path:p.snapshot.path.map(n=>({...n,version:String(n.version)})),label:g.location,labelSource:'custom',fields:{location:{value:g.location,sourceId:p.place_id,sourceVersion:String(p.snapshot.version)}},actor:user.subject,incorporatedAt:now.toISOString()});}
    const placeId=placeRows[0]?.place_id??null,placeSnapshot=snapshots.length?{...snapshots[0],...(snapshots.length>1?{destinations:snapshots.slice(1)}:{})}:null;
    await tx`insert into requests(id,organization,area,activity,outing_defaults,place_id,place_snapshot) values(${requestId},'ASVO',${g.location},${g.title},${tx.json({title:g.title,location:g.location,unit:g.unit,regularizationKey:plan.key})},${placeId},${placeSnapshot?tx.json(placeSnapshot):null})`;
    await tx`insert into outings(id,request_id,title,location,unit,starts,ends,flexible,capacity,status,listed,registration_deadline,place_id,place_snapshot)values(${outingId},${requestId},${g.title},${g.location},${g.unit},${g.starts},${g.ends},${g.flexible},${g.capacity},${g.status},false,null,${placeId},${placeSnapshot?tx.json(placeSnapshot):null})`;
    const registrationIds:string[]=[];
    for(const r of sourceRows){
     const original=historicalText(r.original_raw,'identificacion'),received=historicalText(r.raw,'recibida_en');if(!original||!received||!Number.isFinite(Date.parse(received)))throw Error('RECEPCION_ORIGINAL_REQUERIDA');
     const [person]=await tx`select identification from volunteers where id=${r.volunteer_id} for share`;if(person?.identification!==original)throw Error('IDENTIDAD_DIFIERE');
     const details:Record<string,string|boolean|number>={};
     if(historicalText(r.original_raw,'estado_original').trim().toLowerCase()==='completada')details.historical_participation='completada';
     const transport=historicalText(r.raw,'transporte_propio'),interest=historicalText(r.raw,'interes_70'),seats=historicalText(r.raw,'espacios_ofrecidos');if(['si','no'].includes(transport))details.transporte=transport==='si';if(['si','no'].includes(interest))details.interes70=interest==='si';if(seats&&/^\d+$/.test(seats))details.ofreceTransporte=Number(seats);for(const[k,n]of [['restricciones_alimentarias','alimentacion'],['observaciones','otro']]as const){const v=historicalText(r.raw,k);if(v)details[n]=v;}
     const id=regularizationId(plan.key,'registration',r.id);await tx`insert into registrations(id,outing_id,volunteer_id,identification,received_at,starts,ends,status,details)values(${id},${outingId},${r.volunteer_id},${original},${received},${historicalText(r.raw,'llegada')},${historicalText(r.raw,'regreso')},'confirmada',${tx.json(details)})`;
     await tx`insert into asvo_history.operational_links(record_id,revision_id,run_key,registration_id)values(${r.id},${r.revision_id},${plan.key},${id})`;
     await audit(tx,user.subject,'Regularización de inscripción confirmada',id,JSON.stringify({reason:plan.reason,source:r.id,revision:r.revision_id,sourceManagementVersion:r.management_version,run:plan.key,planHash}));registrationIds.push(id);receipt.registrations++;
    }
    await audit(tx,user.subject,'Creación de salida por regularización',outingId,JSON.stringify({reason:plan.reason,run:plan.key,planHash,capacityBasis:'personas inscritas, autorizado por Coordinación',status:g.status}));receipt.outings.push({key:g.key,id:outingId,status:g.status,capacity:g.capacity,registrations:registrationIds});
   }
   await tx`insert into asvo_history.operational_runs(key,plan_hash,actor,reason,receipt)values(${plan.key},${planHash},${user.subject},${plan.reason},${tx.json(receipt)})`;
   return {saved:true,receipt,replayed:false} as const;
  });
 }catch(error){return {error:error instanceof Error&&['PLAN_INVALIDO','GRUPO_INVALIDO','INSCRIPCION_INVALIDA','ORIGEN_CAMBIO_O_NO_ADMISIBLE','ORIGEN_YA_VINCULADO','LUGAR_CAMBIO','REVISAR_DESTINOS_MULTIPLES','RECEPCION_ORIGINAL_REQUERIDA','IDENTIDAD_DIFIERE','COMPLETADA_ANTES_DEL_REGRESO','PERSONA_REPETIDA_EN_SALIDA','UNIDAD_NO_DISPONIBLE'].includes(error.message)?error.message:'No se confirmó la creación. Revisá el mismo plan antes de reintentar.'};}
}
