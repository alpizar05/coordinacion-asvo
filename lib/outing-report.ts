import {validateReportDayWork,type ReportDayWork} from './report-day-work';
import {validateDailyDeclarations,type DailyDeclaration,type DailyRosterMember} from './outing-report-daily-validation';
import type {ReportSaveResult} from './report-result';
import {reportTransition} from './workflow-transitions';
import {validPrivateToken} from './authorization';
import {briefAccessCondition} from './authorization-sql';
import { labourOptions, activityOptions } from './outing-report-options';
import { sql } from './db';
import { audit, date, digest, type Transaction } from './registration';

export type ReportParticipant = { id: string; name: string; attended: boolean };
export type OutingReport = {
  work?:ReportDayWork[];daily_actions_format?:'general_v1'|'by_day_v1'; daily?:{registrationId:string;name:string;date:string;participation:string;hours:number|null;observation:string}[]; id: string; outing_id: string; lead_registration_id: string; lead_name: string; lead_email: string; participation_format:'summary_v1'|'daily_v1';
  labour: string; labour_types: string[]; location: string; activity: string; starts: string; ends: string; actions: string;
  host: string; observations: string; participants: ReportParticipant[]; status: 'borrador' | 'finalizado'; submitted_at: Date | null; updated_at: Date;
};
export {validateReport} from './outing-report-validation';
export type {ReportValues,ReportErrors} from './outing-report-validation';
import {validateReport,type ReportValues} from './outing-report-validation';

export async function readOutingReports(outingId: string) {
  return sql<OutingReport[]>`select *,coalesce((select jsonb_agg(jsonb_build_object('date',w.work_date::text,'actions',w.actions) order by w.work_date) from outing_report_day_work w where w.report_id=outing_reports.id),'[]'::jsonb) as work,coalesce((select jsonb_agg(jsonb_build_object('registrationId',d.registration_id,'name',concat_ws(' ',v.name,v.surname,v.second_surname),'date',d.work_date::text,'participation',d.participation,'hours',d.hours,'observation',d.observation) order by d.work_date,v.name) from outing_report_daily_declarations d join volunteers v on v.id=d.volunteer_id where d.report_id=outing_reports.id),'[]'::jsonb) as daily,coalesce(starts::text,'') as starts,coalesce(ends::text,'') as ends from outing_reports where outing_id=${outingId} order by submitted_at desc`;
}


export async function saveOutingReport(tx: Transaction, token: string, values: ReportValues, attended: string[], accuracy: boolean, expectedRoster: string[], mode: 'borrador' | 'finalizar' = 'finalizar', expectedVersion?:string): Promise<ReportSaveResult> {
  return saveReport(tx,token,values,attended,accuracy,expectedRoster,mode,expectedVersion,{format:'summary_v1'});
}

/** Compatibility entry for callers that explicitly save only daily drafts. */
export async function saveDailyOutingReportDraft(tx:Transaction,token:string,values:ReportValues,declarations:unknown,expectedRoster:string[],expectedVersion:string):Promise<ReportSaveResult>{
  return saveReport(tx,token,values,[],false,expectedRoster,'borrador',expectedVersion,{format:'daily_v1',declarations});
}

export async function saveDailyOutingReport(tx:Transaction,token:string,values:ReportValues,declarations:unknown,accuracy:boolean,expectedRoster:string[],mode:'borrador'|'finalizar',expectedVersion:string,work?:unknown):Promise<ReportSaveResult>{
 return saveReport(tx,token,values,[],accuracy,expectedRoster,mode,expectedVersion,{format:'daily_v1',declarations,work});
}

