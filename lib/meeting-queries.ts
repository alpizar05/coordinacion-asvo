import 'server-only';
import {allows,staffScope,type StaffPrincipal} from './authorization';
import {meetingUuid,meetingDate} from './meeting-validation';
import {MeetingFailure,meetingFail,meetingPrincipal,requireMeeting,meetingRow,meetingPeople,type MeetingDb,type MeetingRow} from './meeting-store';
import type {Transaction} from './registration';
import type {MeetingQuery,MeetingParticipant} from './meeting-types';
async function read<T>(db:MeetingDb,user:StaffPrincipal,work:(tx:Transaction,principal:NonNullable<StaffPrincipal>)=>Promise<T>):Promise<MeetingQuery<T>>{
 try{return {data:await db.begin('read only',async tx=>work(tx,await meetingPrincipal(tx,user)))};}catch(error){return {error:error instanceof MeetingFailure?error.feedback.error||'Revisá los criterios de consulta.':'No se pudieron consultar las reuniones.'};}
}
export function getMeeting(db:MeetingDb,user:StaffPrincipal,id:string):Promise<MeetingQuery<MeetingRow&{participants:MeetingParticipant[]}>>{
 return read(db,user,async(tx,p)=>{if(!meetingUuid(id))meetingFail('La reunión no está disponible.');const row=await meetingRow(tx,id);requireMeeting(p,'meetings.read',row.unit);return {...row,participants:await meetingPeople(tx,id)};});
}
export function listMeetings(db:MeetingDb,user:StaffPrincipal,input:unknown={}):Promise<MeetingQuery<{items:Pick<MeetingRow,'id'|'title'|'unit'|'date'|'status'|'modality'|'placeSnapshot'|'placeText'>[];total:number;page:number;pageSize:25}>>{
 return read(db,user,async(tx,p)=>{
  if(!allows(p,'operations.read'))meetingFail('No tenés permiso para consultar reuniones.');
  if(!input||typeof input!=='object'||Array.isArray(input))meetingFail('Revisá los filtros.');
  const criteria:Record<string,unknown>=Object.fromEntries(Object.entries(input));
  if(Object.keys(criteria).some(k=>!['query','unit','from','until','status','page'].includes(k)))meetingFail('Revisá los filtros.');
  const{query='',unit='',from='',until='',status='',page=1}=criteria;
  if(typeof query!=='string'||query.length>240||typeof unit!=='string'||unit.length>200||typeof from!=='string'||typeof until!=='string'||from!==''&&!meetingDate(from)||until!==''&&!meetingDate(until)||from!==''&&until!==''&&until<from||typeof status!=='string'||!['','programada','realizada','cancelada'].includes(status)||typeof page!=='number'||!Number.isSafeInteger(page)||page<1||page>100000)meetingFail('Revisá los filtros y el rango de fechas.');
  if(unit)requireMeeting(p,'meetings.read',unit);
  const scope=staffScope(p),where=tx`(${scope.general} or unit=any(${scope.units}::text[])) and (${unit}='' or unit=${unit}) and strpos(lower(title),lower(${query}))>0 and (${status}='' or status=${status}) and (${from||null}::date is null or meeting_date>=${from||null}::date) and (${until||null}::date is null or meeting_date<=${until||null}::date)`;
  const [count]=await tx<{total:number}[]>`select count(*)::int total from meetings where ${where}`;const validPage=Math.min(page,Math.max(1,Math.ceil(count.total/25)));
  const items=await tx<Pick<MeetingRow,'id'|'title'|'unit'|'date'|'status'|'modality'|'placeSnapshot'|'placeText'>[]>`select id,title,unit,meeting_date::text date,status,modality,place_snapshot as "placeSnapshot",place_text as "placeText" from meetings where ${where} order by meeting_date desc,id limit 25 offset ${(validPage-1)*25}`;
  return {items,total:count.total,page:validPage,pageSize:25};
 });
}
export function findMeetingVolunteers(db:MeetingDb,user:StaffPrincipal,context:{kind:'create';unit:string}|{kind:'meeting';id:string},query:string,page=1):Promise<MeetingQuery<{id:string;name:string}[]>>{
 return read(db,user,async(tx,p)=>{
  if(!context||typeof context!=='object')meetingFail('Falta contexto de reunión.');
  let unit:string;
  if(context.kind==='create'){if(Object.keys(context).some(k=>!['kind','unit'].includes(k))||typeof context.unit!=='string')meetingFail('El contexto no es válido.');unit=context.unit;if(!(await tx`select 1 from units where name=${unit}`).length)meetingFail('La unidad no está disponible.');requireMeeting(p,'meetings.create',unit);}
  else if(context.kind==='meeting'){if(Object.keys(context).some(k=>!['kind','id'].includes(k))||!meetingUuid(context.id))meetingFail('La reunión no está disponible.');unit=(await meetingRow(tx,context.id)).unit;}
  else meetingFail('El contexto no es válido.');
  requireMeeting(p,'meetings.select-volunteers',unit);
  if(typeof query!=='string'||query.trim().length<2||query.length>240||!Number.isSafeInteger(page)||page<1||page>100000)meetingFail('Usá al menos dos caracteres y una página válida.');
  return tx<{id:string;name:string}[]>`select id,concat_ws(' ',name,surname,second_surname) name from volunteers where strpos(lower(concat_ws(' ',name,surname,second_surname)),lower(${query.trim()}))>0 order by name,surname,second_surname,id limit 25 offset ${(page-1)*25}`;
 });
}
export function meetingHistory(db:MeetingDb,user:StaffPrincipal,id:string):Promise<MeetingQuery<{operation:string;beforeVersion:string|null;afterVersion:string;actor:string;reason:string|null;changes:unknown;happenedAt:Date}[]>>{
 return read(db,user,async(tx,p)=>{if(!meetingUuid(id))meetingFail('La reunión no está disponible.');const row=await meetingRow(tx,id);requireMeeting(p,'meetings.read',row.unit);return tx`select operation,before_version::text as "beforeVersion",after_version::text as "afterVersion",actor,reason,changes,happened_at as "happenedAt" from meeting_changes where meeting_id=${id} order by id desc limit 100`;});
}
export function meetingUnits(db:MeetingDb,user:StaffPrincipal):Promise<MeetingQuery<string[]>>{
 return read(db,user,async(tx,p)=>{if(!allows(p,'operations.read'))meetingFail('No tenés permiso para gestionar reuniones.');const scope=staffScope(p);const rows=await tx<{name:string}[]>`select name from units where ${scope.general} or name=any(${scope.units}::text[]) order by name`;return rows.map(r=>r.name);});
}
export function meetingDetail(db:MeetingDb,user:StaffPrincipal,id:string):Promise<MeetingQuery<MeetingRow&{participants:(MeetingParticipant&{name:string})[]}>>{
 return read(db,user,async(tx,p)=>{if(!meetingUuid(id))meetingFail('La reunión no está disponible.');const row=await meetingRow(tx,id);requireMeeting(p,'meetings.read',row.unit);const participants=await tx<(MeetingParticipant&{name:string})[]>`select m.volunteer_id as "volunteerId",m.attendance,concat_ws(' ',v.name,v.surname,v.second_surname) name from meeting_participants m join volunteers v on v.id=m.volunteer_id where m.meeting_id=${id} order by v.name,v.surname,v.id`;return {...row,participants:Array.from(participants,p=>({...p}))};});
}
