import {sql} from './db';
import {audit,type Transaction} from './registration';
import {allows,type StaffPrincipal} from './authorization';
import type {FormResult} from './form-result';
import {validFormDate} from './form-dates.mjs';

export async function dailyAttendanceCases(outingId:string,tx?:Transaction){
 const db=tx||sql;
 return db`select e.*,e.work_date::text as date,concat_ws(' ',v.name,v.surname,v.second_surname) as name,
 (select jsonb_agg(jsonb_build_object('report',d.report_id,'lead',d.lead_name,'participation',d.participation,'hours',d.hours,'observation',d.observation) order by d.report_id) from daily_attendance_evidence d where d.outing_id=e.outing_id and d.volunteer_id=e.volunteer_id and d.work_date=e.work_date) as declarations,
 md5(e.participation_evidence::text||coalesce(e.participation_resolution_id::text,'')) as participation_version,
 md5(e.hours_scope_evidence::text||coalesce(e.hours_resolution_id::text,'')||coalesce(e.participation_resolution_id::text,'')) as hours_version,
 coalesce((select jsonb_agg(to_jsonb(q) order by q.id desc) from daily_attendance_resolutions q where q.outing_id=e.outing_id and q.volunteer_id=e.volunteer_id and q.work_date=e.work_date),'[]'::jsonb) as history
 from daily_attendance_effective e join volunteers v on v.id=e.volunteer_id where e.outing_id=${outingId} order by e.work_date,v.name,v.surname`;

}

/** Only finalized daily evidence is eligible; snapshots and resolution versions are checked under the outing lock. */
export async function reconcileDailyAttendance(tx:Transaction,outingId:string,personId:string,form:FormData,user:StaffPrincipal):Promise<FormResult>{
 const [outing]=await tx`select unit,status from outings where id=${outingId} for update`;
 if(!user||!outing||!allows(user,'attendance.reconcile',{unit:outing.unit}))return {error:'No tenés permiso para conciliar esta salida.'};
 if(!['abierta','confirmada','completada'].includes(outing.status))return {error:'La salida no permite conciliar asistencia.'};
 const date=form.get('date'),dimension=form.get('dimension'),decision=form.get('decision'),reason=form.get('reason'),version=form.get('version'),rawHours=form.get('hours');
 const fieldErrors:Record<string,string>={};
 if(typeof date!=='string'||!validFormDate(date))fieldErrors.date='Indicá una fecha válida.';
 if(dimension!=='participation'&&dimension!=='hours')fieldErrors.dimension='Seleccioná qué evidencia revisar.';
 if(typeof reason!=='string'||!reason.trim()||reason.trim().length>4000)fieldErrors.reason='Indicá un motivo de hasta 4000 caracteres.';
 if(dimension==='participation'&&!['participo','no_participo','pendiente'].includes(String(decision)))fieldErrors.decision='Seleccioná una decisión.';
 if(dimension==='hours'&&decision!=='hours'&&decision!=='pendiente')fieldErrors.decision='Seleccioná horas o mantener pendiente.';
 const hours=typeof rawHours==='string'&&/^\d{1,2}$/.test(rawHours)?Number(rawHours):null;
 if(dimension==='hours'&&decision==='hours'&&(hours===null||hours>24))fieldErrors.hours='Indicá horas enteras entre 0 y 24.';
 if(Object.keys(fieldErrors).length)return {fieldErrors};
 const item=(await dailyAttendanceCases(outingId,tx)).find(r=>r.volunteer_id===personId&&r.date===date);
 if(!item||version!==(dimension==='participation'?item.participation_version:item.hours_version))return {error:'La evidencia diaria cambió o no está finalizada. Revisala nuevamente.'};
 if(dimension==='hours'&&decision==='hours'){
   if(item.participation!=='participo')return {error:'Conciliá primero la participación de este día.'};
   const [backed]=await tx`select 1 from daily_attendance_evidence where outing_id=${outingId} and volunteer_id=${personId} and work_date=${String(date)} and participation='participo' and hours=${hours} limit 1`;
   if(!backed)return {fieldErrors:{hours:'Seleccioná una duración declarada en un informe finalizado.'}};
 }
 const [previous]=await tx`select * from daily_attendance_resolutions where outing_id=${outingId} and volunteer_id=${personId} and work_date=${String(date)} and dimension=${String(dimension)} order by id desc limit 1`;
 const evidence=dimension==='participation'?item.participation_evidence:item.hours_scope_evidence;
 if(previous&&previous.decision===decision&&previous.hours===(decision==='hours'?hours:null)&&previous.reason===String(reason).trim()&&JSON.stringify(previous.evidence)===JSON.stringify(evidence))return {saved:true};
 await tx`insert into daily_attendance_resolutions(outing_id,volunteer_id,work_date,dimension,decision,hours,reason,actor,evidence) values(${outingId},${personId},${String(date)},${String(dimension)},${String(decision)},${decision==='hours'?hours:null},${String(reason).trim()},${user.subject},${tx.json(evidence)})`;
 await audit(tx,user.subject,'Concilió evidencia diaria',outingId,`${personId} · ${String(date)} · ${String(dimension)} · ${String(decision)} · ${String(reason).trim()}`);
 return {saved:true};
}
