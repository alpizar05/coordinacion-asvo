import {validFormDate} from './form-dates.mjs';
import type {DailyDeclaration} from './outing-report-daily-validation';
/** Editable defaults only; never attendance evidence or historical backfill. */
export function prepareReportDailyRows(calendar:string[],participants:{id:string;starts?:string;ends?:string}[],edits:DailyDeclaration[]){
 const expected=calendar.flatMap(date=>participants.filter(p=>typeof p.starts==='string'&&typeof p.ends==='string'&&validFormDate(p.starts)&&validFormDate(p.ends)&&date>=p.starts&&date<=p.ends).map(p=>({registrationId:p.id,date})));
 const rows:DailyDeclaration[]=expected.map(key=>{const saved=edits.find(r=>r.registrationId===key.registrationId&&r.date===key.date);return saved?{...saved,participation:saved.participation==='sin_registrar'?'no_participo':saved.participation}:{...key,participation:'participo',hours:8,observation:''};});
 const outside=edits.filter(r=>!expected.some(k=>k.registrationId===r.registrationId&&k.date===r.date));
 return {rows:[...rows,...outside],outside};
}
