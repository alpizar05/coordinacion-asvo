import {validFormDate} from './form-dates.mjs';
import type {FieldErrors} from './form-result';
export type ReportDayWork={date:string;actions:string};
export type ReportDayWorkField='work'|`work.${string}.actions`;
export function reportCalendar(starts:string,ends:string):string[]{
 if(!validFormDate(starts)||!validFormDate(ends)||ends<starts)return [];
 const days:string[]=[];for(let day=starts;day<=ends;){if(days.length===10000)return [];days.push(day);if(day===ends)break;const next=new Date(day+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);day=next.toISOString().slice(0,10);}return days;
}
export function validateReportDayWork(input:unknown,period:{starts:string;ends:string},final=false):{rows:ReportDayWork[];fieldErrors:FieldErrors<ReportDayWorkField>}{
 const rows:ReportDayWork[]=[],fieldErrors:FieldErrors<ReportDayWorkField>={},seen=new Set<string>();
 if(!Array.isArray(input)||input.length>10000)return {rows,fieldErrors:{work:'Revisá las acciones por día.'}};
 const calendar=reportCalendar(period.starts,period.ends),allowed=new Set(calendar);
 for(const item of input){
  if(!item||typeof item!=='object'||Array.isArray(item)||!('date'in item)||typeof item.date!=='string'||!validFormDate(item.date)||!allowed.has(item.date)){fieldErrors.work='Hay acciones fuera del periodo real de la gira. Revisá las fechas sin perder lo ya escrito.';continue;}
  if(seen.has(item.date)){fieldErrors.work='Hay acciones duplicadas para una misma fecha.';continue;}seen.add(item.date);
  if(!('actions'in item)||typeof item.actions!=='string'||item.actions.length>10000){fieldErrors[`work.${item.date}.actions`]='Describí las acciones con hasta 10000 caracteres.';continue;}
  if(final&&!item.actions.trim())fieldErrors[`work.${item.date}.actions`]='Describí las acciones del grupo de este día.';
  rows.push({date:item.date,actions:item.actions});
 }
 if(final){if(!calendar.length)fieldErrors.work='Revisá el periodo real de la gira.';for(const date of calendar)if(!seen.has(date))fieldErrors[`work.${date}.actions`]='Describí las acciones del grupo de este día.';}
 return {rows,fieldErrors};
}
