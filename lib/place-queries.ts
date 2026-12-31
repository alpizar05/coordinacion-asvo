import 'server-only';
import {allows,type StaffPrincipal} from './authorization';
import {uuid,outingIsEditable,type Transaction} from './registration';
import {historicalId} from './historical-reading';
import {isPlaceKind,inputObject} from './place-validation';
import type {PlaceNode,PlaceDetail,PlaceImpact,PlaceQueryResult,PlaceSelectionContext,PlaceSelectionItem,MeetingPlaceSelectionContext} from './place-types';
import {PlaceFailure,placeFail,placePrincipal,placeLock,requirePlaceOperation,placeChain,requirePlaceDetail,placeImpact,type PlaceDb} from './place-store';
import {selectionItem} from './place-hierarchy';
async function read<T>(db:PlaceDb,user:StaffPrincipal,callback:(tx:Transaction)=>Promise<T>):Promise<PlaceQueryResult<T>>{
 if(!user?.subject)return {error:'No tenés permiso para consultar Lugares.'};
 try{return {data:await db.begin('read only',async tx=>{await placeLock(tx,false);return callback(tx);})};}
 catch(error){return {error:error instanceof PlaceFailure?error.feedback.error||'Revisá los criterios de consulta.':'No se pudo consultar Lugares.'};}
}
export function getPlace(db:PlaceDb,user:StaffPrincipal,id:string):Promise<PlaceQueryResult<PlaceDetail>>{
 return read(db,user,async tx=>{await requirePlaceOperation(tx,user,'places.read');if(!uuid(id))placeFail('El lugar no es válido.');return requirePlaceDetail(tx,id);});
}
export function previewPlaceStructure(db:PlaceDb,user:StaffPrincipal,id:string,parentId?:string|null):Promise<PlaceQueryResult<PlaceImpact>>{
 return read(db,user,async tx=>{
  await requirePlaceOperation(tx,user,'places.read');if(!uuid(id)||(parentId!==undefined&&parentId!==null&&!uuid(parentId)))placeFail('Revisá el lugar y su superior.');
  const p=await requirePlaceDetail(tx,id);return placeImpact(tx,id,parentId===undefined?p.parentId:parentId);
 });
}
export function placeHistory(db:PlaceDb,user:StaffPrincipal,id:string):Promise<PlaceQueryResult<{operation:string;beforeVersion:string|null;afterVersion:string;actor:string;changes:unknown;happenedAt:Date}[]>>{
 return read(db,user,async tx=>{
  await requirePlaceOperation(tx,user,'places.read');if(!uuid(id))placeFail('El lugar no es válido.');await requirePlaceDetail(tx,id);
  return tx`select operation,before_version::text as "beforeVersion",after_version::text as "afterVersion",actor,changes,happened_at as "happenedAt" from place_changes where place_id=${id} order by id desc limit 100`;
 });
}
export function listPlaces(db:PlaceDb,user:StaffPrincipal,input:unknown={}):Promise<PlaceQueryResult<{items:(PlaceNode&{path:PlaceNode[];eligible:boolean})[];total:number;page:number;pageSize:25}>>{
 return read(db,user,async tx=>{
  await requirePlaceOperation(tx,user,'places.read');
  if(!inputObject(input)||Object.keys(input).some(k=>!['query','kind','active','parentId','page'].includes(k)))placeFail('Revisá los filtros de Lugares.');
  const {query='',kind=null,active=null,parentId,page=1}=input;
  if(typeof query!=='string'||query.length>240||(kind!==null&&!isPlaceKind(kind))||(active!==null&&typeof active!=='boolean')||(parentId!==undefined&&parentId!==null&&(typeof parentId!=='string'||!uuid(parentId)))||typeof page!=='number'||!Number.isSafeInteger(page)||page<1||page>100000)placeFail('Revisá los filtros de Lugares.');
  const parentFilter=parentId===undefined?tx``:tx`and parent_id is not distinct from ${parentId}::uuid`;
  const match=tx`strpos(lower(translate((with recursive ancestors as(select p0.id,p0.parent_id,p0.name,array[p0.id] visited from places p0 where p0.id=places.id union all select p1.id,p1.parent_id,p1.name,a.visited||p1.id from places p1 join ancestors a on p1.id=a.parent_id where not p1.id=any(a.visited))select string_agg(name,' › ') from ancestors),'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')),lower(translate(${query},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')))>0`;
  const [count]=await tx<{total:number}[]>`select count(*)::int total from places where ${match} and (${kind}::text is null or kind=${kind}) and (${active}::boolean is null or active=${active}) ${parentFilter}`;
  const validPage=Math.min(page,Math.max(1,Math.ceil(count.total/25)));
  const rows=await tx<{id:string}[]>`select id from places where ${match} and (${kind}::text is null or kind=${kind}) and (${active}::boolean is null or active=${active}) ${parentFilter} order by case when lower(translate(name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun'))=lower(translate(${query},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')) then 0 when starts_with(lower(translate(name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')),lower(translate(${query},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun'))) then 1 else 2 end,lower(name),id limit 25 offset ${(validPage-1)*25}`;
  const items=[];for(const row of rows){const path=await placeChain(tx,row.id);if(path.length)items.push({...path[path.length-1],path,eligible:path.every(n=>n.active)});}
  return {items,total:count.total,page:validPage,pageSize:25};
 });
}
export async function authorizePlaceSelection(tx:Transaction,user:StaffPrincipal,context:PlaceSelectionContext){
 const p=await placePrincipal(tx,user);
 if(!inputObject(context))placeFail('Falta un contexto autorizado de convocatoria.');
 if(context.kind==='historical'){
  if(Object.keys(context).some(k=>!['kind','id'].includes(k))||!historicalId(context.id)||!allows(p,'history.manage')||!(await tx`select 1 from asvo_history.records where id=${context.id} and (entity in('convocatorias','salidas') or (entity='inscripciones' and exists(select 1 from asvo_history.reserve_members m where m.record_id=${context.id})))`).length)placeFail('No tenés permiso para seleccionar lugares de ese registro histórico.');
 }else if(context.kind==='create'){
  if(Object.keys(context).some(k=>!['kind','unit'].includes(k))||typeof context.unit!=='string'||!context.unit||!allows(p,'places.select',{unit:context.unit})||!allows(p,'outings.create',{unit:context.unit})||!(await tx`select 1 from units where name=${context.unit}`).length)placeFail('No tenés permiso para seleccionar un lugar en esa unidad.');
 }else if(context.kind==='outing'){
  if(Object.keys(context).some(k=>!['kind','id'].includes(k))||!uuid(context.id))placeFail('La salida no es válida.');
  const [o]=await tx<{unit:string;status:string}[]>`select unit,status from outings where id=${context.id}`;
  if(!o||!outingIsEditable(o.status)||!allows(p,'outings.manage',{unit:o.unit})||!allows(p,'places.select',{unit:o.unit}))placeFail('No tenés permiso para seleccionar el lugar de esa salida.');
 }else if(context.kind==='request'){
  if(Object.keys(context).some(k=>!['kind','id'].includes(k))||!uuid(context.id))placeFail('La convocatoria no es válida.');
  const rows=await tx<{unit:string;status:string}[]>`select unit,status from outings where request_id=${context.id}`;
  if(!rows.length||!rows.some(r=>outingIsEditable(r.status))||!allows(p,'series.common-edit',{units:rows.map(r=>r.unit)})||!rows.every(r=>allows(p,'places.select',{unit:r.unit})))placeFail('No tenés permiso para seleccionar datos comunes de esa convocatoria.');
 }else placeFail('El contexto de selección no es válido.');
}
export async function authorizeMeetingPlaceSelection(tx:Transaction,user:StaffPrincipal,context:MeetingPlaceSelectionContext){
 const p=await placePrincipal(tx,user);
 if(context.kind==='meeting-create'){
  if(Object.keys(context).some(k=>!['kind','unit'].includes(k))||typeof context.unit!=='string'||!allows(p,'meetings.create',{unit:context.unit})||!(await tx`select 1 from units where name=${context.unit}`).length)placeFail('No tenés permiso para seleccionar lugares de esa reunión.');
 }else if(context.kind==='meeting'){
  if(Object.keys(context).some(k=>!['kind','id'].includes(k))||!uuid(context.id))placeFail('La reunión no es válida.');
  const [meeting]=await tx<{unit:string}[]>`select unit from meetings where id=${context.id}`;
  if(!meeting||!allows(p,'meetings.update',{unit:meeting.unit}))placeFail('No tenés permiso para seleccionar lugares de esa reunión.');
 }
}
export function selectPlaces(db:PlaceDb,user:StaffPrincipal,context:PlaceSelectionContext|MeetingPlaceSelectionContext,query='',page=1):Promise<PlaceQueryResult<PlaceSelectionItem[]>>{
 return read(db,user,async tx=>{
  if(context.kind==='meeting-create'||context.kind==='meeting')await authorizeMeetingPlaceSelection(tx,user,context);else await authorizePlaceSelection(tx,user,context);if(!Number.isSafeInteger(page)||page<1||page>100000)placeFail('Página inválida.');if(typeof query!=='string'||query.length>240)placeFail('Usá hasta 240 caracteres para buscar.');
  const rows=await tx<{id:string}[]>`with recursive eligible as (
   select id,array[id] visited,name::text route from places where parent_id is null and active
   union all select p.id,e.visited||p.id,e.route||' › '||p.name from places p join eligible e on p.parent_id=e.id where p.active and not p.id=any(e.visited)
  )select p.id from places p join eligible e on e.id=p.id where strpos(lower(translate(e.route,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')),lower(translate(${query},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')))>0 order by case when lower(translate(p.name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun'))=lower(translate(${query},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')) then 0 when starts_with(lower(translate(p.name,'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun')),lower(translate(${query},'ÁÉÍÓÚÜÑáéíóúüñ','AEIOUUNaeiouun'))) then 1 else 2 end,lower(p.name),p.id limit 25 offset ${(page-1)*25}`;
  const items:PlaceSelectionItem[]=[];for(const row of rows){const item=selectionItem(await placeChain(tx,row.id));if(item)items.push(item);}return items;
 });
}
