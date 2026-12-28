import {ContextDetailLink} from '../navigation-context';
import {historicalLabels,historicalRecordUrl,type HistoricalScope} from '../../../lib/historical-reading';
import type {HistoricalItem} from '../../../lib/historical-queries';
import {displayDate} from '../../../lib/registration';
export function HistoricalScopeBadge({scope}:{scope:HistoricalScope}){return <span className="pill">{scope==='reserva'?'Reserva documental':'Historia principal'}</span>;}
export function HistoricalDates({starts,ends}:{starts:string|null;ends:string|null}){return <>{starts?displayDate(starts):'Inicio no documentado'}{ends?` al ${displayDate(ends)}`:' · Fin no documentado'}</>;}
export function HistoricalTable({rows,detail=true,trajectory=false,integrated=false}:{rows:HistoricalItem[];detail?:boolean;trajectory?:boolean;integrated?:boolean}){
 return <div className="outings-scroll" role="region" tabIndex={0} aria-label={trajectory?'Inscripciones históricas de la persona':'Documentos del archivo histórico'}><table className="outings-table coordination-compact-table historical-table" data-navigation-list={trajectory?'historical-trajectory':'historical-documents'}>
 <thead><tr><th scope="col">Documento</th><th scope="col">Ámbito</th><th scope="col">Fechas documentadas</th><th scope="col">Estado histórico</th><th scope="col">{trajectory?'Responsabilidad documentada':'Persona vinculada'}</th></tr></thead>
 <tbody>{rows.map(row=><tr key={row.id} id={`archivo-${row.id}`}><th scope="row">{detail?<ContextDetailLink href={integrated?historicalRecordUrl(row.entity,row.id):`/coordinacion/archivo/${row.id}`} anchor={`archivo-${row.id}`}>{row.title}</ContextDetailLink>:row.title}<small>{historicalLabels[row.entity]} · {row.reference}</small><small>{row.unit||'Unidad no documentada'} · {row.namespace}</small></th>
 <td data-label="Ámbito"><HistoricalScopeBadge scope={row.scope}/></td><td data-label="Fechas documentadas"><HistoricalDates starts={row.starts} ends={row.ends}/></td><td data-label="Estado histórico">{row.status}</td>
 <td data-label={trajectory?'Responsabilidad documentada':'Persona vinculada'}>{trajectory?(row.leadReport?'Responsable de informe histórico':row.lead?'70 según el documento':'Sin responsabilidad de 70 documentada'):row.personId&&detail?<ContextDetailLink href={`/coordinacion/registro/${row.personId}`} anchor={`archivo-${row.id}`}>{row.personName||'Consultar ficha actual'}</ContextDetailLink>:row.personName||'Sin persona vinculada'}</td></tr>)}
 {!rows.length&&<tr><td colSpan={5}>No hay documentos que coincidan con estos criterios.</td></tr>}</tbody></table></div>;
}
