import 'server-only';
import type {StaffPrincipal} from './authorization';
import {meetingDecisionInput,isMeetingDecision} from './meeting-decision-input';
import {getMeeting} from './meeting-queries';
import {updateMeeting} from './meeting-management';
import {meetingUuid} from './meeting-validation';
import type {MeetingDb} from './meeting-store';
import type {MeetingResult} from './meeting-types';
/** Adapt only the requested operation; all concurrency and writes remain in updateMeeting's transaction. */
export async function manageMeeting(db:MeetingDb,user:StaffPrincipal,id:string,operation:unknown,form:FormData):Promise<MeetingResult>{
 if(!meetingUuid(id)||!isMeetingDecision(operation))return {error:'La operación de reunión no está disponible.'};
 const result=await getMeeting(db,user,id);if(!result.data)return {error:result.error};const row=result.data;
 if(operation==='realize'&&row.status!=='programada')return {error:'Solo una reunión programada puede marcarse como realizada. No se permite reabrir reuniones.'};
 if(operation==='cancel'&&row.status==='cancelada')return {error:'La reunión ya está cancelada. Revisá su historial; no es necesario repetir la operación.'};
 const input=meetingDecisionInput(form,operation,row);if(!input.data)return {error:input.error,fieldErrors:input.fieldErrors};
 if(operation==='attendance'&&!row.participants.length)return {error:'Agregá participantes desde la edición de la reunión antes de registrar asistencia.'};
 const {placeSnapshot:_snapshot,version:_version,...values}=row;
 const saved=await updateMeeting(db,user,{...values,expectedVersion:input.data.expectedVersion,placeVersion:null,status:operation==='realize'?'realizada':operation==='cancel'?'cancelada':row.status,participants:input.data.participants,reason:input.data.reason});
 // Preconditions without editable controls in these forms are general business errors.
 if(saved.saved!==true&&(saved.fieldErrors?.date||saved.fieldErrors?.participants))return {error:saved.fieldErrors.date?'La fecha de la reunión es futura. Revisá y corregí la fecha antes de marcarla como realizada.':'La reunión requiere al menos una persona prevista. Revisá los participantes antes de continuar.'};
 return saved;
}
