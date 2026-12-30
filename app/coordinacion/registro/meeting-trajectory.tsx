import type {MeetingParticipation} from '../../../lib/meeting-trajectory';
import type {MeetingQuery} from '../../../lib/meeting-types';
import {displayDate} from '../../../lib/registration';
import {ContextDetailLink} from '../navigation-context';
export function MeetingTrajectory({result}:{result:MeetingQuery<MeetingParticipation[]>}){
 return <section className="card" id="reuniones-asistidas" aria-labelledby="meeting-trajectory-title"><h2 id="meeting-trajectory-title">Reuniones asistidas</h2>
 <p className="muted">Asistencia confirmada como presente en reuniones realizadas. Se cuenta cada reunión una sola vez, por separado de salidas, cursos, días y horas de voluntariado. Las correcciones y cancelaciones se reflejan al consultar nuevamente.</p>
 {!result.data?<p role="alert">{result.error}</p>:<><p role="status"><strong>{result.data.length}</strong> {result.data.length===1?'reunión asistida':'reuniones asistidas'}</p>
 {result.data.length?<div className="outings-scroll" role="region" aria-label="Reuniones asistidas de la persona voluntaria" tabIndex={0}><table className="outings-table coordination-compact-table" data-navigation-list="meeting-participations"><thead><tr><th scope="col">Reunión</th><th scope="col">Fecha</th><th scope="col">Unidad</th><th scope="col">Lugar</th></tr></thead><tbody>{result.data.map(row=><tr key={row.id} id={`reunion-${row.id}`}><th scope="row">{row.canReadDetail?<ContextDetailLink anchor={`reunion-${row.id}`} href={`/coordinacion/reuniones/${row.id}`}>{row.title}</ContextDetailLink>:row.title}</th><td data-label="Fecha">{displayDate(row.date)}</td><td data-label="Unidad">{row.unit}</td><td data-label="Lugar">{row.place}</td></tr>)}</tbody></table></div>:<p>Todavía no hay asistencia confirmada en reuniones realizadas para esta persona.</p>}</>}
 </section>;
}
