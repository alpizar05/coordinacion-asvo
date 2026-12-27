import {ownPlacePhotos} from '../../../../lib/place-photo-management';
import {PlacePhotos} from '../place-photos';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {staff,allows} from '../../../../lib/auth';
import {sql} from '../../../../lib/db';
import {getPlace,placeHistory} from '../../../../lib/place-queries';
import {placeFieldLabels,placeKindLabels} from '../../../../lib/place-presentation';
import {placeTextFields} from '../../../../lib/place-types';
import {ContextReturnLink} from '../../navigation-context';
import CoordinationBreadcrumb from '../../breadcrumb';
import {PlaceEditor,PlaceStructure} from '../place-forms';
import '../places.css';
export default async function Place({params}:{params:Promise<{id:string}>}){
 const user=await staff();if(!user||!allows(user,'places.read'))notFound();
 const {id}=await params,result=await getPlace(sql,user,id);
 if(!result.data)return <><CoordinationBreadcrumb current="Lugares"/><Link href="/coordinacion/lugares">Volver a lugares</Link><p role="alert">{result.error}</p></>;
 const photos=await ownPlacePhotos(sql,user,id);
 const place=result.data,history=await placeHistory(sql,user,id);
 return <><CoordinationBreadcrumb current={place.name}/><ContextReturnLink/><Link href="/coordinacion/lugares">Catálogo de lugares</Link>
 <header className="place-page-heading"><h1>{place.name}</h1><PlaceEditor place={place}/></header>
 <nav aria-label="Jerarquía del lugar"><ol className="place-path">{place.path.map(p=><li key={p.id}>{p.id===id?<span aria-current="page">{p.name}</span>:<Link href={`/coordinacion/lugares/${p.id}`}>{p.name}</Link>}</li>)}</ol></nav>
 <section className="card"><h2>Datos propios</h2><p>{placeKindLabels[place.kind]} · Estado propio: {place.active?'activo':'inactivo'}</p><p>Nuevas selecciones: {place.eligible?'disponible':'no disponible; el lugar o un superior está inactivo'}.</p><p>Los datos son propios; no se aplica herencia de ficha o logística.</p>
 <dl className="place-facts">{place.values.aliases.length>0&&<div><dt>Nombres alternativos</dt><dd>{place.values.aliases.join(', ')}</dd></div>}{placeTextFields.map(key=><div key={key}><dt>{placeFieldLabels[key]}</dt><dd>{place.values[key]||'Sin registrar'}</dd></div>)}<div><dt>Coordenadas</dt><dd>{place.values.latitude===null?'Sin registrar':`${place.values.latitude}, ${place.values.longitude}`}</dd></div></dl></section>
 {photos.data?<PlacePhotos id={id} version={photos.data.version} photos={photos.data.photos}/>:<p role="alert">{photos.error}</p>}
 <section className="card"><h2>Estructura y disponibilidad</h2><p>Revisá el impacto antes de confirmar. Las convocatorias anteriores no cambian.</p><div className="place-actions"><PlaceStructure place={place} mode="move"/><PlaceStructure place={place} mode="status"/></div></section>
 <section className="card"><h2>Historial del lugar</h2><p>Últimos 100 cambios; los intentos sin cambios no generan eventos.</p>{!history.data?<p role="alert">{history.error}</p>:<ol>{history.data.map((event,index)=><li key={index}><strong>{{create:'Creación',update:'Edición',move:'Reubicación',activate:'Activación',deactivate:'Desactivación'}[event.operation]||event.operation}</strong> · versión {event.afterVersion}<p>{new Intl.DateTimeFormat('es-CR',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Costa_Rica'}).format(event.happenedAt)} · {event.actor}</p><details><summary>Valores anteriores y nuevos</summary><pre className="place-history">{JSON.stringify(event.changes,null,2)}</pre></details></li>)}</ol>}</section>
 </>;
}
