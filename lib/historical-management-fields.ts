import {activityCategoryError} from './activity-category';
import type {FieldErrors} from './form-result';
import {formText,scalarInputErrors} from './form-input';
import {validFormDate,validFormTimestamp} from './form-dates.mjs';
export type ManagedHistoricalEntity='convocatorias'|'salidas'|'inscripciones';
export type HistoricalValues=Record<string,string|null>;
export const historicalEditFields:Record<ManagedHistoricalEntity,readonly string[]>={
 convocatorias:['categoria','titulo','organizacion_solicitante','contacto_nombre','contacto_correo','contacto_telefono','lugar','unidad','actividad','plan_trabajo','requisitos','logistica_general'],
 salidas:['categoria','titulo','lugar','unidad','inicio','fin','cupo','fechas_flexibles','visibilidad','limite_inscripcion','requisitos','logistica','transporte','alimentacion','hospedaje'],
 inscripciones:['categoria','lugar','llegada','regreso','recibida_en','transporte_propio','espacios_ofrecidos','restricciones_alimentarias','observaciones','interes_70'],
};
export const historicalFieldLabels:Record<string,string>={categoria:'Categoría',titulo:'Título',organizacion_solicitante:'Organización solicitante',lugar:'Lugar',unidad:'Unidad',actividad:'Actividad',plan_trabajo:'Plan de trabajo',requisitos:'Requisitos',logistica_general:'Logística general',inicio:'Inicio',fin:'Fin',cupo:'Cupo',fechas_flexibles:'Modalidad de fechas',visibilidad:'Visibilidad',limite_inscripcion:'Fecha límite de inscripción',logistica:'Logística',transporte:'Transporte',alimentacion:'Alimentación',hospedaje:'Hospedaje',llegada:'Llegada',regreso:'Regreso',recibida_en:'Recepción documentada (ISO con zona horaria)',transporte_propio:'Transporte propio',espacios_ofrecidos:'Espacios ofrecidos',restricciones_alimentarias:'Restricciones alimentarias',observaciones:'Observaciones',interes_70:'Interés en ser 70',estado:'Estado inicial de gestión',reason:'Motivo del cambio',placeId:'Lugar seleccionado',placeConfirm:'Confirmación del lugar',approveDates:'Aprobación de fechas'};
export const historyDateFields=new Set(['inicio','fin','limite_inscripcion','llegada','regreso']);
Object.assign(historicalFieldLabels,{contacto_nombre:'Contacto solicitante',contacto_correo:'Correo del contacto',contacto_telefono:'Teléfono del contacto',es_70:'Asignación de 70'});
export const historyBooleanFields=new Set(['fechas_flexibles','transporte_propio','interes_70']);
export function historicalValue(raw:unknown,key:string):string|null{if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const value:unknown=Reflect.get(raw,key);return typeof value==='string'&&value.trim()?value:null;}
/** Only editable scalar controls. Blank unknowns stay null; erasing a known value requires acknowledgement. */
export function validateHistoricalEdit(form:FormData,entity:ManagedHistoricalEntity,current:HistoricalValues){
 const names=historicalEditFields[entity],errors:FieldErrors=scalarInputErrors(form,[...names,'reason','estado','approveDates',...names.map(n=>'clear_'+n)]),patch:HistoricalValues={};
 for(const name of names){if(!form.has(name))continue;const value=formText(form,name)||null;if(value===(current[name]?.trim()||null))continue;
  patch[name]=value;
  if(value===null&&current[name]!==null&&current[name]!==undefined&&formText(form,'clear_'+name)!=='on')errors[name]='Confirmá que querés dejar este dato sin documentar.';
  if(value&&value.length>(['titulo','unidad','organizacion_solicitante','observaciones','restricciones_alimentarias'].includes(name)?500:20000))errors[name]='El texto supera el tamaño permitido.';
  if(name==='categoria'&&activityCategoryError(value))errors[name]=activityCategoryError(value)!;
  if(value&&historyDateFields.has(name)&&!validFormDate(value))errors[name]='Ingresá una fecha real.';
  if(value&&name==='recibida_en'&&!validFormTimestamp(value))errors[name]='Usá una fecha y hora ISO válida con zona horaria, sin inferir la recepción original.';
  if(value&&name==='contacto_correo'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))errors[name]='Ingresá un correo válido.';
  if(value&&historyBooleanFields.has(name)&&!['si','no'].includes(value))errors[name]='Elegí Sí, No o Sin documentar.';
  if(value&&name==='visibilidad'&&!['publica','privada'].includes(value))errors[name]='Elegí Pública, Privada o Sin documentar.';
  if(value&&['cupo','espacios_ofrecidos'].includes(name)&&(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)<(name==='cupo'?1:0)||Number(value)>(name==='espacios_ofrecidos'?100:100000)))errors[name]=name==='espacios_ofrecidos'?'Ingresá un entero entre 0 y 100.':'Ingresá un entero entre 1 y 100000.';
 }
 const next={...current,...patch};
 for(const [first,last] of entity==='salidas'?[['inicio','fin']]:entity==='inscripciones'?[['llegada','regreso']]:[]){if((first in patch||last in patch)&&next[first]&&next[last]&&next[first]>next[last])errors[last]='La fecha de fin debe ser igual o posterior al inicio.';}
 if(('transporte_propio' in patch||'espacios_ofrecidos' in patch)&&next.transporte_propio==='no'&&next.espacios_ofrecidos&&Number(next.espacios_ofrecidos)>0)errors.espacios_ofrecidos='No podés ofrecer espacios sin transporte propio.';
 if(entity==='inscripciones'&&form.has('estado')){const state=formText(form,'estado');if(state){if(current.estado)errors.estado='Usá las acciones de gestión para cambiar un estado conocido.';else if(!['revisión','espera'].includes(state))errors.estado='Elegí revisión o espera para iniciar la gestión.';else patch.estado=state;}}
 if(entity==='salidas'&&form.has('estado')){const state=formText(form,'estado');if(state){if(current.estado)errors.estado='Usá las acciones de gestión para cambiar un estado conocido.';else if(!['borrador','abierta','confirmada'].includes(state))errors.estado='Elegí un estado inicial disponible.';else patch.estado=state;}}
 const reason=formText(form,'reason');if(!reason||reason.length>2000)errors.reason='Indicá el motivo, hasta 2000 caracteres.';
 return {patch,errors,reason};
}
