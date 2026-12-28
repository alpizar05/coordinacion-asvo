import {ContextStateLink,NavigationPageBoundary} from '../navigation-context';
import type {HistoricalPage} from '../../../lib/historical-queries';
import {HistoricalTable} from '../archivo/table';
import '../archivo/history.css';
export function HistoricalTrajectory({result,canReadArchive,personId}:{result:{data?:HistoricalPage;error?:string};canReadArchive:boolean;personId:string}){
 return <section className="card" id="historia-documental" aria-labelledby="historical-trajectory-title"><h2 id="historical-trajectory-title">Trayectoria histórica documentada</h2><p className="muted">Inscripciones del archivo principal y de la reserva vinculadas por identificación exacta. Se muestran aparte: no se suman a salidas con asistencia acreditada, días, horas ni informes pendientes actuales.</p>
 {!result.data?<p role="alert">{result.error}</p>:<><NavigationPageBoundary page={result.data.page} parameter="archivoPagina"/><p role="status">{result.data.total} {result.data.total===1?'inscripción histórica':'inscripciones históricas'} · {result.data.principal} {result.data.principal===1?'principal':'principales'} · {result.data.reserve} de reserva</p><HistoricalTable rows={result.data.items} detail={canReadArchive} trajectory integrated/>
 {result.data.total>25&&<nav className="volunteer-pagination" aria-label="Páginas de la trayectoria histórica">{result.data.page>1&&<ContextStateLink scroll={false} href={`/coordinacion/registro/${personId}?seccion=participations&archivoPagina=${result.data.page-1}`}>Anterior</ContextStateLink>}<span>Página {result.data.page} de {Math.ceil(result.data.total/25)}</span>{result.data.page*25<result.data.total&&<ContextStateLink scroll={false} href={`/coordinacion/registro/${personId}?seccion=participations&archivoPagina=${result.data.page+1}`}>Siguiente</ContextStateLink>}</nav>}</>}
 </section>;
}
