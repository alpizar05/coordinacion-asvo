import 'server-only';
import type postgres from 'postgres';
import {allows,type StaffPrincipal} from './authorization';
import {headers} from './historical-review/contract.mjs';
import {historicalCriteria,historicalDate,historicalId,historicalState,historicalText,historicalTitle,historicalSnapshotPath,type HistoricalCriteria,type HistoricalEntity,type HistoricalScope} from './historical-reading';
type ReadResult<T>={data:T;error?:never}|{data?:never;error:string};
export type HistoricalDetail={record:HistoricalItem;originals:{key:string;value:string;knowledge:string}[];parents:HistoricalItem[];children:number;places:{id:string;path:string[]}[]};
type Db=postgres.Sql;type Tx=postgres.TransactionSql;
type DocumentRow={course_completed:boolean;activity_category:string|null;associated_outing_id:string|null;historical_completed:boolean;operational_registration_id:string|null;operational_outing_id:string|null;operational_status:string|null;id:string;namespace:string;batch_id:string;entity:HistoricalEntity;scope:HistoricalScope;source_ref:string;raw:unknown;fields:unknown;original_raw:unknown;original_fields:unknown;revision_id:string;management_version:string;management_conflict:boolean;management_overrides:unknown;management_places:unknown;parent_title:string|null;parent_unit:string|null;lead_report:boolean;volunteer_id:string|null;person_name:string|null};
export type HistoricalItem={courseCompleted?:boolean;category?:string|null;associatedOutingId?:string|null;historicalCompleted:boolean;operationalRegistrationId?:string|null;operationalOutingId?:string|null;id:string;namespace:string;reference:string;entity:HistoricalEntity;scope:HistoricalScope;title:string;unit:string;starts:string|null;ends:string|null;status:string;personId:string|null;personName:string|null;lead:boolean;leadReport:boolean;managementVersion:string;managementConflict:boolean};
export type HistoricalPage={completedCourses?:number;completedHistorical:number;items:HistoricalItem[];total:number;principal:number;reserve:number;page:number;criteria:HistoricalCriteria};
export type HistoricalCount={completedCourses?:number;completedHistorical:number;entity:HistoricalEntity;principal:number;reserve:number;total:number};
const denied='No tenés permiso para consultar este archivo histórico.';
async function authorize(tx:Tx,user:StaffPrincipal,operation:'history.read'|'history.trajectory'){
 if(!user?.subject)throw Error('HISTORY_DENIED');
 const grants=await tx<{role:string;unit:string}[]>`select role,unit from public.grants where subject=${user.subject}`;
 const principal={subject:user.subject,grants};if(!allows(principal,operation))throw Error('HISTORY_DENIED');return principal;
}
export function historicalDocumentsQuery(tx:Tx,projection:'original'|'management'='original'){const managed=projection==='management';const category=tx`coalesce(nullif(d.raw->>'categoria',''),case when ${managed} then coalesce(associated_outing.category,operational_outing.category) end,(select coalesce(nullif(parent.raw->>'categoria',''),nullif(grand.raw->>'categoria','')) from edges e join documents parent on parent.id=e.parent_id and parent.batch_id=e.batch_id left join edges ge on ge.child_id=parent.id and ge.batch_id=parent.batch_id left join documents grand on grand.id=ge.parent_id and grand.batch_id=ge.batch_id and grand.entity='convocatorias' where e.child_id=d.id and e.batch_id=d.batch_id and parent.entity in('salidas','convocatorias') limit 1))`;return tx`
 with main_batches as (select distinct on(namespace) id,namespace from asvo_history.batches order by namespace,namespace_version desc),
 reserve_batches as (select distinct on(namespace) id,namespace from asvo_history.reserve_batches order by namespace,namespace_version desc),
 source_documents as (
 select r.id,r.namespace,m.batch_id,r.entity,m.scope,r.source_ref,v.raw,v.fields,v.id revision_id from main_batches b join asvo_history.members m on m.batch_id=b.id join asvo_history.records r on r.id=m.record_id join asvo_history.revisions v on v.id=m.revision_id
 union all
 select r.id,r.namespace,m.batch_id,r.entity,m.scope,r.source_ref,v.raw,v.fields,v.id revision_id from reserve_batches b join asvo_history.reserve_members m on m.batch_id=b.id join asvo_history.records r on r.id=m.record_id join asvo_history.revisions v on v.id=m.revision_id
 ),documents as (
 select s.id,s.namespace,s.batch_id,s.entity,s.scope,s.source_ref,s.revision_id,s.raw original_raw,s.fields original_fields,
 s.raw||coalesce(case when ${managed} and m.base_revision_id=s.revision_id then m.overrides end,'{}'::jsonb) raw,
 s.fields||coalesce((select jsonb_object_agg(k,jsonb_build_object('value',v,'knowledge',case when v='null'::jsonb then 'desconocido' else 'gestion_explicita' end)) from jsonb_each(case when ${managed} and m.base_revision_id=s.revision_id then m.overrides else '{}'::jsonb end) as e(k,v)),'{}'::jsonb) fields,
 case when ${managed} then coalesce(m.version,0)::text else '0' end management_version,(${managed} and coalesce(m.base_revision_id<>s.revision_id,false)) management_conflict,
 case when ${managed} then m.overrides end management_overrides,case when ${managed} and m.base_revision_id=s.revision_id then m.places end management_places
 from source_documents s left join asvo_history.management m on m.record_id=s.id and m.scope=s.scope
 where not exists(select 1 from asvo_history.withdrawals w where w.record_id=s.id)
 and not exists(select 1 from asvo_history.reserve_revisiones q join asvo_history.withdrawals w on w.record_id=q.subject_id where s.entity='revisiones' and q.record_id=s.id and q.batch_id=s.batch_id)
 ),edges as (
 select batch_id,convocatoria_id parent_id,record_id child_id from asvo_history.salidas
 union all select batch_id,salida_id,record_id from asvo_history.inscripciones
 union all select batch_id,salida_id,record_id from asvo_history.informes
 union all select batch_id,lead_registration_id,record_id from asvo_history.informes
 union all select batch_id,subject_id,record_id from asvo_history.revisiones
 union all select batch_id,subject_id,record_id from asvo_history.reserve_revisiones
 ),matches as (
 select batch_id,registration_id record_id,volunteer_id from asvo_history.person_matches
 union all select batch_id,record_id,volunteer_id from asvo_history.reserve_inscripciones where volunteer_id is not null
 union all select i.batch_id,i.record_id,p.volunteer_id from asvo_history.informes i join asvo_history.person_matches p on p.batch_id=i.batch_id and p.registration_id=i.lead_registration_id
 ),visible as (
 select d.*,(d.entity='inscripciones' and d.scope='reserva' and ${category}='curso' and lower(btrim(coalesce(d.original_raw->>'estado_original','')))='completada' and ol.record_id is null and (not coalesce(d.management_overrides ? 'estado',false) or coalesce(d.raw->>'estado'='completada',false))) course_completed,${category} activity_category,case when ${managed} then coalesce(ca.historical_outing_id,ca.operational_outing_id::text,gm.group_id) end associated_outing_id,(d.entity='inscripciones' and d.scope='reserva'
 and ${category} is distinct from 'curso' and lower(btrim(coalesce(d.original_raw->>'estado_original','')))='completada' and ol.record_id is null
 and (not coalesce(d.management_overrides ? 'estado',false) or coalesce(d.raw->>'estado'='completada',false))) historical_completed,
 case when ${managed} then op.id end operational_registration_id,case when ${managed} then op.outing_id end operational_outing_id,case when ${managed} then op.status end operational_status,p.volunteer_id,concat_ws(' ',v.name,v.surname,nullif(v.second_surname,'')) person_name,
 (select nullif(parent.raw->>'titulo','') from edges e join documents parent on parent.batch_id=e.batch_id and parent.id=e.parent_id where e.batch_id=d.batch_id and e.child_id=d.id and parent.entity='salidas' limit 1) parent_title,
 (select nullif(parent.raw->>'unidad','') from edges e join documents parent on parent.batch_id=e.batch_id and parent.id=e.parent_id where e.batch_id=d.batch_id and e.child_id=d.id and parent.entity='salidas' limit 1) parent_unit,
 exists(select 1 from asvo_history.informes i where i.batch_id=d.batch_id and i.lead_registration_id=d.id) lead_report,
 coalesce(d.fields->'inicio'->>'value',d.fields->'llegada'->>'value',d.fields->'inicio_real'->>'value') first_day,
 coalesce(d.fields->'fin'->>'value',d.fields->'regreso'->>'value',d.fields->'fin_real'->>'value') last_day
 from documents d left join asvo_history.activity_group_members gm on gm.record_id=d.id left join asvo_history.cancelled_associations ca on ca.record_id=d.id and ca.revision_id=d.revision_id left join asvo_history.operational_links ol on ol.record_id=d.id left join public.registrations op on op.id=ol.registration_id left join public.outings associated_outing on associated_outing.id=ca.operational_outing_id left join public.outings operational_outing on operational_outing.id=op.outing_id left join matches p on p.batch_id=d.batch_id and p.record_id=d.id left join public.volunteers v on v.id=p.volunteer_id
 ) `;}
