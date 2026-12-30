import Link from 'next/link';
import {notFound} from 'next/navigation';
import {staff,allows} from '../../../../lib/auth';
import {sql} from '../../../../lib/db';
import {meetingDetail,meetingHistory,meetingUnits} from '../../../../lib/meeting-queries';
import {meetingStatusLabels,meetingModalityLabels} from '../../../../lib/meeting-presentation';
import {meetingUuid} from '../../../../lib/meeting-validation';
import {displayDate} from '../../../../lib/registration';
import {ContextDetailLink,ContextReturnLink} from '../../navigation-context';
import CoordinationBreadcrumb from '../../breadcrumb';
import {MeetingEditor} from '../editor';
import {MeetingAttendance} from '../attendance';
import '../meetings.css';
export default async function Meeting({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{editar?:string}>}){
 const user=await staff();if(!allows(user,'operations.read'))notFound();const{id}=await params;if(!meetingUuid(id))notFound();const result=await meetingDetail(sql,user,id);
 if(!result.data)return <><CoordinationBreadcrumb current="Reuniones"/><Link href="/coordinacion/reuniones">Volver a reuniones</Link><p role="alert">{result.error}</p></>;
 const row=result.data,[history,units,query]=await Promise.all([meetingHistory(sql,user,id),meetingUnits(sql,user),searchParams]);const profileAccess=allows(user,'volunteers.read'),placeAccess=allows(user,'places.read');
 return <><ContextReturnLink/><CoordinationBreadcrumb current={row.title} parent={{href:'/coordinacion/reuniones',label:'Reuniones'}}/><header className="meeting-heading" id={`reunion-${id}`}><h1>{row.title}</h1>{units.data&&<MeetingEditor initial={row} units={units.data} initialOpen={query.editar==='1'}/>}</header>
 <section className="card"><h2>Datos de la reunión</h2><dl className="meeting-facts"><div><dt>Estado</dt><dd>{meetingStatusLabels[row.status]}</dd></div><div><dt>Fecha</dt><dd>{displayDate(row.date)}</dd></div><div><dt>Unidad responsable</dt><dd>{row.unit}</dd></div><div><dt>Modalidad</dt><dd>{meetingModalityLabels[row.modality]}</dd></div><div><dt>Lugar</dt><dd>{row.placeSnapshot?.map(p=>p.name).join(' › ')||row.placeText||'Sin lugar físico'}{placeAccess&&row.placeId&&<p><ContextDetailLink href={`/coordinacion/lugares/${row.placeId}`} anchor={`reunion-${id}`}>Consultar ficha del lugar</ContextDetailLink></p>}</dd></div><div><dt>Objetivo</dt><dd>{row.objective||'Sin registrar'}</dd></div><div><dt>Acuerdos</dt><dd>{row.agreements||'Sin registrar'}</dd></div></dl>{row.virtualUrl&&<details><summary>Enlace restringido de la reunión</summary><p>Uso exclusivo del equipo autorizado. No compartir fuera de la reunión.</p><a href={row.virtualUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Abrir reunión virtual</a></details>}</section>
 <MeetingAttendance meeting={{id:row.id,title:row.title,date:row.date,status:row.status,version:row.version,participants:row.participants}}/>
 <section className="card"><h2>Participantes</h2><p>La selección es una previsión. La participación es acreditable solo si la reunión está realizada y la persona figura presente.</p><ul className="meeting-people" data-navigation-list="meeting-participants">{row.participants.map(p=><li key={p.volunteerId} id={`persona-${p.volunteerId}`}>{profileAccess?<ContextDetailLink href={`/coordinacion/registro/${p.volunteerId}`} anchor={`persona-${p.volunteerId}`}>{p.name}</ContextDetailLink>:<strong>{p.name}</strong>}<span>{{pendiente:'Pendiente de asistencia',presente:'Asistencia registrada',ausente:'Ausencia registrada'}[p.attendance]}</span></li>)}</ul>{!row.participants.length&&<p>No hay participantes previstos.</p>}</section>
 <section className="card"><h2>Historial</h2><p>Últimos 100 cambios. No se muestran acuerdos ni enlaces privados en la auditoría.</p>{history.data?<ol>{history.data.map((event,i)=><li key={i}>{({created:'Creación',updated:'Actualización',corrected:'Corrección de datos',participants:'Participantes',attendance:'Asistencia',realized:'Realización',cancelled:'Cancelación'}[event.operation]||'Actualización')} · versión {event.afterVersion}<p>{new Intl.DateTimeFormat('es-CR',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Costa_Rica'}).format(event.happenedAt)} · {event.actor}</p>{event.reason&&<p>{event.reason}</p>}</li>)}</ol>:<p role="alert">{history.error}</p>}</section></>;
}
