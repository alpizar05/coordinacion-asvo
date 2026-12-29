import {validFormDate} from './form-dates.mjs';
import {uuid} from './form-input';
import type {FieldErrors} from './form-result';

export type DailyReportField = 'daily' | `daily.${number}.${'registrationId'|'date'|'participation'|'hours'|'observation'}`;
export type DailyDeclaration = {registrationId:string; date:string; participation:'participo'|'no_participo'|'sin_registrar'; hours:number|null; observation:string};
export type DailyRosterMember = {id:string; volunteerId:string; starts:string; ends:string};
// Confirmed daily policy: integer hours 1–24; individual observations are optional legacy evidence.
export const dailyStorageLimits = {rows:10000,hours:24} as const;

/** Runtime boundary; no coercion, inferred absence, rounding or historical backfill. */
export function validateDailyDeclarations(input:unknown, roster:DailyRosterMember[], period:{starts:string;ends:string}, final=false):
  {rows:DailyDeclaration[];fieldErrors:FieldErrors<DailyReportField>} {
  const fieldErrors:FieldErrors<DailyReportField>={},rows:DailyDeclaration[]=[],seen=new Set<string>();
  if(!Array.isArray(input)||input.length>dailyStorageLimits.rows)return {rows,fieldErrors:{daily:'Revisá la lista de registros diarios o su tamaño.'}};
  const members=new Map(roster.map(person=>[person.id,person]));
  input.forEach((value:unknown,index:number)=>{
    const add=(field:'registrationId'|'date'|'participation'|'hours'|'observation',message:string)=>{
      const key:DailyReportField=`daily.${index}.${field}`,old=fieldErrors[key];
      fieldErrors[key]=old?[...(Array.isArray(old)?old:[old]),message]:[message];
    };
    if(!value||typeof value!=='object'||Array.isArray(value)){add('registrationId','Revisá este registro diario.');return;}
    const {registrationId,date,participation,hours,observation}=Object.fromEntries(Object.entries(value));
    const member=typeof registrationId==='string'&&uuid(registrationId)?members.get(registrationId):undefined;
    if(!member)add('registrationId','Seleccioná una inscripción confirmada de esta salida.');
    const validDate=typeof date==='string'&&validFormDate(date);
    if(!validDate)add('date','Indicá una fecha real con formato AAAA-MM-DD.');
    else {
      if(!validFormDate(period.starts)||!validFormDate(period.ends)||period.ends<period.starts||date<period.starts||date>period.ends)
        add('date','La fecha debe estar dentro del periodo real del informe.');
      if(member&&(!validFormDate(member.starts)||!validFormDate(member.ends)||date<member.starts||date>member.ends))
        add('date','La fecha debe estar dentro del periodo individual autorizado.');
      if(member){const key=`${member.volunteerId}/${date}`;if(seen.has(key))add('date','Esta persona ya tiene un registro para esa fecha en el informe.');seen.add(key);}
    }
    const validParticipation=participation==='participo'||participation==='no_participo'||participation==='sin_registrar';
    if(!validParticipation)add('participation','Indicá Participó, No participó o Sin registrar.');
    if(final&&participation==='sin_registrar')add('participation','Confirmá la participación de este día.');
    if(final&&participation==='participo'&&hours===null)add('hours','Indicá las horas enteras trabajadas.');
    const validHours=hours===null||(typeof hours==='number'&&Number.isSafeInteger(hours)&&hours>=1&&hours<=dailyStorageLimits.hours);
    if(!validHours)add('hours','Usá horas enteras entre 1 y 24 o dejá la duración desconocida.');
    if(observation!==undefined&&(typeof observation!=='string'||observation.length>4000))add('observation','Usá una observación de hasta 4000 caracteres.');
    if((participation==='no_participo'||participation==='sin_registrar')&&hours!==null)
      add('hours','Solo Participó puede tener horas de trabajo; conservá este campo sin registrar.');
    if(member&&typeof registrationId==='string'&&validDate&&validParticipation&&validHours)
      rows.push({registrationId,date,participation,hours,observation:typeof observation==='string'?observation.trim():''});
  });
  if(final){
    if(validFormDate(period.starts)&&validFormDate(period.ends)&&period.ends>=period.starts){
      let required=0,missing=false;
      const coverage=new Set(rows.map(r=>`${members.get(r.registrationId)?.volunteerId}/${r.date}`));
      for(const member of roster){
        const start=member.starts>period.starts?member.starts:period.starts,end=member.ends<period.ends?member.ends:period.ends;
        if(!validFormDate(member.starts)||!validFormDate(member.ends)||member.ends<member.starts){fieldErrors.daily='Revisá con Coordinación las fechas individuales del equipo.';continue;}
        if(!validFormDate(start)||!validFormDate(end))continue;
        for(let day=start;day<=end;){
          if(++required>dailyStorageLimits.rows){fieldErrors.daily='El periodo excede el límite de registros diarios.';missing=false;break;}
          if(!coverage.has(`${member.volunteerId}/${day}`))missing=true;
          if(day===end)break;
          const next=new Date(day+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);day=next.toISOString().slice(0,10);
        }
        if(required>dailyStorageLimits.rows)break;
      }
      if(missing)fieldErrors.daily='Completá cada persona y día del periodo individual cubierto por el informe.';
    }
    if(!rows.some(r=>r.participation==='participo'))fieldErrors.daily='Confirmá al menos una persona que participó realmente.';
  }
  return {rows,fieldErrors};
}
