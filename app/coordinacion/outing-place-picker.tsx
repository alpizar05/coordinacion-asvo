'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {findOutingPlaces} from '../actions/places';
import type {PlaceSelectionContext,PlaceSelectionItem} from '../../lib/place-types';
import type {PlaceReference} from '../../lib/place-association';
export function PlaceReferenceSummary({place}:{place?:PlaceReference|null}){return place?<p className="muted">Lugar vinculado: {place.path.map(p=>p.name).join(' › ')} · versión de origen {place.version}. Copia aprobada; no se sincroniza con el catálogo.</p>:<p className="muted">Lugar en texto libre; sin asociación al catálogo.</p>;}
/** Minimal scoped search only. Never loads the master record, notes, contacts or logistics. */
export function OutingPlacePicker({context,initial,location,onLocation,sourceVersion='',disabled=false}:{context:PlaceSelectionContext;initial?:PlaceReference|null;location:string;onLocation:(value:string)=>void;sourceVersion?:string;disabled?:boolean}){
 const [mode,setMode]=useState('keep'),[query,setQuery]=useState(''),[items,setItems]=useState<PlaceSelectionItem[]>([]),[choice,setChoice]=useState<PlaceSelectionItem|null>(null),[confirmed,setConfirmed]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState('');const busy=useRef(false),generation=useRef(0),id=useId(),scope=JSON.stringify(context);
 useEffect(()=>{generation.current++;setMode('keep');setChoice(null);setItems([]);setConfirmed(false);setError('');},[scope]);
 useEffect(()=>{setConfirmed(false);},[location]);
 useEffect(()=>()=>{generation.current++;},[]);
 async function search(){if(busy.current)return;busy.current=true;setPending(true);setError('');const rev=generation.current;try{const result=await findOutingPlaces(context,query);if(rev!==generation.current)return;if(result.data)setItems(result.data);else setError(result.error);}catch{if(rev===generation.current)setError('No se pudo buscar. Tus datos y la selección se conservan.');}finally{busy.current=false;setPending(false);}}
 return <fieldset disabled={disabled} className="outing-place-picker"><legend>Lugar del catálogo (opcional)</legend><PlaceReferenceSummary place={initial}/>
 <input type="hidden" name="placeMode" value={mode}/><input type="hidden" name="placeId" value={choice?.id||''}/><input type="hidden" name="placeVersion" value={choice?.selectionVersion||''}/><input type="hidden" name="placeSourceVersion" value={sourceVersion}/>
 <label>Vínculo y texto<select name="placeModeControl" data-feedback-fields="placeMode" data-feedback-label="Vínculo del lugar" value={mode} onChange={e=>{setMode(e.target.value);setConfirmed(false);}}>
 <option value="keep">Conservar vínculo y texto actuales</option>{initial&&<><option value="label">Conservar vínculo con etiqueta personalizada</option><option value="detach">Retirar asociación conservando el texto</option></>}{choice&&<option value="select">Usar el lugar seleccionado</option>}</select></label>
 <label htmlFor={id}>Buscar por nombre o ruta jerárquica</label><div className="actions"><input id={id} name="placeSearch" value={query} maxLength={240} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void search();}}}/><button type="button" disabled={pending} onClick={()=>void search()} data-feedback-fields="placeId" data-feedback-label="Lugar seleccionado">{pending?'Buscando…':'Buscar lugar'}</button></div>
 {error&&<p role="alert">{error}</p>}{items.length>0&&<><p>Hasta 25 coincidencias. Afiná la búsqueda si no encontrás el lugar.</p><ul className="place-choice-results">{items.map(item=><li key={item.id}><label><input type="radio" name="placeCandidate" checked={choice?.id===item.id&&mode==='select'} onChange={()=>{setChoice(item);setMode('select');setConfirmed(false);}}/>{item.path.map(p=>p.name).join(' › ')}{items.filter(other=>other.path.map(p=>p.name).join(' › ')===item.path.map(p=>p.name).join(' › ')).length>1&&<span className="muted"> · {item.id}</span>}</label></li>)}</ul></>}
 {mode==='select'&&choice&&<div className="note"><p>Propuesto: <strong>{choice.path.map(p=>p.name).join(' › ')}</strong>.</p><p>Texto actual: {location||'Sin completar'}.</p><button type="button" onClick={()=>onLocation(choice.name)}>Usar nombre propuesto en el campo Lugar</button><p>No cambia título, unidad, fechas, cupos ni logística.</p></div>}
 {mode!=='keep'&&<label><input type="checkbox" name="placeConfirm" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Revisé el vínculo y el texto que se guardarán: «{location||'Sin completar'}».</label>}
 </fieldset>;
}
