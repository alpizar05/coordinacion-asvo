import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {allows,type StaffPrincipal} from './authorization';
import {audit,type Transaction} from './registration';
import {placeLock,placeChain} from './place-store';
import {chainVersion,placeFingerprint} from './place-hierarchy';
import {parseMeetingCommand,meetingTransition} from './meeting-validation';
import {MeetingFailure,meetingFail,meetingPrincipal,requireMeeting,meetingRow,meetingPeople,type MeetingDb,type MeetingRow} from './meeting-store';
import type {MeetingCommand,MeetingResult} from './meeting-types';
async function location(tx:Transaction,c:MeetingCommand,before?:MeetingRow){
 if(c.placeId&&before?.placeId===c.placeId&&c.placeVersion===null)return before.placeSnapshot;
 if(!c.placeId)return null;
 const chain=await placeChain(tx,c.placeId);
 if(!chain.length||chain.some(p=>!p.active))throw new MeetingFailure({fieldErrors:{placeId:'Seleccioná un lugar con jerarquía activa.'}});
 if(!c.placeVersion||c.placeVersion!==chainVersion(chain))meetingFail('El lugar o su jerarquía cambiaron. Revisá la selección.');
 return chain.map(p=>({id:p.id,name:p.name}));
}
function safeRecord(record:object){const v:Record<string,unknown>=Object.fromEntries(Object.entries(record));for(const key of ['virtualUrl','objective','agreements']){const raw=v[key];v[key]=typeof raw==='string'&&raw?{present:true,fingerprint:placeFingerprint(raw)}:null;}return v;}
async function execute(db:MeetingDb,user:StaffPrincipal,input:unknown,create:boolean):Promise<MeetingResult>{
 const parsed=parseMeetingCommand(input,create);if(!parsed.data)return {fieldErrors:parsed.fieldErrors};const c=parsed.data;
 try{return await db.begin(async tx=>{
  const principal=await meetingPrincipal(tx,user,true);
  // Same catalogue lock as place mutations, before meeting row locks. No external IO.
  await placeLock(tx,false);
  let previous:MeetingRow|undefined,people:MeetingCommand['participants']=[];
  if(!create){previous=await meetingRow(tx,c.id!,true);requireMeeting(principal,'meetings.update',previous.unit);if(previous.version!==c.expectedVersion)meetingFail('La reunión cambió. Recargá antes de guardar.');people=await meetingPeople(tx,previous.id);}
  requireMeeting(principal,create?'meetings.create':'meetings.update',c.unit);
  if(previous&&c.unit!==previous.unit&&!allows(principal,'meetings.change-unit'))meetingFail('Solo Coordinación general puede cambiar la unidad responsable.');
  if(!(await tx`select name from units where name=${c.unit} for key share`).length)throw new MeetingFailure({fieldErrors:{unit:'Seleccioná una unidad existente.'}});
  const hash=placeFingerprint(c);
  if(create){
   // Serialize one creation intent without taking an outing or global business lock.
   await tx`select pg_advisory_xact_lock(hashtextextended(${principal.subject+':meeting:'+c.creationIntent},0))`;
   const [old]=await tx<{id:string;creation_hash:string;version:string;unit:string}[]>`select id,creation_hash,version::text,unit from meetings where created_by=${principal.subject} and creation_intent=${c.creationIntent!}`;
   if(old){requireMeeting(principal,'meetings.read',old.unit);if(old.creation_hash!==hash)meetingFail('Esta intención ya creó una reunión con otros datos.');return {saved:true,id:old.id,version:old.version,outcome:'replayed'};}
  }
  const snapshot=await location(tx,c,previous);
  const ids=c.participants.map(p=>p.volunteerId);
  const existing=ids.length?await tx<{id:string}[]>`select id from volunteers where id=any(${ids}::uuid[]) order by id for key share`:[];
  if(existing.length!==ids.length)throw new MeetingFailure({fieldErrors:{participants:'Una persona seleccionada ya no está disponible.'}});
  // A newly added person is always pending, even in corrections.
  if(!create&&c.participants.some(p=>!people.some(old=>old.volunteerId===p.volunteerId)&&p.attendance!=='pendiente'))throw new MeetingFailure({fieldErrors:{participants:'Agregá las personas nuevas como pendientes antes de confirmar asistencia.'}});
  if(previous&&people.some(p=>p.attendance!=='pendiente'&&!ids.includes(p.volunteerId)))throw new MeetingFailure({fieldErrors:{participants:'Corregí la evidencia a pendiente antes de retirar una persona.'}});
  const [clock]=await tx<{today:string}[]>`select (clock_timestamp() at time zone 'America/Costa_Rica')::date::text today`;
  const decision=meetingTransition(previous?.status??'programada',c.status,c.date,clock.today,c.reason,ids.length);
  if(decision.error)meetingFail(decision.error);if(decision.fieldErrors)throw new MeetingFailure({fieldErrors:decision.fieldErrors});
  if(!isDeepStrictEqual(people,c.participants))requireMeeting(principal,'meetings.participants',c.unit);
  if(c.participants.some(p=>p.attendance!=='pendiente')||people.some(p=>p.attendance!=='pendiente'))requireMeeting(principal,'meetings.attendance',c.unit);
  if(previous&&previous.status!==c.status)requireMeeting(principal,'meetings.transition',c.unit);
  const after={title:c.title,unit:c.unit,date:c.date,modality:c.modality,status:c.status,placeId:c.placeId,placeSnapshot:snapshot,placeText:c.placeText,virtualUrl:c.virtualUrl,objective:c.objective,agreements:c.agreements,participants:c.participants};
  const before=previous?{...previous,participants:people}:null;
  if(before){const{id:_id,version:_version,...values}=before;if(isDeepStrictEqual(values,after))return {saved:true,id:previous!.id,version:previous!.version,outcome:'unchanged'};}
  const row=create?(await tx<{id:string;version:string}[]>`insert into meetings(title,unit,meeting_date,modality,status,place_id,place_snapshot,place_text,virtual_url,objective,agreements,created_by,updated_by,creation_intent,creation_hash)values(${c.title},${c.unit},${c.date},${c.modality},${c.status},${c.placeId},${snapshot?tx.json(snapshot):null},${c.placeText},${c.virtualUrl},${c.objective},${c.agreements},${principal.subject},${principal.subject},${c.creationIntent!},${hash}) returning id,version::text`)[0]:(await tx<{id:string;version:string}[]>`update meetings set title=${c.title},unit=${c.unit},meeting_date=${c.date},modality=${c.modality},status=${c.status},place_id=${c.placeId},place_snapshot=${snapshot?tx.json(snapshot):null},place_text=${c.placeText},virtual_url=${c.virtualUrl},objective=${c.objective},agreements=${c.agreements},version=version+1,updated_at=clock_timestamp(),updated_by=${principal.subject} where id=${previous!.id} returning id,version::text`)[0];
  for(const p of people.filter(p=>!ids.includes(p.volunteerId)))await tx`delete from meeting_participants where meeting_id=${row.id} and volunteer_id=${p.volunteerId}`;
  for(const p of c.participants){if(people.some(old=>isDeepStrictEqual(old,p)))continue;await tx`insert into meeting_participants(meeting_id,volunteer_id,attendance,recorded_by)values(${row.id},${p.volunteerId},${p.attendance},${principal.subject}) on conflict(meeting_id,volunteer_id)do update set attendance=excluded.attendance,recorded_by=excluded.recorded_by,recorded_at=clock_timestamp()`;}
  const attendanceChanged=people.some(p=>c.participants.some(next=>next.volunteerId===p.volunteerId&&next.attendance!==p.attendance));
  const operation=create?'created':previous?.status!==c.status?(c.status==='cancelada'?'cancelled':'realized'):attendanceChanged?'attendance':!isDeepStrictEqual(people,c.participants)?'participants':previous?.status==='programada'?'updated':'corrected';
  // Minimal audit retains evidence, not agreements or private meeting URLs.
  const changes={before:before?safeRecord(before):null,after:safeRecord(after)};
  await tx`insert into meeting_changes(meeting_id,actor,operation,before_version,after_version,reason,changes)values(${row.id},${principal.subject},${operation},${previous?.version??null},${row.version},${c.reason||null},${tx.json(changes)})`;
  await audit(tx,principal.subject,create?'Creó reunión':'Actualizó reunión',row.id,c.reason||undefined);
  return {saved:true,id:row.id,version:row.version,outcome:create?'created':'updated'};
 });}catch(error){return error instanceof MeetingFailure?error.feedback:{error:'No se pudo confirmar el guardado de la reunión. Conservá los datos y revisá el resultado antes de reintentar.'};}
}
export const createMeeting=(db:MeetingDb,user:StaffPrincipal,input:unknown)=>execute(db,user,input,true);
export const updateMeeting=(db:MeetingDb,user:StaffPrincipal,input:unknown)=>execute(db,user,input,false);
