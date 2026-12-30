import type {FieldErrors} from './form-result';
import type {MeetingCommand,MeetingStatus} from './meeting-types';
export const meetingUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function meetingDate(v:unknown):v is string {
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'0001-01-01')return false;
 const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===v;
}
export function parseMeetingCommand(input:unknown,create:boolean):{data:MeetingCommand;fieldErrors?:never}|{data?:never;fieldErrors:FieldErrors}{
 const errors:FieldErrors={};if(!input||typeof input!=='object'||Array.isArray(input))return {fieldErrors:{values:'Revisá los datos de la reunión.'}};
 const v:Record<string,unknown>=Object.fromEntries(Object.entries(input));
 const allowed=['title','unit','date','modality','placeId','placeVersion','placeText','virtualUrl','objective','agreements','participants','status','reason',...(create?['creationIntent']:['id','expectedVersion'])];
 if(Object.keys(v).some(k=>!allowed.includes(k)))errors.values='La solicitud contiene campos no admitidos.';
 const labels:Record<string,string>={title:'el título',unit:'la unidad responsable',objective:'el objetivo',agreements:'los acuerdos',reason:'el motivo',placeText:'el lugar',virtualUrl:'el enlace virtual'};
 const text=(key:string,max:number,required=false)=>{const raw=v[key];if(typeof raw!=='string'||raw.length>max||(required&&!raw.trim())){errors[key]=`Revisá ${labels[key]||'el campo'}; máximo ${max} caracteres.`;return '';}return raw.trim();};
 const title=text('title',200,true),unit=text('unit',200,true),objective=text('objective',10000),agreements=text('agreements',10000),reason=text('reason',1000);
 const nullable=(key:string,max:number)=>{if(v[key]===null)return null;const value=text(key,max,true);return value||null;};
 const placeText=nullable('placeText',500);let virtualUrl=nullable('virtualUrl',2000);
 const placeId=v.placeId===null?null:meetingUuid(v.placeId)?v.placeId.toLowerCase():null;
 if(v.placeId!==null&&!meetingUuid(v.placeId))errors.placeId='Seleccioná un lugar válido.';
 const placeVersion=v.placeVersion===null?null:typeof v.placeVersion==='string'&&/^[a-f0-9]{64}$/.test(v.placeVersion)?v.placeVersion:null;
 if(v.placeVersion!==null&&!placeVersion)errors.placeId='Revisá la versión del lugar seleccionado.';
 const modality=v.modality==='presencial'||v.modality==='virtual'||v.modality==='hibrida'?v.modality:null;
 if(!modality)errors.modality='Seleccioná la modalidad.';
 if(!meetingDate(v.date))errors.date='Indicá una fecha real.';
 if(placeId&&placeText)errors.placeText='Elegí catálogo o texto libre, no ambos.';
 if(!placeId&&placeVersion)errors.placeId='La versión requiere un lugar seleccionado.';
 if(modality==='virtual'&&(placeId||placeText))errors.placeId='La reunión virtual no lleva lugar físico.';
 if(modality&&modality!=='virtual'&&!placeId&&!placeText)errors.placeId='Elegí un lugar o indicá el lugar en texto.';
 if(virtualUrl){try{const u=new URL(virtualUrl);if(u.protocol!=='https:'||u.username||u.password)throw Error();virtualUrl=u.href;if(virtualUrl.length>2000)throw Error();}catch{errors.virtualUrl='Usá un enlace HTTPS sin credenciales.';}if(modality==='presencial')errors.virtualUrl='La modalidad presencial no lleva enlace virtual.';}
 const status=v.status==='programada'||v.status==='realizada'||v.status==='cancelada'?v.status:null;
 if(!status||(create&&status!=='programada'))errors.status='La nueva reunión debe quedar programada.';
 const participants:MeetingCommand['participants']=[],seen=new Set<string>();
 if(!Array.isArray(v.participants))errors.participants='Revisá la lista de participantes.';
 else for(const raw of v.participants){if(!raw||typeof raw!=='object'||Array.isArray(raw)||!('volunteerId'in raw)||!meetingUuid(raw.volunteerId)||!('attendance'in raw)||!['pendiente','presente','ausente'].includes(String(raw.attendance))||Object.keys(raw).some(k=>!['volunteerId','attendance'].includes(k))){errors.participants='Hay participantes inválidos.';continue;}const volunteerId=raw.volunteerId.toLowerCase();if(seen.has(volunteerId))errors.participants='Una persona está repetida.';seen.add(volunteerId);const attendance=raw.attendance;if(attendance!=='pendiente'&&attendance!=='presente'&&attendance!=='ausente')continue;participants.push({volunteerId,attendance});if(create&&attendance!=='pendiente')errors.participants='Las personas nuevas deben quedar pendientes.';}
 const creationIntent=meetingUuid(v.creationIntent)?v.creationIntent.toLowerCase():undefined,id=meetingUuid(v.id)?v.id.toLowerCase():undefined,expectedVersion=typeof v.expectedVersion==='string'&&/^[1-9]\d{0,17}$/.test(v.expectedVersion)?v.expectedVersion:undefined;
 if(create&&!creationIntent)errors.creationIntent='Falta la intención de creación.';
 if(!create&&!id)errors.id='La reunión no es válida.';
 if(!create&&!expectedVersion)errors.expectedVersion='Recargá la versión de la reunión.';
 if(Object.keys(errors).length||!modality||!status||!meetingDate(v.date))return {fieldErrors:errors};
 return {data:{title,unit,date:v.date,modality,placeId,placeVersion,placeText,virtualUrl,objective,agreements,participants:participants.sort((a,b)=>a.volunteerId.localeCompare(b.volunteerId)),status,reason,...(create?{creationIntent}:{id,expectedVersion})}};
}
/** Pure decision; today is supplied by the authoritative server clock. */
export function meetingTransition(before:MeetingStatus,after:MeetingStatus,date:string,today:string,reason:string,count:number){
 if(before==='cancelada'&&after!=='cancelada'||before==='realizada'&&after==='programada')return {error:'No se permite reabrir la reunión.'};
 if((before==='realizada'||before==='cancelada'||after==='cancelada')&&!reason.trim())return {fieldErrors:{reason:'Indicá el motivo de la corrección o cancelación.'}};
 if(after==='realizada'&&(date>today||!count))return {fieldErrors:{...(date>today?{date:'No se puede realizar una reunión futura.'}:{}),...(!count?{participants:'Agregá al menos una persona prevista.'}:{})}};
 return {};
}
