import {readHistoricalActivityGroup} from '../../lib/historical-activity-groups';
import {GroupedActivityView} from './grouped-activity-view';
import {activityCategoryLabel} from '../../lib/activity-category';
import {notFound} from 'next/navigation';
import type {StaffPrincipal} from '../../lib/authorization';
import {allows} from '../../lib/authorization';
import {sql} from '../../lib/db';
import {historicalDocument} from '../../lib/historical-queries';
import {getHistoricalManagement} from '../../lib/historical-management';
import {HistoricalManagement} from './historical-management';
import {historicalCriteria,historicalId,historicalRecordUrl,historicalUrl,type HistoricalEntity} from '../../lib/historical-reading';
import {ContextDetailLink,ContextReturnLink} from './navigation-context';
import CoordinationBreadcrumb from './breadcrumb';
import {HistoricalDates,HistoricalScopeBadge} from './archivo/table';
import {HistoricalResults} from './history-integration';
import './archivo/history.css';

const labels:Record<HistoricalEntity,string>={convocatorias:'Convocatoria',salidas:'Salida',inscripciones:'Inscripción',informes:'Informe',revisiones:'Revisión histórica'};
function list(entity:HistoricalEntity){return entity==='inscripciones'?historicalUrl({},'/coordinacion/inscripciones'):entity==='informes'?historicalUrl({},'/coordinacion/informes'):historicalUrl({tipo:entity},'/coordinacion/convocatorias');}
export async function HistoricalRecordView({user,id,entity,query={}}:{user:StaffPrincipal|null;id:string;entity:HistoricalEntity;query?:Record<string,unknown>}){
 if(!user||!allows(user,'history.read')||!historicalId(id))notFound();
 const grouped=['salidas','convocatorias'].includes(entity)?await readHistoricalActivityGroup(sql,user,id):null;
 if(grouped)return <GroupedActivityView data={grouped} entity={entity==='convocatorias'?'convocatorias':'salidas'}/>;
 const result=await historicalDocument(sql,user,id,'management');
 if(result.data===null||(result.data&&result.data.record.entity!==entity))notFound();
 if(!result.data)return <><ContextReturnLink/><h1>{labels[entity]}</h1><p role="alert">{result.error}</p></>;
 const management=!result.data.record.operationalOutingId&&['convocatorias','salidas','inscripciones'].includes(entity)?await getHistoricalManagement(sql,user,id):null;
 const d=result.data,path=historicalRecordUrl(entity,id),criteria=historicalCriteria({...query,relacion:id});
 return <><ContextReturnLink/><CoordinationBreadcrumb current={labels[entity]} parent={{href:list(entity),label:entity==='inscripciones'?'Solicitudes de inscripción':entity==='informes'?'Informes de salida':'Convocatorias de salida'}}/>
 <header className="card"><HistoricalScopeBadge scope={d.record.scope}/><h1>{d.record.title}</h1>{d.record.category&&<p>Categoría: <strong>{activityCategoryLabel(d.record.category)}</strong></p>}<p>{labels[entity]} · {d.record.reference}</p><p className="note">Los originales conciliados se conservan. Cada cambio de gestión requiere motivo y queda auditado; los desconocidos no se completan automáticamente. Este registro no acredita asistencia.{d.record.scope==='reserva'?' Reserva documental: no tiene una salida inventada.':''}</p><p><HistoricalDates starts={d.record.starts} ends={d.record.ends}/></p><p>{d.record.operationalOutingId?'Estado en salida vinculada':d.record.managementVersion!=='0'?'Estado actual':'Estado documentado'}: {d.record.status}</p>
 {d.record.courseCompleted&&<p className="note">Curso histórico completado según el estado original. Se conserva como formación, separado del voluntariado; no acredita asistencia certificada ni un diploma.</p>}
 {d.record.historicalCompleted&&<p className="note">Participación histórica completada según el estado original. Se contabiliza una sola vez, conservando el documento conciliado.</p>}
 {d.record.personId&&<p>{entity==='informes'?'Responsable (70) vinculado':'Persona vinculada'}: <ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/registro/${d.record.personId}?seccion=participations`}>{d.record.personName||'Consultar ficha actual'}</ContextDetailLink></p>}
 </header>
 {d.record.associatedOutingId&&<section className="card"><h2>Salida vinculada</h2><p>Asociación de gestión autorizada. Se conservan las fechas, los estados individuales y los originales conciliados; el vínculo no crea otra participación ni acredita asistencia nueva.</p><ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/salidas/${d.record.associatedOutingId}`}>Consultar salida vinculada</ContextDetailLink></section>}
 {d.record.operationalOutingId&&<section className="card"><h2>Inscripción vinculada a una salida</h2><p>El documento original se conserva. La participación se cuenta una sola vez en la salida operativa.</p><ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/salidas/${d.record.operationalOutingId}?seccion=inscripciones`}>Gestionar inscripción en su salida</ContextDetailLink></section>}
 {management&&(management.data?<HistoricalManagement view={management.data}/>:<p role="alert">{management.error}</p>)}
 <section className="card" id={`archivo-${id}`} data-navigation-item><h2>Relaciones conciliadas</h2>{d.parents.length?<ul>{d.parents.map(p=><li key={p.id}><ContextDetailLink anchor={`archivo-${id}`} href={historicalRecordUrl(p.entity,p.id)}>{labels[p.entity]} · {p.reference} · {p.title}</ContextDetailLink></li>)}</ul>:<p>{d.record.associatedOutingId?'La salida vinculada se muestra arriba; el lote original no se modifica.':d.record.scope==='reserva'?'Sin salida asociada; se conserva como documento de reserva.':'Sin documento padre asociado.'}</p>}<p className="muted">Estas relaciones provienen del lote. Compartir lugar o fechas no crea una serie.</p></section>
 <section className="card"><h2>Lugares asignados</h2>{d.places.length?<ul>{d.places.map(p=><li key={p.id}><ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/lugares/${p.id}`}>{p.path.join(' › ')||'Consultar lugar vinculado'}</ContextDetailLink></li>)}</ul>:<p>Lugar no documentado o sin ficha vinculada. No se deducen destinos de hospedajes o relatos.</p>}</section>
 {d.children>0&&<section className="card"><h2>Salidas, inscripciones, informes y revisiones relacionados</h2><HistoricalResults user={user} criteria={criteria} path={path}/></section>}
 <details className="card"><summary>Original conciliado y procedencia</summary><p><ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/archivo/${id}`}>Consultar original en Archivo histórico</ContextDetailLink></p><dl className="historical-fields">{d.originals.map(f=><div key={f.key}><dt>{f.key.replaceAll('_',' ')}</dt><dd>{f.value}{f.knowledge==='desconocido'&&<small>Desconocido histórico.</small>}</dd></div>)}</dl></details>
 </>;
}
