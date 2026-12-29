'use server';
import {reconcileDailyAttendance as dailyReconcile} from '../../lib/daily-attendance-reconciliation';
import {headers} from 'next/headers';
import {validPrivateToken} from '../../lib/authorization';
import {trustedClientAddress} from '../../lib/security-rules.mjs';
import {consumePrivateBudget,rateLimitMessage} from '../../lib/abuse-limits';
import {revalidatePath} from "next/cache";
import {staff} from "../../lib/auth";
import {sql} from "../../lib/db";
import {field, uuid} from "../../lib/registration";
import {type FormResult} from "../../lib/form-result";
import {reportSubmissionResult, type ReportSubmissionResult} from '../../lib/report-result';
import {saveDailyOutingReport, saveOutingReport, type ReportValues} from "../../lib/outing-report";
import {reconcileStaffAttendance} from "../../lib/staff-report-cases";

export async function reconcileAttendance(outingId: string, volunteerId: string, form: FormData) {
  const user = await staff();
  if (!uuid(outingId) || !uuid(volunteerId)) return {error:'Salida o persona inválida.'};
  const result=await sql.begin(tx=>reconcileStaffAttendance(tx,outingId,volunteerId,form,user));
  if (result.saved) revalidatePath('/coordinacion','layout');
  return result;
}

export async function submitReport(token: string, _previous: FormResult, form: FormData): Promise<ReportSubmissionResult> {
  const values = { ...Object.fromEntries(['location','activity','starts','ends','actions','host','observations'].map(key => [key,field(form,key)])), labour: form.getAll('labour').map(String) } as ReportValues;
  const mode = field(form,'intent') === 'borrador' ? 'borrador' : 'finalizar';
  const attended = form.getAll('attended').map(String);
  let result;
  try {
    if(!validPrivateToken(token))return {error:'El enlace no es válido.'};
    const h=await headers();
    if(!await consumePrivateBudget(sql,'report',token,trustedClientAddress(process.env,h.get('x-vercel-forwarded-for'))))return {error:rateLimitMessage};
    result = await sql.begin(tx => saveOutingReport(tx,token,values,attended,field(form,'accuracy') === 'on',form.getAll('roster').map(String),mode,field(form,'version'))); }
  catch { return {error:'No se pudo guardar el informe. Tus datos siguen en el formulario; volvé a intentarlo.'}; }
  const response = reportSubmissionResult(result,token,mode);
  if (response.saved !== true) return response;
  revalidatePath('/coordinacion','layout');
  revalidatePath(`/resumen-salida/${token}`);
  return response;
}

/** Daily submission shares the same persistence and access boundary as legacy reports. */
export async function submitDailyReport(token:string, _previous:FormResult, form:FormData):Promise<ReportSubmissionResult>{
 const mode=field(form,'intent')==='borrador'?'borrador':'finalizar';
 if(!validPrivateToken(token))return {error:'El enlace no es válido.'};
 let declarations:unknown,work:unknown;
 try{const source=form.get('daily');if(typeof source!=='string'||source.length>2000000)return {fieldErrors:{daily:'Revisá el tamaño de los datos diarios.'}};declarations=JSON.parse(source);}catch{return {fieldErrors:{daily:'Revisá los registros diarios.'}};}
 const dayWork=form.get('work');if(dayWork!==null){if(typeof dayWork!=='string'||dayWork.length>2000000)return {fieldErrors:{work:'Revisá el tamaño de las acciones por día.'}};try{work=JSON.parse(dayWork);}catch{return {fieldErrors:{work:'Revisá las acciones por día.'}};}}
 const values:ReportValues={location:field(form,'location'),activity:field(form,'activity'),starts:field(form,'starts'),ends:field(form,'ends'),actions:field(form,'actions'),host:field(form,'host'),observations:field(form,'observations'),labour:form.getAll('labour').map(String)};
 try{
 const h=await headers();if(!await consumePrivateBudget(sql,'report',token,trustedClientAddress(process.env,h.get('x-vercel-forwarded-for'))))return {error:rateLimitMessage};
 const result=await sql.begin(tx=>saveDailyOutingReport(tx,token,values,declarations,field(form,'accuracy')==='on',form.getAll('roster').map(String),mode,field(form,'version'),work));
 const response=reportSubmissionResult(result,token,mode);
 if(response.saved===true){revalidatePath(`/resumen-salida/${token}`);revalidatePath('/coordinacion','layout');}return response;
 }catch{return {error:'No se pudo guardar el informe. Tus datos se conservan para reintentar.'};}
}

export async function reconcileDaily(outingId:string,personId:string,form:FormData):Promise<FormResult>{
 const user=await staff();if(!uuid(outingId)||!uuid(personId))return {error:'Salida o persona inválida.'};
 try{const result=await sql.begin(tx=>dailyReconcile(tx,outingId,personId,form,user));if(result.saved===true)revalidatePath('/coordinacion','layout');return result;}catch{return {error:'No se pudo guardar la resolución diaria. Los datos se conservan para reintentar.'};}
}
