import {randomUUID} from 'node:crypto';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {staff,allows} from '../../../lib/auth';
import {sql} from '../../../lib/db';
import {listMeetings,meetingUnits} from '../../../lib/meeting-queries';
import {meetingsUrl,meetingModalityLabels,meetingStatusLabels} from '../../../lib/meeting-presentation';
import {displayDate} from '../../../lib/registration';
import CoordinationBreadcrumb from '../breadcrumb';
import {ContextDetailLink,NavigationPageBoundary,NavigationResults} from '../navigation-context';
import {MeetingEditor} from './editor';
import {MeetingFilters} from './filters';
import {MeetingRowMenu} from './row-menu';
import './meetings.css';
export default async function Meetings({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await staff();if(!allows(user,'operations.read'))notFound();const p=await searchParams;const text=(key:string)=>typeof p[key]==='string'?p[key].slice(0,150):'';const criteria={buscar:text('buscar'),unidad:text('unidad'),desde:text('desde'),hasta:text('hasta'),estado:text('estado')};const requested=Number(text('pagina')||1);const page=Number.isSafeInteger(requested)&&requested>0&&requested<=100000?requested:1;
 const[units,result]=await Promise.all([meetingUnits(sql,user),listMeetings(sql,user,{query:criteria.buscar,unit:criteria.unidad,from:criteria.desde,until:criteria.hasta,status:criteria.estado,page})]);
 return <><CoordinationBreadcrumb current="Reuniones"/><header className="meeting-heading"><h1>Reuniones</h1>{units.data&&<MeetingEditor units={units.data}/>}</header><p>Gestioná reuniones y participantes previstos. Seleccionar una persona no confirma asistencia.</p>
 <section className="card"><h2>Registro de reuniones</h2>{units.data?<MeetingFilters criteria={criteria} units={units.data}/>:<p role="alert">{units.error}</p>}
 {!result.data?<p role="alert">{result.error}</p>:<><NavigationPageBoundary page={result.data.page}/><NavigationResults revision={randomUUID()}/><p role="status">{result.data.total} {result.data.total===1?'reunión':'reuniones'}</p><div className="outings-scroll"><table className="outings-table coordination-compact-table compact-meetings" data-navigation-list="meetings"><thead><tr><th scope="col">Reunión</th><th scope="col">Fecha</th><th scope="col">Unidad</th><th scope="col">Lugar y modalidad</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead><tbody>{result.data.items.map(row=><tr key={row.id} id={`reunion-${row.id}`}><th scope="row"><ContextDetailLink href={`/coordinacion/reuniones/${row.id}`} anchor={`reunion-${row.id}`}>{row.title}</ContextDetailLink></th><td data-label="Fecha">{displayDate(row.date)}</td><td data-label="Unidad">{row.unit}</td><td data-label="Lugar y modalidad">{row.placeSnapshot?.map(p=>p.name).join(' › ')||row.placeText||'Sin lugar físico'}<p className="muted">{meetingModalityLabels[row.modality]}</p></td><td data-label="Estado">{meetingStatusLabels[row.status]}</td><td><MeetingRowMenu id={row.id} title={row.title} status={row.status}/></td></tr>)}{!result.data.items.length&&<tr><td colSpan={6}>No hay reuniones que coincidan con estos criterios.</td></tr>}</tbody></table></div>{result.data.total>25&&<nav className="volunteer-pagination" aria-label="Páginas de reuniones">{result.data.page>1&&<Link scroll={false} href={meetingsUrl({...criteria,pagina:result.data.page-1})}>Anterior</Link>}<span>Página {result.data.page} de {Math.ceil(result.data.total/25)}</span>{result.data.page*25<result.data.total&&<Link scroll={false} href={meetingsUrl({...criteria,pagina:result.data.page+1})}>Siguiente</Link>}</nav>}</>}
 </section></>;
}
