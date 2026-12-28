import { NavigationResults } from '../navigation-context';
import { randomUUID } from 'node:crypto';
import { ContextDetailLink } from '../navigation-context';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { staff, staffScope } from '../../../lib/auth';
import { sql } from '../../../lib/db';
import { date, displayDate } from '../../../lib/registration';
import { compactParticipationDates } from '../../../lib/participation-dates';
import CoordinationBreadcrumb from '../breadcrumb';
import { StatusFilter } from '../inscripciones/status-filter';
import {showHistoricalWorkspace} from '../../../lib/historical-reading';
import {HistoryModeSwitch,HistoricalWorkspacePage} from '../history-integration';

const statuses = [['borrador','Borrador'],['finalizado','Finalizado']] as const;
const timestamp = new Intl.DateTimeFormat('es-CR',{timeZone:'America/Costa_Rica',dateStyle:'short',timeStyle:'short'});
export const metadata = { title: 'Informes de salida | ASVO' };

export default async function Reports({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const user = await staff();
  if (!user) redirect('/coordinacion');
  const general = staffScope(user).general;
  const scopes = staffScope(user).units;
  if (!general && !scopes.length) notFound();
  const input = await searchParams;
  if(general){const [current]=await sql<{present:boolean}[]>`select exists(select 1 from outing_reports) present`;if(showHistoricalWorkspace(input.vista,current.present?1:0,['estado','unidad','desde','hasta'].some(k=>input[k]!==undefined)))return <HistoricalWorkspacePage user={user} workspace="informes" query={input}/>;}
  const text=(key:string)=>typeof input[key]==='string'?input[key]:undefined;
  const query={estado:text('estado'),unidad:text('unidad'),desde:text('desde'),hasta:text('hasta')};
  const status = statuses.some(([value])=>value===query.estado) ? query.estado! : 'todos';
  const units = general ? (await sql<{name:string}[]>`select name from units order by name`).map(row=>row.name) : scopes;
  const unit = units.includes(query.unidad || '') ? query.unidad! : '';
  const from = query.desde && date(query.desde) ? query.desde : '';
  const to = query.hasta && date(query.hasta) ? query.hasta : '';
  const invalidRange = !!from && !!to && from > to;
  const rows = await sql<{id:string;outing_id:string;lead_registration_id:string;lead_name:string;volunteer_id:string|null;title:string;unit:string;starts:string|null;ends:string|null;status:string;submitted_at:Date|null;updated_at:Date}[]>`
    select p.id,p.outing_id,p.lead_registration_id,p.lead_name,r.volunteer_id,o.title,o.unit,
      p.starts::text,p.ends::text,p.status,p.submitted_at,p.updated_at
    from outing_reports p join outings o on o.id=p.outing_id
    left join registrations r on r.id=p.lead_registration_id and r.outing_id=p.outing_id
    where (${general} or o.unit=any(${scopes}::text[])) and not ${invalidRange}
      and (${status}='todos' or p.status=${status}) and (${unit}='' or o.unit=${unit})
      and (${from || null}::date is null or coalesce(p.ends,o.ends)>=${from || null}::date)
      and (${to || null}::date is null or coalesce(p.starts,o.starts)<=${to || null}::date)
    order by coalesce(p.submitted_at,p.updated_at) desc,p.id`;
  function url(remove: string) {
    const next = new URLSearchParams();
    if(status!=='todos' && remove!=='estado') next.set('estado',status);
    if(unit && remove!=='unidad') next.set('unidad',unit);
    if(from && remove!=='fechas') next.set('desde',from);
    if(to && remove!=='fechas') next.set('hasta',to);
    return `/coordinacion/informes?${next}`;
  }
  const chips = [
    ...(status!=='todos'?[{key:'estado',label:status==='borrador'?'Borrador':'Finalizado'}]:[]),
    ...(unit?[{key:'unidad',label:unit}]:[]),
    ...(from||to?[{key:'fechas',label:from&&to?`${displayDate(from)} – ${displayDate(to)}`:from?`Desde ${displayDate(from)}`:`Hasta ${displayDate(to)}`}]:[]),
  ];
  return <><NavigationResults revision={randomUUID()}/>
    <CoordinationBreadcrumb current="Informes de salida" /><h1>Informes de salida</h1>
    {general&&<HistoryModeSwitch workspace="informes"/>}
    <section className="card">
      <div className="coordination-table-toolbar">
        <StatusFilter path="/coordinacion/informes" title="Filtrar informes" value={status} statuses={statuses} units={units} unit={unit} from={from} to={to} />
        <p role="status">{rows.length} {rows.length===1?'informe':'informes'}</p>
      </div>
      {!!chips.length && <nav className="registration-active-filters" aria-label="Filtros activos de informes">
        {chips.map(chip=><Link key={chip.key} href={url(chip.key)} scroll={false} className="active-filter-chip" aria-label={`Quitar filtro: ${chip.label}`}><span className="active-filter-chip-content">{chip.label}<span aria-hidden="true">×</span></span></Link>)}
        <Link href="/coordinacion/informes" className="active-filter-reset" scroll={false}>Restablecer</Link>
      </nav>}
      <div className="outings-scroll" tabIndex={0} role="region" aria-label="Tabla de informes de salida">
        <table className="outings-table coordination-compact-table reports-overview-table" data-navigation-list="reports">
          <thead><tr><th scope="col">Responsable (70)</th><th scope="col">Convocatoria</th><th scope="col">Unidad</th><th scope="col">Fechas de la gira</th><th scope="col">Última actualización</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
          <tbody>{rows.map(row=><tr id={`informe-${row.id}`} key={row.id}>
            <th scope="row">{general && row.volunteer_id?<ContextDetailLink anchor={`informe-${row.id}`} href={`/coordinacion/registro/${row.volunteer_id}`}>{row.lead_name}</ContextDetailLink>:row.lead_name}</th>
            <td data-label="Convocatoria"><ContextDetailLink anchor={`informe-${row.id}`} href={`/coordinacion/salidas/${row.outing_id}`}>{row.title}</ContextDetailLink></td>
            <td data-label="Unidad">{row.unit}</td>
            <td data-label="Fechas">{row.starts && row.ends?compactParticipationDates(row.starts,row.ends):'Sin completar'}</td>
            <td data-label="Actualizado">{timestamp.format(row.submitted_at || row.updated_at)}</td>
            <td data-label="Estado"><span className="pill" data-status={row.status}>{row.status==='finalizado'?'Finalizado':'Borrador'}</span></td>
            <td data-label="Acciones"><ContextDetailLink anchor={`informe-${row.id}`} href={`/coordinacion/salidas/${row.outing_id}/resumen?informe=${row.lead_registration_id}#informe-${row.lead_registration_id}`}>Ver informe</ContextDetailLink></td>
          </tr>)}{!rows.length && <tr><td colSpan={7}>No hay informes que coincidan con los filtros.</td></tr>}</tbody>
        </table>
      </div>
    </section>
  </>;
}
