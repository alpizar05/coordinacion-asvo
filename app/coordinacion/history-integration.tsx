import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import type {StaffPrincipal} from '../../lib/authorization';
import {sql} from '../../lib/db';
import {historicalOverview,listHistorical} from '../../lib/historical-queries';
import {historicalLabels,historicalWorkspacePaths,historicalWorkspaceCriteria,historicalUrl,type HistoricalWorkspace,type HistoricalCriteria,type HistoricalEntity} from '../../lib/historical-reading';
import {ContextReturnLink,NavigationResults,NavigationPageBoundary} from './navigation-context';
import CoordinationBreadcrumb from './breadcrumb';
import {HistoricalFilters} from './archivo/filters';
import {HistoricalTable} from './archivo/table';
import './archivo/history.css';

const titles:Record<HistoricalWorkspace,string>={convocatorias:'Convocatorias de salida',inscripciones:'Solicitudes de inscripción',informes:'Informes de salida'};
export function HistoryModeSwitch({workspace,historical=false}:{workspace:HistoricalWorkspace;historical?:boolean}){
 const path=historicalWorkspacePaths[workspace];
 return <nav className="history-view-switch" aria-label="Origen de los registros"><Link href={path+'?vista=actual'} aria-current={!historical?'page':undefined}>Actividad actual</Link><Link href={historicalUrl({},path)} aria-current={historical?'page':undefined}>Historia conciliada</Link></nav>;
}
export async function HistoricalBalance({user}:{user:StaffPrincipal}){
 const result=await historicalOverview(sql,user);
 if(!result.data)return <section className="card"><h2>Historia conciliada</h2><p role="alert">{result.error}</p></section>;
 const count=(entity:HistoricalEntity,scope:'principal'|'reserve')=>result.data.find(r=>r.entity===entity)?.[scope]??0;
 const courses=result.data.find(r=>r.entity==='inscripciones')?.completedCourses??0;
 const completed=result.data.find(r=>r.entity==='inscripciones')?.completedHistorical??0;
 const links=[
  ['Convocatorias',count('convocatorias','principal'),historicalUrl({tipo:'convocatorias'},historicalWorkspacePaths.convocatorias)],
  ['Salidas',count('salidas','principal'),historicalUrl({tipo:'salidas'},historicalWorkspacePaths.convocatorias)],
  ['Inscripciones principales',count('inscripciones','principal'),historicalUrl({ambito:'principal'},historicalWorkspacePaths.inscripciones)],
  ['Informes',count('informes','principal'),historicalUrl({},historicalWorkspacePaths.informes)],
  ['Revisiones principales',count('revisiones','principal'),historicalUrl({tipo:'revisiones',ambito:'principal'},historicalWorkspacePaths.convocatorias)],
  ['Inscripciones de reserva',count('inscripciones','reserve'),historicalUrl({ambito:'reserva'},historicalWorkspacePaths.inscripciones)],
  ['Revisiones de reserva',count('revisiones','reserve'),historicalUrl({tipo:'revisiones',ambito:'reserva'},historicalWorkspacePaths.convocatorias)],
 ] as const;
 return <section className="card" aria-labelledby="history-balance"><h2 id="history-balance">Historia conciliada</h2><ul className="history-balance">{links.map(([label,total,href])=><li key={label}><Link href={href}>{label}: <strong>{total}</strong></Link></li>)}</ul><p><strong>{completed}</strong> participaciones históricas de voluntariado completadas</p><p><strong>{courses}</strong> participaciones históricas en cursos completadas</p><p className="muted">El estado original «completada» se reconoce como participación histórica. Las participaciones vinculadas a una salida operativa se cuentan allí.</p></section>;
}
export async function HistoricalResults({user,criteria,path,integrated=true,fixedEntity}:{user:StaffPrincipal;criteria:HistoricalCriteria;path:string;integrated?:boolean;fixedEntity?:HistoricalEntity}){
 const result=await listHistorical(sql,user,criteria,integrated?'management':'original');
 return <><HistoricalFilters criteria={criteria} path={path} fixedEntity={fixedEntity}/>
 <nav className="registration-active-filters" aria-label="Filtros activos históricos">{(['categoria','buscar','ambito','desde','hasta'] as const).filter(k=>criteria[k]).map(k=><Link key={k} scroll={false} className="active-filter-chip" aria-label={`Quitar filtro: ${k}`} href={historicalUrl({...criteria,[k]:'',pagina:1},path)}><span className="active-filter-chip-content">{k}: {criteria[k]} <span aria-hidden="true">×</span></span></Link>)}</nav>
 {(criteria.desde||criteria.hasta)&&<p className="muted">Los documentos sin fechas documentadas no coinciden con el periodo seleccionado.</p>}
 {!result.data?<p role="alert">{result.error}</p>:<><NavigationPageBoundary page={result.data.page}/><NavigationResults revision={randomUUID()}/><p role="status">{result.data.total} {result.data.total===1?'registro':'registros'} · {result.data.principal} {result.data.principal===1?'principal':'principales'} · {result.data.reserve} de reserva</p>{result.data.criteria.tipo==='inscripciones'&&<p><strong>{result.data.completedHistorical}</strong> participaciones históricas de voluntariado completadas y <strong>{result.data.completedCourses??0}</strong> participaciones históricas en cursos completadas en estos resultados</p>}<HistoricalTable rows={result.data.items} integrated={integrated}/>
 {result.data.total>25&&<nav className="volunteer-pagination" aria-label="Páginas de registros históricos">{result.data.page>1&&<Link scroll={false} href={historicalUrl({...criteria,pagina:result.data.page-1},path)}>Anterior</Link>}<span>Página {result.data.page} de {Math.ceil(result.data.total/25)}</span>{result.data.page*25<result.data.total&&<Link scroll={false} href={historicalUrl({...criteria,pagina:result.data.page+1},path)}>Siguiente</Link>}</nav>}</>}
 </>;
}
export function HistoricalWorkspacePage({user,workspace,query}:{user:StaffPrincipal;workspace:HistoricalWorkspace;query:Record<string,unknown>}){
 const criteria=historicalWorkspaceCriteria(workspace,query),path=historicalWorkspacePaths[workspace];
 return <><ContextReturnLink/><CoordinationBreadcrumb current={titles[workspace]}/><h1>{titles[workspace]}</h1><HistoryModeSwitch workspace={workspace} historical/>
 <p className="muted">Lote conciliado con gestión versionada. Los originales se conservan; los campos desconocidos permanecen sin completar hasta una decisión explícita.</p>
 <section className="card"><h2>{historicalLabels[criteria.tipo||'salidas']}</h2>{workspace==='convocatorias'&&<nav className="history-view-switch" aria-label="Registros históricos de convocatorias">{(['salidas','convocatorias','revisiones'] as const).map(tipo=><Link key={tipo} aria-current={criteria.tipo===tipo?'page':undefined} href={historicalUrl({...criteria,tipo,pagina:1,relacion:''},path)}>{historicalLabels[tipo]}</Link>)}</nav>}
 <HistoricalResults user={user} criteria={criteria} path={path} fixedEntity={criteria.tipo||undefined}/></section><details className="card"><summary>Balance del lote conciliado</summary><HistoricalBalance user={user}/></details></>;
}
