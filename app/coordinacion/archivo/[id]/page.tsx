import Link from 'next/link';
import {notFound} from 'next/navigation';
import {staff,allows} from '../../../../lib/auth';
import {sql} from '../../../../lib/db';
import {historicalDocument} from '../../../../lib/historical-queries';
import {historicalId,historicalLabels,historicalUrl} from '../../../../lib/historical-reading';
import {ContextDetailLink,ContextReturnLink} from '../../navigation-context';
import CoordinationBreadcrumb from '../../breadcrumb';
import {HistoricalDates,HistoricalScopeBadge} from '../table';
import '../history.css';
export const metadata={title:'Documento histórico | ASVO'};
export default async function HistoricalDetail({params}:{params:Promise<{id:string}>}){
 const user=await staff(),{id}=await params;if(!allows(user,'history.read')||!historicalId(id))notFound();const result=await historicalDocument(sql,user,id);if(result.data===null)notFound();
 return <><ContextReturnLink/><CoordinationBreadcrumb current="Documento histórico" parent={{href:'/coordinacion/archivo',label:'Archivo histórico'}}/>
 {!result.data?<section className="card"><h1>Documento histórico</h1><p role="alert">{result.error}</p></section>:<><header className="card"><HistoricalScopeBadge scope={result.data.record.scope}/><h1>{result.data.record.title}</h1><p>{historicalLabels[result.data.record.entity]} · {result.data.record.reference}</p><p className="muted">{result.data.record.namespace} · Solo lectura</p><p className="note">Documento histórico: su estado no acredita asistencia ni crea una salida operativa.{result.data.record.scope==='reserva'?' Se conserva en reserva; no tiene una salida inventada.':''}</p><p><HistoricalDates starts={result.data.record.starts} ends={result.data.record.ends}/></p><p>Estado documentado: {result.data.record.status}</p>
 {result.data.record.personId&&<p>Ficha actual: <ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/registro/${result.data.record.personId}`}>{result.data.record.personName||'Consultar persona vinculada'}</ContextDetailLink></p>}</header>
 <section className="card" id={`archivo-${id}`} data-navigation-item><h2>Relaciones documentadas</h2>{result.data.parents.length?<ul>{result.data.parents.map(p=><li key={p.id}><ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/archivo/${p.id}`}>{historicalLabels[p.entity]} · {p.reference} · {p.title}</ContextDetailLink></li>)}</ul>:<p>Sin documento padre asociado.</p>}{result.data.children>0&&<Link href={historicalUrl({relacion:id})}>Consultar {result.data.children} {result.data.children===1?'documento relacionado':'documentos relacionados'}</Link>}</section>
 <section className="card"><h2>Lugares vinculados</h2>{result.data.places.length?<ul>{result.data.places.map(p=><li key={p.id}><ContextDetailLink anchor={`archivo-${id}`} href={`/coordinacion/lugares/${p.id}`}>{p.path.join(' › ')||'Consultar ficha de lugar'}</ContextDetailLink></li>)}</ul>:<p>Sin vínculo de lugar registrado para este documento. No se deducen destinos de menciones narrativas.</p>}<p className="muted">La ruta corresponde a la instantánea histórica del vínculo; la ficha actual puede haber cambiado.</p></section>
 <section className="card"><h2>Datos documentados y procedencia</h2><p className="muted">Se conservan los literales originales y los desconocidos. Los contactos históricos de terceros no se reproducen en esta vista.</p><dl className="historical-fields">{result.data.originals.map(f=><div key={f.key}><dt>{f.key.replaceAll('_',' ')}</dt><dd>{f.value}{f.knowledge==='desconocido'&&<small>Desconocido histórico.</small>}</dd></div>)}</dl></section></>}
 </>;
}
