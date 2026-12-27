import {randomUUID} from 'node:crypto';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {staff,allows} from '../../../lib/auth';
import {sql} from '../../../lib/db';
import {listPlaces} from '../../../lib/place-queries';
import {isPlaceKind} from '../../../lib/place-validation';
import {placeKindLabels,placesUrl} from '../../../lib/place-presentation';
import {ContextDetailLink,NavigationPageBoundary,NavigationResults} from '../navigation-context';
import CoordinationBreadcrumb from '../breadcrumb';
import {PlaceEditor} from './place-forms';
import {PlaceFilters} from './filters';
import './places.css';
export default async function Places({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await staff();if(!user||!allows(user,'places.read'))notFound();
 const params=await searchParams;const buscar=typeof params.buscar==='string'?params.buscar.trim().slice(0,150):'',tipo=isPlaceKind(params.tipo)?params.tipo:'',estado=params.estado==='activo'||params.estado==='inactivo'?params.estado:'';
 const requested=typeof params.pagina==='string'?Number(params.pagina):1;const page=Number.isSafeInteger(requested)&&requested>0&&requested<=100000?requested:1;
 const result=await listPlaces(sql,user,{query:buscar,kind:tipo||null,active:estado?estado==='activo':null,page});
 return <><CoordinationBreadcrumb current="Lugares"/><div className="place-page-heading"><h1>Lugares</h1><PlaceEditor/></div>
 <p>Catálogo de lugares y su jerarquía. Un lugar no concede permisos de una unidad.</p>
 <section className="card"><h2>Catálogo de lugares</h2><PlaceFilters buscar={buscar} tipo={tipo} estado={estado}/>
 {!result.data?<p role="alert">{result.error}</p>:<><NavigationPageBoundary page={result.data.page}/><NavigationResults revision={randomUUID()}/><p role="status">{result.data.total} {result.data.total===1?'lugar':'lugares'}</p>
 <div className="outings-scroll"><table className="outings-table coordination-compact-table compact-places" data-navigation-list="places"><thead><tr><th scope="col">Lugar y jerarquía</th><th scope="col">Tipo</th><th scope="col">Estado propio</th><th scope="col">Nuevas selecciones</th></tr></thead><tbody>
 {result.data.items.map(place=><tr key={place.id} id={`lugar-${place.id}`}><th scope="row"><ContextDetailLink href={`/coordinacion/lugares/${place.id}`} anchor={`lugar-${place.id}`}>{place.name}</ContextDetailLink><p className="muted">{place.path.slice(0,-1).map(p=>p.name).join(' › ')||'Nivel raíz'}</p></th><td data-label="Tipo">{placeKindLabels[place.kind]}</td><td data-label="Estado propio">{place.active?'Activo':'Inactivo'}</td><td data-label="Nuevas selecciones">{place.eligible?'Disponible':'No disponible'}</td></tr>)}
 {!result.data.items.length&&<tr><td colSpan={4}>No hay lugares que coincidan con estos criterios.</td></tr>}
 </tbody></table></div>
 {result.data.total>25&&<nav className="volunteer-pagination" aria-label="Páginas de lugares">{result.data.page>1&&<Link scroll={false} href={placesUrl({buscar,tipo,estado,pagina:result.data.page-1})}>Anterior</Link>}<span>Página {result.data.page} de {Math.ceil(result.data.total/25)}</span>{result.data.page*25<result.data.total&&<Link scroll={false} href={placesUrl({buscar,tipo,estado,pagina:result.data.page+1})}>Siguiente</Link>}</nav>}</>}
 </section></>;
}
