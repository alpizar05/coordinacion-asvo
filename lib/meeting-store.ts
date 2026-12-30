import 'server-only';
import type postgres from 'postgres';
import type {Transaction} from './registration';
import type {StaffPrincipal,StaffOperation} from './authorization';
import {allows} from './authorization';
import type {FieldErrors} from './form-result';
import type {MeetingStatus,MeetingModality,MeetingParticipant} from './meeting-types';
export type MeetingDb=postgres.Sql;
export type MeetingRow={id:string;title:string;unit:string;date:string;modality:MeetingModality;status:MeetingStatus;placeId:string|null;placeSnapshot:{id:string;name:string}[]|null;placeText:string|null;virtualUrl:string|null;objective:string;agreements:string;version:string};
export class MeetingFailure extends Error{readonly feedback:{error?:string;fieldErrors?:FieldErrors};constructor(feedback:{error?:string;fieldErrors?:FieldErrors}){super('Meeting operation rejected');this.feedback=feedback;}}
export function meetingFail(error:string):never{throw new MeetingFailure({error});}
export async function meetingPrincipal(tx:Transaction,user:StaffPrincipal,write=false){
 if(!user?.subject)meetingFail('No tenés permiso para esta reunión.');
 const subject=user.subject;
 const grants=write?await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${subject} order by role,unit for share`:await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${subject} order by role,unit`;
 return {subject,grants};
}
export function requireMeeting(user:StaffPrincipal,operation:StaffOperation,unit:string){if(!allows(user,operation,{unit}))meetingFail('No tenés permiso para esta reunión.');}
export async function meetingRow(tx:Transaction,id:string,lock=false):Promise<MeetingRow>{
 const rows=await tx<MeetingRow[]>`select id,title,unit,meeting_date::text date,modality,status,place_id as "placeId",place_snapshot as "placeSnapshot",place_text as "placeText",virtual_url as "virtualUrl",objective,agreements,version::text from meetings where id=${id} ${lock?tx`for update`:tx``}`;
 if(!rows.length)meetingFail('La reunión no está disponible.');return rows[0];
}
export async function meetingPeople(tx:Transaction,id:string):Promise<MeetingParticipant[]>{const rows=await tx<MeetingParticipant[]>`select volunteer_id as "volunteerId",attendance from meeting_participants where meeting_id=${id} order by volunteer_id`;return Array.from(rows,({volunteerId,attendance})=>({volunteerId,attendance}));}
