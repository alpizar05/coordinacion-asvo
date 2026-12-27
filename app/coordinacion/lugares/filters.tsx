'use client';
import {useEffect,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {TableFilters} from '../table-filters';
import {placeKinds} from '../../../lib/place-types';
import {placeKindLabels,placesUrl} from '../../../lib/place-presentation';
export function PlaceFilters({buscar,tipo,estado}:{buscar:string;tipo:string;estado:string}){
 const [search,setSearch]=useState(buscar),[pending,start]=useTransition();const router=useRouter();
 useEffect(()=>setSearch(buscar),[buscar]);
 return <><TableFilters active={!!(buscar||tipo||estado)} title="Filtros de lugares"><form className="filters" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);start(()=>router.replace(placesUrl({buscar:search,tipo:String(data.get('tipo')||''),estado:String(data.get('estado')||'')}),{scroll:false}));}}>
  <label>Buscar por nombre<input name="buscar" value={search} maxLength={150} onChange={e=>setSearch(e.target.value)}/></label>
  <label>Tipo<select name="tipo" defaultValue={tipo} key={'tipo-'+tipo}><option value="">Todos</option>{placeKinds.map(k=><option key={k} value={k}>{placeKindLabels[k]}</option>)}</select></label>
  <label>Estado propio<select name="estado" defaultValue={estado} key={'estado-'+estado}><option value="">Todos</option><option value="activo">Activo</option><option value="inactivo">Inactivo</option></select></label>
  <button type="submit" disabled={pending}>{pending?'Buscando…':'Aplicar filtros'}</button><Link href="/coordinacion/lugares" scroll={false}>Restablecer</Link>
 </form></TableFilters><div className="place-filter-tags" aria-label="Filtros activos">
  {buscar&&<Link href={placesUrl({tipo,estado})} scroll={false}>Nombre: {buscar} ×</Link>}
  {tipo&&<Link href={placesUrl({buscar,estado})} scroll={false}>Tipo: {placeKindLabels[placeKinds.find(k=>k===tipo)||'other']} ×</Link>}
  {estado&&<Link href={placesUrl({buscar,tipo})} scroll={false}>Estado: {estado} ×</Link>}
 </div></>;
}
