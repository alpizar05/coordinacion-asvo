import {randomUUID} from 'node:crypto';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {staff,allows} from '../../../lib/auth';
import {sql} from '../../../lib/db';
import {listHistorical} from '../../../lib/historical-queries';
import {historicalCriteria,historicalUrl} from '../../../lib/historical-reading';
import {NavigationPageBoundary,NavigationResults} from '../navigation-context';
import CoordinationBreadcrumb from '../breadcrumb';
import {HistoricalFilters} from './filters';
import {HistoricalTable} from './table';
import './history.css';
export const metadata={title:'Archivo histórico | ASVO'};
export default async function HistoricalArchive({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await staff();if(!allows(user,'history.read'))notFound();const criteria=historicalCriteria(await searchParams),result=await listHistorical(sql,user,criteria);
 return <><CoordinationBreadcrumb current="Archivo histórico"/><h1>Archivo histórico</h1><p className="note">Originales de la migración y casos pendientes de completar o vincular. La gestión de los registros conciliados está en Convocatorias, Solicitudes e Informes. Consultar el original aquí no crea otra participación ni modifica las estadísticas.</p>
 <nav className="actions" aria-label="Gestión de los registros conciliados"><Link href="/coordinacion/convocatorias">Convocatorias y salidas</Link><Link href="/coordinacion/inscripciones">Solicitudes de inscripción</Link><Link href="/coordinacion/informes">Informes de salida</Link></nav><section className="card"><h2>Originales y antecedentes documentales</h2><HistoricalFilters criteria={criteria}/>
 <nav className="registration-active-filters" aria-label="Filtros activos del archivo">{(['buscar','tipo','ambito','desde','hasta'] as const).filter(k=>criteria[k]).map(k=><Link key={k} scroll={false} className="active-filter-chip" aria-label={`Quitar filtro: ${k}`} href={historicalUrl({...criteria,[k]:'',pagina:1})}><span className="active-filter-chip-content">{k}: {criteria[k]} <span aria-hidden="true">×</span></span></Link>)}</nav>
 {criteria.relacion&&<p>Documentos relacionados con <Link href={`/coordinacion/archivo/${criteria.relacion}`}>el documento de origen</Link>. <Link href={historicalUrl({...criteria,relacion:'',pagina:1})}>Quitar esta relación</Link></p>}
 {(criteria.desde||criteria.hasta)&&<p className="muted">El periodo compara las fechas documentadas del registro. Los documentos sin esas fechas no coinciden con este filtro.</p>}
 {!result.data?<p role="alert">{result.error}</p>:<><NavigationPageBoundary page={result.data.page}/><NavigationResults revision={randomUUID()}/><p role="status">{result.data.total} documentos · {result.data.principal} principales · {result.data.reserve} de reserva</p>
 <HistoricalTable rows={result.data.items}/>{result.data.total>25&&<nav className="volunteer-pagination" aria-label="Páginas del archivo histórico">{result.data.page>1&&<Link scroll={false} href={historicalUrl({...criteria,pagina:result.data.page-1})}>Anterior</Link>}<span>Página {result.data.page} de {Math.ceil(result.data.total/25)}</span>{result.data.page*25<result.data.total&&<Link scroll={false} href={historicalUrl({...criteria,pagina:result.data.page+1})}>Siguiente</Link>}</nav>}</>}
 </section></>;
}