type ReportInput = {format:'summary_v1'}|{format:'daily_v1';declarations:unknown;work?:unknown};
async function saveReport(tx:Transaction,token:string,values:ReportValues,attended:string[],accuracy:boolean,expectedRoster:string[],mode:'borrador'|'finalizar',expectedVersion:string|undefined,input:ReportInput):Promise<ReportSaveResult>{
  const general=(error:string): ReportSaveResult=>({error});
  if (!validPrivateToken(token)) return general('El enlace no es válido.');
  const [ref] = await tx`select outing_id from outing_brief_links where digest=${digest(token)}`;
  if (!ref) return general('El enlace no está disponible.');
  await tx`select id from outings where id=${ref.outing_id} for update`;
  const [access] = await tx`select l.outing_id,l.lead_registration_id,
    concat_ws(' ',v.name,v.surname,v.second_surname) as name,v.email
    from outing_brief_links l join registrations r on r.id=l.lead_registration_id and r.outing_id=l.outing_id
    join volunteers v on v.id=r.volunteer_id join outings o on o.id=l.outing_id
    where ${briefAccessCondition(tx,token)} for update of l`;
  if (!access) return general('El enlace venció, fue revocado o cambió tu asignación de 70. Contactá a Coordinación.');
  if (!access.email) return general('Tu ficha no tiene correo electrónico. Contactá a Coordinación para actualizarla.');
  const [existing] = await tx`select status,updated_at,participation_format,daily_actions_format from outing_reports where outing_id=${access.outing_id} and lead_registration_id=${access.lead_registration_id} for update`;
  const transition=reportTransition(existing?.status,mode);
  if (transition.locked) return general('El informe ya fue finalizado y no se puede editar.');
  if(existing&&existing.participation_format!==input.format)return general('El formato de este informe es distinto. Conservá el formulario original; no se puede convertir implícitamente.');
  if(input.format==='daily_v1'&&(typeof expectedVersion!=='string'||!expectedVersion.trim()))return general('Recargá el informe para verificar su versión.');
  const roster = await tx<(DailyRosterMember&{name:string})[]>`select r.id,r.volunteer_id as "volunteerId",r.starts::text,r.ends::text,concat_ws(' ',v.name,v.surname,v.second_surname) as name
    from registrations r join volunteers v on v.id=r.volunteer_id where r.outing_id=${access.outing_id} and r.status='confirmada' order by v.name,v.surname`;
  if ((mode === 'finalizar'||input.format==='daily_v1') && (!Array.isArray(expectedRoster)||expectedRoster.length !== roster.length || new Set(expectedRoster).size!==expectedRoster.length || roster.some(person => !expectedRoster.includes(person.id)))) return general('La lista de participantes cambió. Recargá la página y revisá la asistencia antes de enviar.');
  if (mode === 'finalizar' && attended.some(id => !roster.some(person => person.id === id))) return general('La lista de participantes cambió. Recargá la página y revisá la asistencia antes de enviar.');
  if(expectedVersion!==undefined&&expectedVersion!==(existing?new Date(existing.updated_at).toISOString():'new'))return general('El borrador cambió desde que abriste el formulario. Recargá antes de guardar.');
  const dailyAttended=input.format==='daily_v1'&&Array.isArray(input.declarations)?input.declarations.flatMap((r:unknown)=>r&&typeof r==='object'&&'participation' in r&&r.participation==='participo'&&'registrationId' in r&&typeof r.registrationId==='string'?[r.registrationId]:[]):attended;
  if(existing?.daily_actions_format==='by_day_v1'&&(input.format!=='daily_v1'||input.work===undefined))return general('Este informe requiere conservar sus acciones por día. Usá el formulario actualizado.');
  const byDay=input.format==='daily_v1'&&input.work!==undefined;
  const work=byDay?validateReportDayWork(input.work,{starts:values?.starts,ends:values?.ends},mode==='finalizar'):undefined;
  const errors={...validateReport(values,dailyAttended,accuracy,transition.draft,input.format,byDay),...work?.fieldErrors};
  let dailyRows:DailyDeclaration[]=[];
  if(input.format==='daily_v1'){
    const checked=validateDailyDeclarations(input.declarations,roster,{starts:values?.starts,ends:values?.ends},mode==='finalizar');
    dailyRows=checked.rows;
    const fieldErrors={...errors,...checked.fieldErrors};
    if(Object.keys(fieldErrors).length)return {fieldErrors};
  }else if(Object.keys(errors).length)return {fieldErrors:errors};
  const participants = roster.map(person => ({ id:person.id,name:person.name, attended: attended.includes(person.id) }));
  const [report] = await tx`insert into outing_reports(outing_id,lead_registration_id,lead_name,lead_email,labour,labour_types,location,activity,starts,ends,actions,host,observations,participants,status,submitted_at,participation_format)
    values (${access.outing_id},${access.lead_registration_id},${access.name},${access.email},${Array.from(new Set(values.labour)).join(', ')},${Array.from(new Set(values.labour))},${values.location.trim()},${values.activity.trim()},${values.starts || null},${values.ends || null},${values.actions.trim()},${values.host.trim()},${values.observations.trim()},${tx.json(participants)},${input.format==='daily_v1'?'borrador':transition.status},case when ${mode === 'finalizar'&&input.format!=='daily_v1'} then clock_timestamp() else null end,${input.format})
    on conflict (outing_id,lead_registration_id) do update set lead_name=excluded.lead_name,lead_email=excluded.lead_email,
      labour=excluded.labour,labour_types=excluded.labour_types,location=excluded.location,activity=excluded.activity,starts=excluded.starts,ends=excluded.ends,
      actions=excluded.actions,host=excluded.host,observations=excluded.observations,participants=excluded.participants,status=excluded.status,submitted_at=excluded.submitted_at,updated_at=clock_timestamp()
    where outing_reports.status='borrador'
    returning id`;
  if (!report) return general('El informe ya fue finalizado y no se puede editar.');
  if(input.format==='daily_v1'){
    await tx`delete from outing_report_daily_declarations where report_id=${report.id}`;
    if(dailyRows.length){
      const records=dailyRows.map(row=>{
        const person=roster.find(member=>member.id===row.registrationId);
        if(!person)throw new Error('Daily roster changed after validation');
        return {report_id:report.id,outing_id:access.outing_id,registration_id:row.registrationId,volunteer_id:person.volunteerId,work_date:row.date,participation:row.participation,hours:row.hours,observation:row.observation};
      });
      await tx`insert into outing_report_daily_declarations ${tx(records)}`;
    }
  }
  if(work){await tx`delete from outing_report_day_work where report_id=${report.id}`;if(work.rows.length)await tx`insert into outing_report_day_work ${tx(work.rows.map(w=>({report_id:report.id,work_date:w.date,actions:w.actions})))}`;await tx`update outing_reports set daily_actions_format='by_day_v1' where id=${report.id}`;}
  if(input.format==='daily_v1'&&mode==='finalizar')await tx`update outing_reports set status='finalizado',submitted_at=clock_timestamp() where id=${report.id}`;
  await audit(tx,`70:${access.lead_registration_id}`,transition.audit,access.outing_id,`Informe: ${report.id}`);
  return { saved: true, id: String(report.id), status: transition.status };
}
