import 'server-only';
import type {StaffPrincipal} from './authorization';
import {meetingEditorInput} from './meeting-presentation';
import {createMeeting,updateMeeting} from './meeting-management';
import {getMeeting} from './meeting-queries';
import {meetingUuid} from './meeting-validation';
import type {MeetingDb} from './meeting-store';
import type {MeetingResult} from './meeting-types';
/** Data corrections preserve the stored state and attendance; closed states require a reason. */
export async function saveMeetingEditor(db:MeetingDb,user:StaffPrincipal,id:string|null,form:FormData):Promise<MeetingResult>{
 if(!user?.subject)return {error:'No tenés permiso para guardar reuniones.'};
 if(id!==null&&!meetingUuid(id))return {error:'La reunión no es válida.'};
 const current=id===null?undefined:await getMeeting(db,user,id);
 if(current&&!current.data)return {error:current.error};
 const parsed=meetingEditorInput(form,current?.data);if(!parsed.data)return {fieldErrors:parsed.fieldErrors};
 return id===null?createMeeting(db,user,parsed.data):updateMeeting(db,user,parsed.data);
}
