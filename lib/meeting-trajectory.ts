import 'server-only';
import {allows,type StaffPrincipal} from './authorization';
import {meetingUuid} from './meeting-validation';
import {meetingPrincipal,meetingFail,MeetingFailure,type MeetingDb} from './meeting-store';
import type {MeetingQuery} from './meeting-types';
export type MeetingParticipation={id:string;title:string;date:string;unit:string;place:string;canReadDetail:boolean};
/** Live, minimal projection. Never materialize attendance into outing registrations or sum audit rows. */
export async function meetingTrajectory(db:MeetingDb,user:StaffPrincipal,volunteerId:string):Promise<MeetingQuery<MeetingParticipation[]>>{
 try{return {data:await db.begin('isolation level repeatable read read only',async tx=>{
  const principal=await meetingPrincipal(tx,user);
  if(!allows(principal,'meetings.trajectory')||!allows(principal,'volunteers.read'))meetingFail('No tenés permiso para consultar la trayectoria de reuniones.');
  if(!meetingUuid(volunteerId)||!(await tx`select id from volunteers where id=${volunteerId}`).length)meetingFail('La persona voluntaria no está disponible.');
  // The (meeting_id, volunteer_id) primary key makes each attended meeting unique.
  const rows=await tx<Omit<MeetingParticipation,'canReadDetail'>[]>`select m.id,m.title,m.meeting_date::text date,m.unit,
   coalesce(nullif((select string_agg(part->>'name',' — ' order by position) from jsonb_array_elements(m.place_snapshot) with ordinality chain(part,position)),''),nullif(m.place_text,''),case when m.modality='virtual' then 'Virtual' else 'Lugar no indicado' end) place
   from meeting_participants p join meetings m on m.id=p.meeting_id
   where p.volunteer_id=${volunteerId} and p.attendance='presente' and m.status='realizada'
   order by m.meeting_date desc,m.id`;
  return Array.from(rows,row=>({id:row.id,title:row.title,date:row.date,unit:row.unit,place:row.place,canReadDetail:allows(principal,'meetings.read',{unit:row.unit})}));
 })};}catch(error){return {error:error instanceof MeetingFailure?error.feedback.error||'No se pudo consultar la trayectoria de reuniones.':'No se pudo consultar la trayectoria de reuniones. Volvé a intentar.'};}
}
