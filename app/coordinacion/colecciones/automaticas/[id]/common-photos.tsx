'use client';
import {useRef,useState} from 'react';import {PhotoDialog,type PhotoChoice} from '../../../photo-dialog';
import {loadBoundPlacePhotos} from '../../../place-photo-gallery';
import type {EditorPhoto} from '../../../../../lib/photo-metadata';
export function CommonPhotos({id,placeId,blocks}:{id:string;placeId?:string;blocks:{id:string;title:string}[]}){
 const root=useRef<HTMLDivElement>(null),[mode,setMode]=useState('block'),[photos,setPhotos]=useState<EditorPhoto[]>([]);
 function add(p:PhotoChoice){if(p.kind!=='gallery'||!p.place)return {error:'Elegí una fotografía del lugar o superior.'};if(photos.length>=6||photos.some(f=>f.id===p.id))return {error:'Elegí hasta seis fotos sin repetir.'};setPhotos(v=>[...v,{key:p.id,kind:'gallery',id:p.id,alt:p.alt,credit:p.credit,place:p.place}]);return {prepared:true as const};}
 return <div ref={root} data-feedback-fields="photos commonPlacePhotos" tabIndex={-1}><label><input type="checkbox" name="apply" value="photos"/> Actualizar fotos generales</label><label>Origen de fotos comunes<select value={mode} onChange={e=>setMode(e.target.value)}><option value="block">Copiar desde un bloque</option><option value="place">Elegir desde el lugar o superiores</option></select></label>
 <input type="hidden" name="commonPlacePhotos" value={mode==='place'?JSON.stringify(photos):''}/>
 <div hidden={mode!=='block'}><label>Bloque con portada<select name="photoSource" disabled={mode!=='block'} defaultValue=""><option value="">Elegí un bloque</option>{blocks.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label></div>
 <div hidden={mode!=='place'}><p>Reemplaza la galería común al guardar y confirmar el alcance. La primera selección será la portada; las personalizaciones de bloques se conservan.</p><PhotoDialog operation="prepare" allowUpload={false} disabled={photos.length>=6} selected={photos.map(p=>p.id!)} loadPlaceGallery={()=>loadBoundPlacePhotos(root.current?.closest('form')??null,{kind:'request',id},placeId)} onSave={add}/><ol>{photos.map((p,i)=><li key={p.key}><strong>{i===0?'Portada · ':''}{p.alt}</strong><p>{p.credit}</p><button type="button" onClick={()=>setPhotos(v=>[p,...v.filter(f=>f.id!==p.id)])}>Usar como portada</button><button type="button" onClick={()=>setPhotos(v=>v.filter(f=>f.id!==p.id))}>Quitar {p.alt}</button></li>)}</ol></div></div>;
}
