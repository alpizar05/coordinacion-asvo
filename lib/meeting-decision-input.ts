import type {FieldErrors} from './form-result';
import type {MeetingDecision,MeetingDecisionSnapshot,MeetingParticipant} from './meeting-types';
export function isMeetingDecision(value:unknown):value is MeetingDecision{return value==='attendance'||value==='realize'||value==='cancel';}
export function meetingAttendanceCounts(meeting:Pick<MeetingDecisionSnapshot,'status'|'participants'>){const present=meeting.participants.filter(p=>p.attendance==='presente').length,absent=meeting.participants.filter(p=>p.attendance==='ausente').length,pending=meeting.participants.filter(p=>p.attendance==='pendiente').length;return {present,absent,pending,eligible:meeting.status==='realizada'?present:0};}
type Parsed={data:{expectedVersion:string;reason:string;participants:MeetingParticipant[]};error?:never;fieldErrors?:never}|{data?:never;error?:string;fieldErrors?:FieldErrors};
/** Version binds the reviewed roster/impact; it is rechecked under the mutation lock. */
export function meetingDecisionInput(form:FormData,operation:MeetingDecision,meeting:MeetingDecisionSnapshot):Parsed{
 if(!(form instanceof FormData)||!isMeetingDecision(operation))return {error:'La operación de reunión no es válida.'};
 const errors:FieldErrors={};let general='';
 const scalar=(name:string)=>{const all=form.getAll(name);return all.length===1&&typeof all[0]==='string'?all[0]:null;};
 const expectedVersion=scalar('expectedVersion');if(!expectedVersion||expectedVersion!==meeting.version)return {error:'La reunión o su asistencia cambió. Recargá y revisá nuevamente antes de guardar.'};
 const reason=form.getAll('reason').length?scalar('reason'):'';if(reason===null||reason.length>1000)errors.reason='Indicá un motivo válido de hasta 1000 caracteres.';
 if((operation==='cancel'||meeting.status!=='programada')&&!reason?.trim())errors.reason='Indicá el motivo de la corrección o cancelación.';
 const keys=new Set(['expectedVersion','reason',...(operation==='attendance'?meeting.participants.map(p=>'attendance.'+p.volunteerId):['confirm'])]);
 for(const key of form.keys())if(!keys.has(key))general='La solicitud contiene datos o participantes que no corresponden a esta operación. Revisá la reunión.';
 const participants:MeetingParticipant[]=[];
 if(operation==='attendance')for(const p of meeting.participants){const value=scalar('attendance.'+p.volunteerId);if(value!=='pendiente'&&value!=='presente'&&value!=='ausente')errors['attendance.'+p.volunteerId]='Seleccioná pendiente, presente o ausente.';else participants.push({volunteerId:p.volunteerId,attendance:value});}
 else if(scalar('confirm')!=='yes')errors.confirm='Revisá el alcance y confirmá la operación.';
 if(Object.keys(errors).length||general)return {fieldErrors:errors,error:general||undefined};
 return {data:{expectedVersion,reason:reason?.trim()||'',participants:operation==='attendance'?participants:meeting.participants.map(({volunteerId,attendance})=>({volunteerId,attendance}))}};
}