function item(row:DocumentRow):HistoricalItem{return {courseCompleted:row.course_completed,category:row.activity_category,associatedOutingId:row.associated_outing_id,historicalCompleted:row.historical_completed,operationalRegistrationId:row.operational_registration_id,operationalOutingId:row.operational_outing_id,id:row.id,namespace:row.namespace,reference:row.source_ref,entity:row.entity,scope:row.scope,title:historicalTitle(row.raw,row.source_ref,row.parent_title||''),unit:historicalText(row.raw,'unidad')||(row.parent_unit?'En la salida: '+row.parent_unit:''),starts:historicalDate(row.fields,'inicio','llegada','inicio_real'),ends:historicalDate(row.fields,'fin','regreso','fin_real'),status:row.operational_status||(row.management_overrides&&typeof row.management_overrides==='object'&&Object.hasOwn(row.management_overrides,'estado')?(historicalText(row.raw,'estado')||'Sin estado de gestión'):historicalState(row.raw,row.historical_completed||row.course_completed)),personId:row.volunteer_id,personName:row.person_name||null,managementVersion:row.management_version,managementConflict:row.management_conflict,leadReport:row.lead_report,lead:!!historicalText(row.raw,'es_70')&&/^(si|sí|true)$/iu.test(historicalText(row.raw,'es_70'))};}
async function page(tx:Tx,criteria:HistoricalCriteria,volunteerId:string|null,projection:'original'|'management'='original'):Promise<HistoricalPage>{
 const like='%'+criteria.buscar.replace(/[\\%_]/g,'\\$&')+'%';
 const where=tx`where (${criteria.categoria}='' or d.activity_category=${criteria.categoria}) and not ${criteria.invalidRange} and (${criteria.tipo}='' or d.entity=${criteria.tipo}) and (${criteria.ambito}='' or d.scope=${criteria.ambito})
 and (${volunteerId}::uuid is null or (d.volunteer_id=${volunteerId}::uuid and d.operational_registration_id is null))
 and (${criteria.relacion}='' or exists(select 1 from edges e where e.batch_id=d.batch_id and e.parent_id=${criteria.relacion} and e.child_id=d.id) or d.associated_outing_id=${criteria.relacion})
 and (${criteria.buscar}='' or d.source_ref ilike ${like} or coalesce(d.raw->>'titulo','') ilike ${like} or coalesce(d.raw->>'lugar','') ilike ${like} or coalesce(d.parent_title,'') ilike ${like} or coalesce(d.person_name,'') ilike ${like} or coalesce(d.raw->>'identificacion','')=${criteria.buscar})
 and (${criteria.desde}='' or d.last_day>=${criteria.desde}) and (${criteria.hasta}='' or d.first_day<=${criteria.hasta})`;
 const [counts]=await tx<{total:number;principal:number;reserve:number;completedHistorical:number;completedCourses:number}[]>`${historicalDocumentsQuery(tx,projection)} select count(*)::int total,count(*) filter(where scope='principal')::int principal,count(*) filter(where scope='reserva')::int reserve,count(distinct d.id) filter(where d.historical_completed)::int "completedHistorical",count(distinct d.id) filter(where d.course_completed)::int "completedCourses" from visible d ${where}`;
 const current=Math.min(criteria.pagina,Math.max(1,Math.ceil(counts.total/25)));
 const rows=await tx<DocumentRow[]>`${historicalDocumentsQuery(tx,projection)} select d.* from visible d ${where} order by coalesce(d.first_day,'') desc,d.namespace,d.entity,d.source_ref,d.id limit 25 offset ${(current-1)*25}`;
 return {...counts,page:current,criteria:{...criteria,pagina:current},items:rows.map(item)};
}
export async function listHistorical(db:Db,user:StaffPrincipal,input:Record<string,unknown>,projection:'original'|'management'='original'){
 if(!user?.subject)return {error:denied};try{return {data:await db.begin('isolation level repeatable read read only',async tx=>{await authorize(tx,user,'history.read');return page(tx,historicalCriteria(input),null,projection);})};}catch(e){return {error:e instanceof Error&&e.message==='HISTORY_DENIED'?denied:'No se pudo consultar el archivo histórico. Volvé a intentar.'};}
}
/** Same immutable source as list/detail; counts are never added to operational KPIs. */
export async function historicalOverview(db:Db,user:StaffPrincipal):Promise<ReadResult<HistoricalCount[]>>{
 if(!user?.subject)return {error:denied};
 try{return {data:await db.begin('isolation level repeatable read read only',async tx=>{await authorize(tx,user,'history.read');return tx<HistoricalCount[]>`${historicalDocumentsQuery(tx,'management')} select entity,count(*) filter(where scope='principal')::int principal,count(*) filter(where scope='reserva')::int reserve,count(*)::int total,count(distinct id) filter(where historical_completed)::int "completedHistorical",count(distinct id) filter(where course_completed)::int "completedCourses" from visible group by entity order by entity`;})};}
 catch(e){return {error:e instanceof Error&&e.message==='HISTORY_DENIED'?denied:'No se pudo consultar el balance histórico. Volvé a intentar.'};}
}
export async function historicalTrajectory(db:Db,user:StaffPrincipal,volunteerId:string,requestedPage=1){
 if(!user?.subject||typeof volunteerId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(volunteerId))return {error:denied};
 try{return {data:await db.begin('isolation level repeatable read read only',async tx=>{await authorize(tx,user,'history.trajectory');const [person]=await tx`select id from volunteers where id=${volunteerId}`;if(!person)throw Error('HISTORY_DENIED');return page(tx,historicalCriteria({tipo:'inscripciones',pagina:String(requestedPage)}),volunteerId,'management');})};}catch(e){return {error:e instanceof Error&&e.message==='HISTORY_DENIED'?denied:'No se pudo consultar la trayectoria histórica. Volvé a intentar.'};}
}
export async function historicalDocument(db:Db,user:StaffPrincipal,id:string,projection:'original'|'management'='original'):Promise<ReadResult<HistoricalDetail|null>>{
 if(!user?.subject||!historicalId(id))return {error:denied};
 try{return await db.begin('isolation level repeatable read read only',async tx=>{await authorize(tx,user,'history.read');const [row]=await tx<DocumentRow[]>`${historicalDocumentsQuery(tx,projection)} select * from visible where id=${id}`;if(!row)return {data:null};
 const parents=await tx<DocumentRow[]>`${historicalDocumentsQuery(tx,projection)} select distinct d.* from visible d join edges e on e.parent_id=d.id and e.batch_id=d.batch_id where e.child_id=${id} and e.batch_id=${row.batch_id} order by d.entity,d.source_ref`;
 const [children]=await tx<{total:number}[]>`${historicalDocumentsQuery(tx,projection)} select count(*)::int total from visible d where exists(select 1 from edges e where e.child_id=d.id and e.batch_id=d.batch_id and e.parent_id=${id}) or d.associated_outing_id=${id}`;
 const places=await tx<{place_id:string;snapshot:unknown}[]>`select distinct l.place_id,l.snapshot from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference join asvo_history.catalogue_history_runs r on r.id=d.run_id where r.completed and d.record_id=${id} and (d.principal_batch_id=${row.batch_id} or d.reserve_batch_id=${row.batch_id})`;
 const originals=headers[row.entity].filter(key=>!['contacto_correo','contacto_telefono'].includes(key)).map(key=>({key,value:historicalText(row.original_raw,key)||'Sin dato documentado',knowledge:historicalText(row.original_fields&&typeof row.original_fields==='object'?Reflect.get(row.original_fields,key):null,'knowledge')}));
 return {data:{record:item(row),originals,parents:parents.map(item),children:children.total,places:Array.isArray(row.management_places)?row.management_places.flatMap(p=>{const id=historicalText(p,'placeId');return id?[{id,path:historicalSnapshotPath(p)}]:[];}):places.map(p=>({id:p.place_id,path:historicalSnapshotPath(p.snapshot)}))}};
 });}catch(e){return {error:e instanceof Error&&e.message==='HISTORY_DENIED'?denied:'No se pudo consultar el documento histórico. Volvé a intentar.'};}
}

/** Separately displayed; never added to operational occupancy or roster. */
export async function cancelledHistoricalForOuting(db:Db,user:StaffPrincipal,outingId:string):Promise<ReadResult<HistoricalItem[]>>{
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(outingId))return {error:denied};
 try{return {data:await db.begin('isolation level repeatable read read only',async tx=>{await authorize(tx,user,'history.read');const rows=await tx<DocumentRow[]>`${historicalDocumentsQuery(tx,'management')} select * from visible where associated_outing_id=${outingId} order by source_ref,id`;return rows.map(item);})};}catch(e){return {error:e instanceof Error&&e.message==='HISTORY_DENIED'?denied:'No se pudieron consultar las cancelaciones históricas vinculadas.'};}
}
