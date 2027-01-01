'use client';
import {activityCategories,activityCategoryLabel} from '../../lib/activity-category';

import { compactParticipationDates } from '../../lib/participation-dates';


import { ContextDetailLink, NavigationResults, useTableCriteria } from './navigation-context';
import { ActiveFilters } from './active-filters';
import { TableFilters } from './table-filters';


export type OutingRow = {
  category?:string|null;id: string; title: string; location: string; unit: string|null;
  starts: string; ends: string; status: string; listed: boolean;
};

type DisplayOutingRow=Omit<OutingRow,'starts'|'ends'|'listed'>&{starts:string|null;ends:string|null;listed:boolean|null;origin?:'operativo'|'conciliado'};

const columns = [
  ['title','Convocatoria'], ['location','Lugar'], ['unit','Unidad'], ['starts','Inicio'],
  ['ends','Fin'], ['status','Estado'], ['listed','Visibilidad'],
] as const;

type Column = typeof columns[number][0];
const collator = new Intl.Collator('es-CR', { sensitivity: 'base', numeric: true });
const visibility = (listed: boolean|null) => listed===null?'Sin visibilidad documentada':listed ? 'Pública' : 'Privada por enlace';
const date = (value: string|null) => value?value.split('-').reverse().join('/'):'Sin fecha documentada';
const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function OutingsTable({ outings }: { outings: DisplayOutingRow[] }) {
  const criteria=useTableCriteria();
  const category=criteria.get('salidaCategoria');
  const query=criteria.get('salidaBuscar'),unit=criteria.get('salidaUnidad'),status=criteria.get('salidaEstado'),access=criteria.get('salidaAcceso');
  const setQuery=(value:string)=>criteria.set({salidaBuscar:value}),setUnit=(value:string)=>criteria.set({salidaUnidad:value}),setStatus=(value:string)=>criteria.set({salidaEstado:value}),setAccess=(value:string)=>criteria.set({salidaAcceso:value});
  const [column,direction]=criteria.get('salidaOrden','starts:desc').split(':');
  const sort={column:columns.some(([key])=>key===column)?column as Column:'starts' as Column,ascending:direction==='asc'};
  const setSort=(value:typeof sort)=>criteria.set({salidaOrden:`${value.column}:${value.ascending?'asc':'desc'}`});
  const units = [...new Set(outings.flatMap(row => row.unit?[row.unit]:[]))].sort(collator.compare);
  const statuses = [...new Set(['abierta', ...outings.map(row => row.status)])].sort(collator.compare);
  const search = normalize(query.trim());
  const rows = outings.filter(row =>
    (!category||row.category===category)&&(!unit || row.unit === unit) &&
    (!status || row.status === status) &&
    (!access || visibility(row.listed) === access) &&
    normalize(`${row.title} ${row.location}`).includes(search)
  ).sort((a,b) => {
    const key = sort.column;
    const result = key === 'listed'
      ? collator.compare(visibility(a.listed),visibility(b.listed))
      : collator.compare(a[key]??'',b[key]??'');
    return sort.ascending ? result : -result;
  });

  return <><NavigationResults revision={outings}/>
    <div className="coordination-table-toolbar"><TableFilters title="Filtrar convocatorias" active={!!(category || query || unit || status || access)}><div className="outings-filters">
      <label>Buscar<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Título o lugar" /></label>
      <label>Categoría<select value={category} onChange={e=>criteria.set({salidaCategoria:e.target.value})}><option value="">Todas</option>{activityCategories.map(v=><option key={v} value={v}>{activityCategoryLabel(v)}</option>)}</select></label>
      <label>Unidad<select value={unit} onChange={event => setUnit(event.target.value)}>
        <option value="">Todas</option>{units.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Estado<select value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">Todos</option>{statuses.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Visibilidad<select value={access} onChange={event => setAccess(event.target.value)}>
        <option value="">Todas</option><option>Pública</option><option>Privada por enlace</option><option>Sin visibilidad documentada</option>
      </select></label>
    </div>
    <label className="coordination-mobile-sort">Ordenar por
      <select value={`${sort.column}:${sort.ascending ? 'asc' : 'desc'}`} onChange={event => {
        const [column,direction] = event.target.value.split(':');
        setSort({ column: column as Column, ascending: direction === 'asc' });
      }}>
        {columns.flatMap(([column,label]) => [
          <option key={`${column}:asc`} value={`${column}:asc`}>{label} · ascendente</option>,
          <option key={`${column}:desc`} value={`${column}:desc`}>{label} · descendente</option>,
        ])}
      </select>
    </label></TableFilters>
    <p role="status">{rows.length} de {outings.length} convocatorias</p></div>
    <ActiveFilters label="Filtros activos de convocatorias" chips={[
      ...(category?[{key:'category',label:activityCategoryLabel(category),description:'Categoría',remove:()=>criteria.set({salidaCategoria:''})}]:[]),
      ...(query.trim() ? [{key:'search',label:`Búsqueda: ${query.trim()}`,description:'Búsqueda',remove:() => setQuery('')}] : []),
      ...(unit ? [{key:'unit',label:unit,description:'Unidad',remove:() => setUnit('')}] : []),
      ...(status ? [{key:'status',label:status,description:'Estado',remove:() => setStatus('')}] : []),
      ...(access ? [{key:'access',label:access,description:'Visibilidad',remove:() => setAccess('')}] : []),
    ]} reset={category || query || unit || access || status ? () => {
      criteria.set({salidaCategoria:''}); setQuery(''); setUnit(''); setAccess(''); setStatus('');
    } : undefined} />
    <div className="outings-scroll" tabIndex={0} role="region" aria-label="Tabla de convocatorias">
      <table className="outings-table coordination-compact-table compact-outings" data-navigation-list="outings">
        <thead><tr>{columns.map(([column,label]) => {
          const active = sort.column === column;
          return <th key={column} scope="col" aria-sort={active ? sort.ascending ? 'ascending' : 'descending' : undefined}>
            <button type="button" onClick={() => setSort({column,ascending:sort.column===column?!sort.ascending:true})}>{label} <span aria-hidden="true">{active ? sort.ascending ? '↑' : '↓' : '↕'}</span></button>
          </th>;
        })}</tr></thead>
        <tbody>{rows.map(row => <tr id={row.origin==='conciliado'?`archivo-${row.id}`:`salida-${row.id}`} key={row.id}>
          <th scope="row"><ContextDetailLink anchor={row.origin==='conciliado'?`archivo-${row.id}`:`salida-${row.id}`} href={`/coordinacion/salidas/${row.id}`}>{row.title}</ContextDetailLink>{row.origin==='conciliado'&&<small>Procedencia conciliada</small>}{row.category&&<small>{activityCategoryLabel(row.category)}</small>}</th>
          <td data-label="Lugar" className={row.location === row.title ? 'compact-duplicate-location' : undefined}>{row.location}</td><td data-label="Unidad">{row.unit||'Unidad no documentada'}</td><td data-label="Inicio" className="table-date"><span className="compact-desktop-only">{date(row.starts)}</span><span className="compact-mobile-only">{row.starts&&row.ends?compactParticipationDates(row.starts,row.ends):'Fechas no documentadas'}</span></td><td data-label="Fin" className="table-date">{date(row.ends)}</td>
          <td data-label="Estado"><span className="pill" data-status={row.status}>{row.status}</span></td><td data-label="Visibilidad">{visibility(row.listed)}</td>
        </tr>)}
        {!rows.length && <tr><td colSpan={columns.length}>{outings.length ? 'Ninguna convocatoria coincide con los filtros.' : 'Todavía no hay convocatorias.'}</td></tr>}
        </tbody>
      </table>
    </div>
  </>;
}
