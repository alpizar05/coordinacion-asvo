import 'server-only';
import type postgres from 'postgres';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalRecordUrl,type HistoricalEntity,historicalTitle,historicalText,historicalDate,historicalState} from './historical-reading';
import {reconciledRecordReady,type CoordinationRecord,type CoordinationFamily,type Readiness} from './coordination-records';

type HistoryRow={scope:'principal'|'reserva';parent_ids:string[];id:string;entity:HistoricalEntity;raw:unknown;fields:unknown;source_ref:string;volunteer_id:string|null;person_name:string|null;parent_title:string|null;parent_unit:string|null;operational_registration_id:string|null;operational_outing_id:string|null;associated_outing_id:string|null;historical_completed:boolean;course_completed:boolean;management_conflict:boolean;management_overrides:unknown;activity_category:string|null;parent_outing:string|null;parent_call:boolean;has_child_outing:boolean;responsible_registration:boolean};
export function historicalReadiness(row:HistoryRow):Readiness{return {entity:row.entity,parentOuting:!!(row.parent_outing||row.associated_outing_id),parentCall:row.parent_call,hasChildOuting:row.has_child_outing,hasPerson:!!row.volunteer_id,responsibleRegistration:row.responsible_registration,conflict:row.management_conflict,operationalRegistration:!!row.operational_registration_id};}
/** Read-only union. Authorization is reloaded from SQL, not trusted from caller grants. */
export async function coordinationRecords(db:postgres.Sql,user:StaffPrincipal,family:CoordinationFamily,entity:'salidas'|'convocatorias'='salidas'):Promise<{rows:CoordinationRecord[];incomplete:number;error?:never}|{rows?:never;incomplete?:never;error:string}>{
 if(!user?.subject)return {error:'No tenés permiso para consultar estos registros.'};
 try{return await db.begin('isolation level repeatable read read only',async tx=>{
 const grants=await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject}`;
 if(!allows({subject:user.subject,grants},'history.read'))return {error:'No tenés permiso para consultar estos registros.'};
 const kind=family==='convocatorias'?entity:family;
 const history=await tx<HistoryRow[]>`${historicalDocumentsQuery(tx,'management')} select d.*,array(select e.parent_id from edges e where e.child_id=d.id and e.batch_id=d.batch_id) parent_ids,
 (select e.parent_id from edges e join documents p on p.id=e.parent_id and p.batch_id=e.batch_id where e.child_id=d.id and e.batch_id=d.batch_id and p.entity='salidas' limit 1) parent_outing,
 exists(select 1 from edges e join documents p on p.id=e.parent_id and p.batch_id=e.batch_id where e.child_id=d.id and e.batch_id=d.batch_id and p.entity='convocatorias') parent_call,
 exists(select 1 from edges e join documents c on c.id=e.child_id and c.batch_id=e.batch_id where e.parent_id=d.id and e.batch_id=d.batch_id and c.entity='salidas') has_child_outing,
 exists(select 1 from asvo_history.informes i join documents r on r.id=i.lead_registration_id and r.batch_id=i.batch_id where i.record_id=d.id and i.batch_id=d.batch_id and r.entity='inscripciones' and exists(select 1 from edges e where e.parent_id=i.salida_id and e.child_id=r.id and e.batch_id=i.batch_id)) responsible_registration
 from visible d where d.entity=${kind} order by d.id`;
 const ready=history.filter(row=>reconciledRecordReady(historicalReadiness(row)));
 const linked=new Map(history.filter(row=>row.operational_registration_id).map(row=>[row.operational_registration_id,row]));
 const rows:CoordinationRecord[]=ready.map(row=>({scope:row.scope,relations:[...row.parent_ids,...(row.associated_outing_id?[row.associated_outing_id]:[])],location:historicalText(row.raw,'lugar')||null,listed:null,id:row.id,title:historicalTitle(row.raw,row.source_ref,row.parent_title||''),person:row.person_name,personId:row.volunteer_id,unit:historicalText(row.raw,'unidad')||row.parent_unit||'',starts:historicalDate(row.fields,'inicio','llegada','inicio_real'),ends:historicalDate(row.fields,'fin','regreso','fin_real'),status:row.management_overrides&&typeof row.management_overrides==='object'&&Object.hasOwn(row.management_overrides,'estado')?(historicalText(row.raw,'estado')||'Sin estado de gestión'):historicalState(row.raw,row.historical_completed||row.course_completed),href:historicalRecordUrl(row.entity,row.id),outingHref:row.parent_outing||row.associated_outing_id?`/coordinacion/salidas/${row.parent_outing||row.associated_outing_id}`:null,origin:'conciliado',category:row.activity_category}));
 if(kind==='salidas'){
 const live=await tx<{id:string;title:string;unit:string;starts:string;ends:string;status:string;category:string|null;location:string;listed:boolean}[]>`select id,title,unit,starts::text,ends::text,status,category,location,listed from outings order by starts desc,id`;
 rows.push(...live.map(row=>({...row,person:null,personId:null,href:`/coordinacion/salidas/${row.id}`,outingHref:null,origin:'operativo' as const})));
 }else if(kind==='inscripciones'){
 const live=await tx<{id:string;title:string;unit:string;starts:string;ends:string;status:string;category:string|null;person:string;personId:string|null;outing_id:string;version:string;identification:string;outingStatus:string;flexible:boolean;outingStarts:string;outingEnds:string}[]>`select r.id,o.title,o.unit,r.starts::text,r.ends::text,r.status,o.category,concat_ws(' ',v.name,v.surname,v.second_surname) person,v.id as "personId",o.id outing_id,md5(to_jsonb(r)::text) version,r.identification,o.status "outingStatus",o.flexible,o.starts::text "outingStarts",o.ends::text "outingEnds" from registrations r join outings o on o.id=r.outing_id left join volunteers v on v.id=r.volunteer_id order by r.id`;
 rows.push(...live.map(row=>({scope:linked.get(row.id)?.scope,relations:[row.outing_id,...(linked.get(row.id)?.parent_ids||[])],id:row.id,title:row.title,person:row.person,personId:row.personId,unit:row.unit,starts:row.starts,ends:row.ends,status:row.status,category:row.category,href:`/coordinacion/salidas/${row.outing_id}#inscripcion-${row.id}`,outingHref:`/coordinacion/salidas/${row.outing_id}`,origin:'operativo' as const,registration:row})));
 }else if(kind==='informes'){
 const live=await tx<{id:string;title:string;unit:string;starts:string|null;ends:string|null;status:string;category:string|null;person:string;personId:string|null;outing_id:string;lead_registration_id:string}[]>`select p.id,o.title,o.unit,p.starts::text,p.ends::text,p.status,o.category,p.lead_name person,r.volunteer_id "personId",o.id outing_id,p.lead_registration_id from outing_reports p join outings o on o.id=p.outing_id left join registrations r on r.id=p.lead_registration_id order by p.id`;
 rows.push(...live.map(row=>({...row,href:`/coordinacion/salidas/${row.outing_id}/resumen?informe=${row.lead_registration_id}#informe-${row.lead_registration_id}`,outingHref:`/coordinacion/salidas/${row.outing_id}`,origin:'operativo' as const})));
 }else{
 const live=await tx<{id:string;title:string;unit:string;starts:string|null;ends:string|null;status:string|null;category:string|null}[]>`select q.id,coalesce(q.outing_defaults->>'title',min(o.title),q.activity) title,min(o.unit) unit,min(o.starts)::text starts,max(o.ends)::text ends,null::text status,null::text category from requests q join outings o on o.request_id=q.id group by q.id`;
 rows.push(...live.map(row=>({...row,status:'Estado según sus salidas',person:null,personId:null,href:`/coordinacion/colecciones/automaticas/${row.id}`,outingHref:null,origin:'operativo' as const})));
 }
 if(kind==='salidas'||kind==='convocatorias'){
 const groups=await tx<{id:string;call_id:string;title:string;starts:string;ends:string;category:string|null;places:{path:{name:string}[]}[]}[]>`select id,call_id,title,starts::text,ends::text,category,places from asvo_history.activity_groups order by starts,id`;
 rows.push(...groups.map(g=>({id:kind==='salidas'?g.id:g.call_id,title:g.title,location:g.places.map(p=>p.path.map(n=>n.name).join(' › ')).join(' / '),listed:null,person:null,personId:null,unit:'',starts:g.starts,ends:g.ends,status:'Estado de actividad no documentado',href:historicalRecordUrl(kind,kind==='salidas'?g.id:g.call_id),outingHref:kind==='convocatorias'?historicalRecordUrl('salidas',g.id):null,origin:'conciliado' as const,category:g.category})));
 }
 return {rows,incomplete:history.filter(row=>!row.operational_registration_id&&!reconciledRecordReady(historicalReadiness(row))).length};
 });}catch{return {error:'No se pudieron consultar los registros. Volvé a intentarlo.'};}
}
