import {dailyAttendanceCases} from '../../lib/daily-attendance-reconciliation';
import {RegistryModal} from './registry-form';
import {FormField} from '../form-feedback/form-feedback';
import { attendanceCases,attendanceDecisionLabels, type AttendanceDecision } from '../../lib/attendance-reconciliation';
import { displayDate } from '../../lib/registration';
import { reconcileDaily, reconcileAttendance } from '../actions/reports';

const dailyLabel=(value:string)=>value==='participo'?'Participó':value==='no_participo'?'No participó':value==='conflicto'?'Por conciliar':'Pendiente';
const timestamp = (value:string|Date) => new Intl.DateTimeFormat('es-CR',{timeZone:'America/Costa_Rica',dateStyle:'short',timeStyle:'short'}).format(new Date(value));
type Report = { id:string;lead:string;starts:string;ends:string;observations:string;submitted:string;attended:boolean;absent:boolean };
type Decision = {decision:AttendanceDecision;reason:string;actor:string;created:string};
export async function AttendanceReconciliation({ outingId, canResolve }: {outingId:string;canResolve:boolean}) {
  const cases = await attendanceCases(outingId);
  const daily = await dailyAttendanceCases(outingId);
  return <section className="card" id="asistencia" aria-labelledby="attendance-title"><h2 id="attendance-title">Asistencia</h2>
    <p className="muted">Revisá las diferencias entre informes finalizados. Las resoluciones conservan los informes originales. Las anteriores mantienen su alcance por salida; la revisión diaria separa participación y horas.</p>
    {!cases.length && <p>No hay diferencias de asistencia por conciliar en los informes registrados.</p>}
    <section aria-labelledby="daily-attendance-title"><h3 id="daily-attendance-title">Participación y horas por día</h3><p>Solo informes finalizados. Las horas concordantes se reconocen una vez; borradores y días sin registrar no acreditan asistencia.</p>{!daily.length&&<p>No hay evidencia diaria finalizada disponible.</p>}{daily.map(item=><div className="card" key={`${item.volunteer_id}:${item.date}`}><h4>{item.name} · {displayDate(item.date)}</h4><p>Participación: {dailyLabel(item.participation)} · Horas validadas: {item.validated_hours??'Pendientes o no aplicables'}</p>
 {item.participation_resolution_id&&!item.participation_current&&<p>La resolución de participación requiere revisión por evidencia nueva.</p>}
 {item.hours_resolution_id&&!item.hours_current&&<p>La resolución de horas requiere revisión por evidencia nueva.</p>}
 <ul>{(item.declarations as {report:string;lead:string;participation:string;hours:number|null;observation:string}[]).map(d=><li key={d.report}>{d.lead}: {dailyLabel(d.participation)} · {d.hours??'Sin horas'} h. {d.observation}</li>)}</ul>
 {canResolve&&(['participation','hours'] as const).map(dimension=><RegistryModal key={dimension} kind="daily-attendance" title={dimension==='participation'?'Conciliar participación del día':'Conciliar horas del día'} saveLabel="Guardar resolución" successMessage="Resolución diaria guardada." action={reconcileDaily.bind(null,outingId,item.volunteer_id)} wide>
 <p>{item.name} · {displayDate(item.date)}</p><input type="hidden" name="date" value={item.date}/><input type="hidden" name="dimension" value={dimension}/><input type="hidden" name="version" value={dimension==='participation'?item.participation_version:item.hours_version}/>
 <FormField name="decision" label="Decisión"><select name="decision" defaultValue=""><option value="">Seleccioná</option>{dimension==='participation'?<><option value="participo">Participó</option><option value="no_participo">No participó</option></>:<option value="hours">Validar horas declaradas</option>}<option value="pendiente">Mantener pendiente</option></select></FormField>
 {dimension==='hours'&&<FormField name="hours" label="Horas enteras declaradas"><input name="hours" type="number" min={0} max={24} step={1}/></FormField>}
 <FormField name="reason" label="Motivo"><textarea name="reason" required maxLength={4000}/></FormField>
 </RegistryModal>)}
 <details><summary>Historial de resoluciones ({item.history.length})</summary><ul>{(item.history as {id:number;dimension:string;decision:string;hours:number|null;reason:string;actor:string;created_at:string}[]).map(h=><li key={h.id}>{h.dimension} · {h.decision} {h.hours??''} · {h.reason} · {h.actor} · {timestamp(h.created_at)}</li>)}</ul></details>
 </div>)}</section>
    <ul className="attendance-cases">{cases.map(item=>{
      const reports = item.reports as Report[];
      const resolved = item.current_resolution && item.decision !== 'pendiente';
      return <li key={item.volunteer_id}><h3>{item.name}</h3>
        <p>Fechas inscritas: {(item.dates as {starts:string;ends:string}[]).map(date=>`${displayDate(date.starts)} al ${displayDate(date.ends)}`).join(' · ')}</p>
        <p><strong>{resolved ? `Conciliado: ${attendanceDecisionLabels[item.decision as AttendanceDecision]}` : item.resolution_id && !item.current_resolution ? 'Nuevos informes o evidencia modificada: requiere revisión' : 'Asistencia por conciliar'}</strong></p>
        {canResolve && <RegistryModal kind="attendance" title={item.resolution_id ? 'Revisar resolución de asistencia' : 'Revisar asistencia'} saveLabel="Guardar resolución" successMessage="Resolución de asistencia guardada." action={reconcileAttendance.bind(null,outingId,item.volunteer_id)} wide>
          <p><strong>{item.name}</strong></p>
          <input type="hidden" name="version" value={item.version} />
          <ul className="attendance-reports">{reports.map(report=><li key={report.id}>
            <strong>{report.lead}</strong><p>{report.attended && report.absent ? 'Asistencia contradictoria en el mismo informe' : report.attended ? 'Participó' : 'No participó'}</p>
            <p className="muted">Periodo del informe: {displayDate(report.starts)} al {displayDate(report.ends)} · Finalizado: {timestamp(report.submitted)}</p>
            <p className="copy">{report.observations || 'Sin observaciones en el informe.'}</p>
          </li>)}</ul>
          <FormField name="decision" label="Decisión"><select name="decision" required defaultValue=""><option value="" disabled>Seleccioná una decisión</option>
            {Object.entries(attendanceDecisionLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select></FormField>
          <FormField name="reason" label="Motivo de la resolución"><textarea name="reason" required maxLength={4000} /></FormField>
          <p className="muted">Participó suma esta salida una vez a la trayectoria. No participó no la suma. Mantener pendiente conserva el caso fuera del total hasta resolverlo.</p>
        </RegistryModal>}
        {!!item.history.length && <details><summary>Historial de resoluciones ({item.history.length})</summary>
          <ol className="attendance-history">{(item.history as Decision[]).map((entry,index)=><li key={index}>
            <strong>{attendanceDecisionLabels[entry.decision]}</strong><p>{timestamp(entry.created)} · Responsable registrado: {entry.actor}</p><p className="copy">{entry.reason}</p>
          </li>)}</ol>
        </details>}
      </li>;
    })}</ul>
  </section>;
}
