import {collectionAccessCondition} from '../../lib/authorization-sql';
import {registrationToday} from '../../lib/outing-invitations';
import {redirect} from 'next/navigation';
import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import {StatusRibbon} from '../status-ribbon';
import {uuid} from '../../lib/form-input';
import {sql} from '../../lib/db';
import type {StaffPrincipal} from '../../lib/authorization';
import {coordinationRecords} from '../../lib/coordination-record-queries';
import {coordinationRecordMatches,type CoordinationFamily,type CoordinationRecord} from '../../lib/coordination-records';
import {validFormDate} from '../../lib/form-dates.mjs';
import {outingIsEditable,displayDate} from '../../lib/registration';
import {ContextReturnLink,ContextDetailLink,NavigationResults} from './navigation-context';
import {RegistrationActions} from './registration-actions';
import {StatusFilter} from './inscripciones/status-filter';
import {OutingsTable} from './outings-table';
import {CollectionsTable,type CollectionRow} from './collections-table';
import CoordinationBreadcrumb from './breadcrumb';
const titles={convocatorias:'Convocatorias de salida',inscripciones:'Solicitudes de inscripción',informes:'Informes de salida'};
export async function UnifiedWorkspace({user,family,query}:{user:StaffPrincipal;family:CoordinationFamily;query:Record<string,unknown>}){
 if(query.vista==='historia'||query.vista==='actual'||query.tipo==='revisiones'){const params=new URLSearchParams();for(const[key,value]of Object.entries(query))if(key!=='vista'&&typeof value==='string')params.set(key,value);redirect((query.tipo==='revisiones'?'/coordinacion/archivo':'/coordinacion/'+family)+(params.size?'?'+params:''));}
 const parent=family==='convocatorias'&&query.tipo==='convocatorias';
 const result=await coordinationRecords(sql,user,family,parent?'convocatorias':'salidas');
 const title=titles[family],path='/coordinacion/'+family;
 if(!result.rows)return <><h1>{title}</h1><p role="alert">{result.error}</p></>;
 const text=(key:string)=>typeof query[key]==='string'?query[key]:'';
 const status=text('estado')||'todos',unit=text('unidad'),from=validFormDate(text('desde'))?text('desde'):'',to=validFormDate(text('hasta'))?text('hasta'):'';
 const rows=result.rows.filter(row=>coordinationRecordMatches(row,{scope:text('ambito'),relation:text('relacion'),status,unit,from,to,category:text('categoria'),search:text('buscar')})).sort((a,b)=>(b.starts||'').localeCompare(a.starts||'')||a.id.localeCompare(b.id));
 const units=[...new Set(result.rows.map(row=>row.unit).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
 const statuses=[...new Set(result.rows.map(row=>row.status))].sort((a,b)=>a.localeCompare(b,'es')).map(value=>[value,value] as const);
 const filters=new URLSearchParams();for(const[key,value]of Object.entries({estado:status,unidad:unit,desde:from,hasta:to}))if(value)filters.set(key,value);
 const general=true,scopes:string[]=[];
 const collections=family==='convocatorias'?await sql<CollectionRow[]>`
    with scoped_outings as (
      select id,request_id,title,starts,
        (status='abierta' and listed and coalesce(registration_deadline,starts) >= ${registrationToday}) as public
      from outings where ${general} or unit=any(${scopes}::text[])
    )
    select c.id,c.name,'manuales' as kind,count(o.id)::int as outings,
      count(*) filter (where o.public)::int as public_outings,
      (min(o.starts) filter (where o.public))::text as next_start
    from outing_collections c left join outing_collection_members m on m.collection_id=c.id
    left join scoped_outings o on o.id=m.outing_id
    where ${collectionAccessCondition(sql,user,true)}
    group by c.id
    union all
    select r.id,coalesce(r.outing_defaults->>'title',(array_agg(o.title order by o.starts,o.id))[1]),
      'automaticas',count(*)::int,count(*) filter (where o.public)::int,
      (min(o.starts) filter (where o.public))::text
    from scoped_outings o join requests r on r.id=o.request_id
    group by r.id having count(*) > 1`:[]; return <><ContextReturnLink/><CoordinationBreadcrumb current={title}/><h1>{title}</h1><NavigationResults revision={randomUUID()}/>
 {text('error')&&<p role="alert">{text('error')}</p>}{text('destacadaError')&&<p role="alert">{text('destacadaError')}</p>}
 {uuid(text('gestionada'))&&<StatusRibbon message="Inscripción actualizada."/>}{/^\d+$/.test(text('creadas'))&&<StatusRibbon message={`Se crearon ${text('creadas')} convocatorias.`}/>}
 <p className="muted">Registros actuales y conciliados en una sola vista. Los datos no documentados se conservan como desconocidos.</p>
 {family==='convocatorias'&&<div className="actions"><Link className="button coord-button-primary" href="/coordinacion/salidas/nueva">Agregar nueva convocatoria de salida</Link><Link className="button" href="/coordinacion/colecciones/nueva">Crear convocatoria en serie</Link></div>}
 {family==='convocatorias'&&<nav className="history-view-switch" aria-label="Tipo de registro"><Link href={path} aria-current={!parent?'page':undefined}>Salidas</Link><Link href={path+'?tipo=convocatorias'} aria-current={parent?'page':undefined}>Convocatorias madre</Link><Link href="#colecciones">Convocatorias en serie</Link></nav>}
 <section className="card" data-navigation-list-container={family==='convocatorias'?'outings':family==='inscripciones'?'requests':'reports'}>
 {family==='convocatorias'&&!parent?<OutingsTable outings={rows.map(row=>({id:row.id,title:row.title,location:row.location||row.title,unit:row.unit,starts:row.starts,ends:row.ends,status:row.status,listed:row.listed??null,category:row.category,origin:row.origin}))}/>:<>
 <StatusFilter preserveQuery={{...(text('ambito')?{ambito:text('ambito')}:{}),...(text('relacion')?{relacion:text('relacion')}:{}),...(parent?{tipo:'convocatorias'}:{}),...(text('categoria')?{categoria:text('categoria')}:{}),...(text('buscar')?{buscar:text('buscar')}:{})}} path={path} title={'Filtrar '+title.toLocaleLowerCase('es')} value={status} statuses={statuses} units={units} unit={unit} from={from} to={to}/>
 <p role="status">{rows.length} {family==='informes'?'informes':family==='inscripciones'?'solicitudes':'convocatorias'}</p>
 <div className="outings-scroll" tabIndex={0} role="region" aria-label={'Tabla de '+title.toLocaleLowerCase('es')}><table className="outings-table coordination-compact-table" data-navigation-list={family==='inscripciones'?'requests':family==='informes'?'reports':'outings'}>
 <thead><tr>{family!=='convocatorias'&&<th scope="col">{family==='informes'?'Responsable (70)':'Persona voluntaria'}</th>}<th scope="col">Convocatoria</th><th scope="col">Unidad</th><th scope="col">Fechas</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
 <tbody>{rows.map(row=>{const anchor=row.origin==='conciliado'?`archivo-${row.id}`:`${family==='inscripciones'?'inscripcion':family==='informes'?'informe':'salida'}-${row.id}`;return <tr key={row.origin+row.id} id={anchor}>
 {family!=='convocatorias'&&<th scope="row">{row.personId?<ContextDetailLink anchor={anchor} href={`/coordinacion/registro/${row.personId}`}>{row.person||'Consultar ficha'}</ContextDetailLink>:row.person||'Ficha pendiente de conciliar'}</th>}
 <td data-label="Convocatoria"><ContextDetailLink anchor={anchor} href={row.outingHref||row.href}>{row.title}</ContextDetailLink>{row.origin==='conciliado'&&<><br/><small className="muted">Procedencia conciliada</small></>}</td>
 <td data-label="Unidad">{row.unit||'Sin unidad documentada'}</td><td data-label="Fechas">{row.starts?displayDate(row.starts):'Inicio no documentado'}{row.ends?' al '+displayDate(row.ends):' · Fin no documentado'}</td>
 <td data-label="Estado"><span className="pill" data-status={row.status}>{row.status}</span></td>
 <td data-label="Acciones"><RecordAction row={row} family={family} anchor={anchor} filters={filters.toString()} error={row.id===text('inscripcion')?text('error'):undefined}/></td>
 </tr>;})}{!rows.length&&<tr><td colSpan={family==='convocatorias'?5:6}>No hay registros que coincidan con los filtros.</td></tr>}</tbody></table></div></>}
 </section>
 {family==='convocatorias'&&<section className="card" id="colecciones" data-navigation-list-container="series"><h2>Convocatorias en serie</h2><CollectionsTable collections={collections}/></section>}
 <p><Link href={`/coordinacion/archivo?tipo=${family==='convocatorias'?(parent?'convocatorias':'salidas'):family}`}>Consultar originales y casos incompletos</Link>. {result.incomplete} registros requieren completar o revisar sus relaciones y permanecen en Archivo histórico.</p>
 </>;
}
function RecordAction({row,family,anchor,filters,error}:{row:CoordinationRecord;family:CoordinationFamily;anchor:string;filters:string;error?:string}){
 const r=row.registration;
 return r?<RegistrationActions error={error} entry={r} outing={{flexible:r.flexible,first_day:r.outingStarts,last_day:r.outingEnds}} personName={row.person||undefined} canManage={outingIsEditable(r.outingStatus)} fromList filter={filters}/>:<ContextDetailLink anchor={anchor} href={row.href}>{family==='informes'?'Ver informe':'Gestionar'}</ContextDetailLink>;
}
