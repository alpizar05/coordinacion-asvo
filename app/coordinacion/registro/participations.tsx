import {dailyParticipationMetrics} from '../../../lib/daily-participation-metrics';
import {activityCategoryLabel} from '../../../lib/activity-category';
import { NavigationResults } from '../navigation-context';
import { randomUUID } from 'node:crypto';
import { ContextDetailLink } from '../navigation-context';
import { participationResult, participationSummary, type ParticipationRow } from '../../../lib/volunteer-participation';
import { displayDate } from '../../../lib/registration';
import { statusLabels } from '../registration-statuses';
import { RegistrationActions } from '../registration-actions';

export function Participations({ rows, canManage, name, historicalCompleted, historicalCourses }: { rows:ParticipationRow[]; canManage:boolean; name:string; historicalCompleted?:number|null; historicalCourses?:number|null }) {
  const summary = participationSummary(rows);
  const historicalTotal=historicalCompleted==null?historicalCompleted:historicalCompleted+new Set(rows.filter(r=>r.category!=='curso'&&r.historical_participation==='completada').map(r=>r.id)).size;
  const dailySummary=dailyParticipationMetrics(rows);
  return <><NavigationResults revision={randomUUID()}/><section className="card" id="participaciones" aria-labelledby="participation-title">
    <h2 id="participation-title">Trayectoria y participaciones</h2>
    <dl className="volunteer-trajectory-summary">
      {historicalCourses!==undefined&&<div><dt>Participaciones históricas en cursos completadas</dt><dd>{historicalCourses??'No disponible'}</dd></div>}{historicalCompleted!==undefined&&<div><dt>Participaciones históricas completadas</dt><dd>{historicalTotal??'No disponible'}</dd></div>}
      <div><dt>Salidas con participación confirmada</dt><dd>{summary.attended}</dd></div>
      <div><dt>Días-persona de voluntariado acreditados</dt><dd>{dailySummary.daysPerson}</dd></div>
      <div><dt>Días calendario únicos acreditados</dt><dd>{dailySummary.calendarDays}</dd></div>
      <div><dt>Horas de voluntariado validadas{dailySummary.pendingHoursDays||dailySummary.withoutDailyOutings||dailySummary.unclassifiedDays||(historicalTotal??0)>0?' · total parcial':''}</dt><dd>{dailySummary.hours}</dd></div>
      <div><dt>Días con participación pendiente de conciliación</dt><dd>{dailySummary.pendingParticipationDays}</dd></div>
      <div><dt>Registros diarios con horas pendientes o posible superposición</dt><dd>{dailySummary.pendingHoursDays}</dd></div>
      <div><dt>Salidas con informe finalizado como 70</dt><dd>{summary.lead}</dd></div>
      <div><dt>Informes pendientes como 70</dt><dd>{summary.pending}</dd></div>
      <div><dt>Última salida con participación confirmada</dt><dd>{summary.last ? <>{canManage ? <ContextDetailLink anchor={`participacion-${summary.last.id}`} href={`/coordinacion/salidas/${summary.last.outing_id}`}>{summary.last.title}</ContextDetailLink> : summary.last.title}
        <small>Fechas publicadas: {displayDate(summary.last.outing_start)} al {displayDate(summary.last.outing_end)}</small></> : 'Sin participación acreditada todavía'}</dd></div>
    </dl>
    <p className="muted">En la actividad operativa, cada salida se cuenta una sola vez. La asistencia proviene de informes finalizados; una inscripción, un cupo confirmado o un borrador no acreditan participación. Las fechas inscritas no representan días u horas reales trabajadas.</p>
    <p className="muted">Días y horas provienen únicamente del desglose diario de voluntariado acreditado. Un día-persona corresponde a una persona, salida y fecha; los días calendario únicos no se repiten entre salidas. Los cursos y los datos sin categoría de actividad no se suman a estas métricas.</p>
    {(historicalCompleted!==undefined||historicalCourses!==undefined)&&<p className="muted">Las participaciones históricas conservan su reconocimiento; sus días y horas no documentados permanecen desconocidos y no se estiman a partir de fechas.</p>}
    {!!dailySummary.withoutDailyOutings&&<p className="muted">{dailySummary.withoutDailyOutings} salidas registradas sin desglose diario disponible. El total de horas no representa toda la trayectoria.</p>}
    {!!dailySummary.unclassifiedDays&&<p className="note">{dailySummary.unclassifiedDays} registros diarios sin categoría de actividad documentada, excluidos del acumulado de voluntariado.</p>}
    {!!dailySummary.overlapDates&&<p className="note">Hay {dailySummary.overlapDates} fechas con participación en varias salidas: sus horas no se suman al acumulado consolidado hasta revisar la posible superposición. No se presume que fueron el mismo trabajo ni se elige una duración automáticamente.</p>}
    {summary.conflicts > 0 && <p className="note">Hay {summary.conflicts} {summary.conflicts === 1 ? 'salida con asistencia por conciliar' : 'salidas con asistencia por conciliar'}. Los informes finalizados discrepan; estas salidas no se suman a la participación confirmada.</p>}
    {rows.length ? <div className="outings-scroll" role="region" aria-label="Participaciones de la persona voluntaria" tabIndex={0}>
      <table className="outings-table coordination-compact-table volunteer-participations" data-navigation-list="participations" role="table">
        <thead><tr><th scope="col">Salida</th><th scope="col">Fechas inscritas</th><th scope="col">Inscripción</th><th scope="col">Participación real</th><th scope="col">Días y horas</th><th scope="col">Responsabilidad</th>{canManage && <th scope="col">Acciones</th>}</tr></thead>
        <tbody>{rows.map(row => <tr id={`participacion-${row.id}`} key={row.id}>
          <th scope="row">{canManage ? <ContextDetailLink anchor={`participacion-${row.id}`} href={`/coordinacion/salidas/${row.outing_id}`}>{row.title}</ContextDetailLink> : row.title}{row.category&&<small>{activityCategoryLabel(row.category)}</small>}<small className="trajectory-unit">{row.unit}</small></th>
          <td data-label="Fechas inscritas">{displayDate(row.starts)} al {displayDate(row.ends)}</td>
          <td data-label="Inscripción"><span className="pill" data-status={row.status}>{statusLabels.get(row.status) || row.status}</span></td>
          <td data-label="Participación real">{participationResult(row)}{row.resolution_stale && <small className="trajectory-unit">La resolución anterior requiere revisión.</small>}{row.attended && row.absent && canManage && <small className="trajectory-unit"><ContextDetailLink anchor={`participacion-${row.id}`} href={`/coordinacion/salidas/${row.outing_id}?pestana=herramientas#asistencia`}>Revisar asistencia</ContextDetailLink></small>}</td>
          <td data-label="Días y horas">{row.daily?.length?<details><summary>Consultar desglose diario ({row.daily.length})</summary><ul>{row.daily.map(day=><li key={day.date}>{displayDate(day.date)} · {day.participation==='participo'?'Participó':day.participation==='no_participo'?'No participó':'Por conciliar'} · {day.validatedHours===null?'Horas pendientes o no aplicables':`${day.validatedHours} h validadas en la salida`}{day.overlapping&&' · Posible superposición: excluidas del acumulado'}{row.category!=='voluntariado'&&' · Fuera del acumulado de voluntariado'}{(!row.attended||row.absent)&&' · Participación de la salida pendiente/no acreditada'}</li>)}</ul>{canManage&&<ContextDetailLink anchor={`participacion-${row.id}`} href={`/coordinacion/salidas/${row.outing_id}?pestana=herramientas#asistencia`}>Consultar evidencia y conciliación</ContextDetailLink>}</details>:'Sin desglose diario documentado'}</td>
          <td data-label="Responsabilidad">{row.lead_report ? '70 · Informe finalizado' : row.assigned70 ? '70 asignado' : 'Integrante'}{row.pending_report && <small className="trajectory-unit">Informe pendiente</small>}</td>
          {canManage && <td data-label="Acciones"><RegistrationActions personName={name} canManage={false} entry={{id:row.id,version:'',status:row.status,identification:'',starts:row.starts,ends:row.ends}}
            outing={{flexible:row.flexible,first_day:row.outing_start,last_day:row.outing_end}} /></td>}
        </tr>)}</tbody>
      </table>
    </div> : <p>Todavía no hay inscripciones o participaciones de salidas registradas para esta persona.</p>}
    <p className="muted">Se muestra la trayectoria disponible en la plataforma. La ausencia de registros no significa que la persona no haya participado anteriormente en ASVO.</p>
  </section></>;
}
