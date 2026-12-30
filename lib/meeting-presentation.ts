import {checkedFormResult,type FieldErrors} from './form-result';
import {meetingUuid,parseMeetingCommand} from './meeting-validation';
import type {MeetingCommand,MeetingParticipant,MeetingResult,MeetingStatus} from './meeting-types';
export const meetingStatusLabels={programada:'Programada',realizada:'Realizada',cancelada:'Cancelada'};
export const meetingModalityLabels={presencial:'Presencial',virtual:'Virtual',hibrida:'Híbrida'};
export const meetingFieldLabels={title:'Título',unit:'Unidad responsable',date:'Fecha',modality:'Modalidad',placeId:'Lugar del catálogo',placeText:'Lugar en texto',virtualUrl:'Enlace de la reunión',objective:'Objetivo',agreements:'Acuerdos',participants:'Participantes previstos',reason:'Motivo'};
export type MeetingEditorContext={id:string;status:MeetingStatus;participants:MeetingParticipant[]};
/** Only the editor fields; status and attendance never come from this FormData. */
export function meetingEditorInput(form:FormData,existing?:MeetingEditorContext){
 const errors:FieldErrors={};if(!(form instanceof FormData))return {fieldErrors:{values:'El formulario no es válido.'}};
 const scalar=['title','unit','date','modality','placeText','virtualUrl','objective','agreements','reason','creationIntent','expectedVersion','locationMode','placeSelection','placeId','participants'];
 for(const key of form.keys())if(!scalar.includes(key)&&key!=='participantIds')errors.values='El formulario contiene campos no admitidos.';
 const text=(key:string)=>{const values=form.getAll(key);if(values.length>1||values.some(v=>typeof v!=='string')){errors[key]='Revisá este campo.';return '';}return typeof values[0]==='string'?values[0]:'';};
 const fields=Object.fromEntries(scalar.map(k=>[k,text(k)])),physical=fields.modality!=='virtual';let placeId:unknown=null,placeVersion:unknown=null;
 if(physical&&fields.locationMode==='catalogue'&&fields.placeSelection){try{const selected:unknown=JSON.parse(fields.placeSelection);if(!selected||typeof selected!=='object'||Array.isArray(selected)||Object.keys(selected).some(k=>!['id','version'].includes(k))||!('id'in selected)||!('version'in selected))throw Error();placeId=selected.id;placeVersion=selected.version;}catch{errors.placeId='Volvé a seleccionar el lugar.';}}
 if(physical&&!['catalogue','free'].includes(fields.locationMode))errors.placeId='Elegí cómo indicar el lugar.';
 const participants=form.getAll('participantIds').map(raw=>{const volunteerId=typeof raw==='string'?raw.toLowerCase():raw;return {volunteerId,attendance:existing?.participants.find(p=>p.volunteerId===volunteerId)?.attendance??'pendiente'};});
 const input={title:fields.title,unit:fields.unit,date:fields.date,modality:fields.modality,placeId,placeVersion,placeText:physical&&fields.locationMode==='free'?fields.placeText||null:null,virtualUrl:fields.modality==='presencial'?null:fields.virtualUrl||null,objective:fields.objective,agreements:fields.agreements,reason:fields.reason,status:existing?.status??'programada',participants,...(existing?{id:existing.id,expectedVersion:fields.expectedVersion}:{creationIntent:fields.creationIntent})};
 if(existing&&existing.status!=='programada'&&!fields.reason.trim())errors.reason='Indicá el motivo de la corrección.';
 const parsed=parseMeetingCommand(input,!existing);const fieldErrors={...parsed.fieldErrors,...errors};return Object.keys(fieldErrors).length?{fieldErrors}:{data:parsed.data};
}
/** Keep required meeting payload without assuming checkedFormResult preserves it. */
export function checkedMeetingResult(value:unknown):MeetingResult{
 const checked=checkedFormResult(value);if(checked.saved!==true)return checked;
 if(!value||typeof value!=='object'||!('id'in value)||!meetingUuid(value.id)||!('version'in value)||typeof value.version!=='string'||!(/^[1-9]\d{0,17}$/).test(value.version)||!('outcome'in value))return {error:'No se pudo confirmar la reunión guardada. Conservá los datos y revisá antes de reintentar.'};
 const outcome=value.outcome;if(outcome!=='created'&&outcome!=='updated'&&outcome!=='unchanged'&&outcome!=='replayed')return {error:'No se pudo confirmar el resultado de la reunión.'};
 return {saved:true,id:value.id,version:value.version,outcome};
}
export function meetingsUrl(values:{buscar?:string;unidad?:string;desde?:string;hasta?:string;estado?:string;pagina?:number}={}){const q=new URLSearchParams();for(const key of ['buscar','unidad','desde','hasta','estado'] as const)if(values[key])q.set(key,values[key]);if(values.pagina&&values.pagina>1)q.set('pagina',String(values.pagina));return '/coordinacion/reuniones'+(q.size?'?'+q:'');}
