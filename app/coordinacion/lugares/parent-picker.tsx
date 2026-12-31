'use client';
import './parent-picker.css';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {PlaceAutocomplete} from '../place-autocomplete';
import {FormField} from '../../form-feedback/form-feedback';
import {searchPlaceParents,loadPlaceParent} from '../../actions/places';
export type Parent={id:string;name:string;chainVersion:string;path:string[]};
export function ParentPicker({value,onChange,exclude,onBusy,renderCreate}:{value:Parent|null;onChange:(p:Parent|null)=>void;exclude?:string;onBusy:(busy:boolean)=>void;renderCreate?:(query:string,close:()=>void)=>ReactNode}){
 const[busy,setBusy]=useState(false),[error,setError]=useState('');const flight=useRef(false),generation=useRef(0),root=useRef<HTMLDivElement>(null),id=useId();
 useEffect(()=>{const dialog=root.current?.closest('dialog');const close=()=>{generation.current++;setError('');};dialog?.addEventListener('close',close);return()=>{generation.current++;dialog?.removeEventListener('close',close);};},[]);
 async function choose(item:{id:string}){if(flight.current)return;flight.current=true;setBusy(true);onBusy(true);setError('');const revision=generation.current;try{const result=await loadPlaceParent(item.id);if(revision!==generation.current)return;if(result.data)onChange(result.data);else throw Error(result.error);}catch{setError('No se pudo comprobar el superior. Reintentá la selección.');throw Error('Selección no confirmada');}finally{flight.current=false;setBusy(false);onBusy(false);}}
 return <div ref={root} className="place-parent-picker"><input type="hidden" name="parentId" value={value?.id||''}/><input type="hidden" name="expectedChainVersion" value={value?.chainVersion||''}/>
 <FormField name="parentId" label="Lugar superior"><button type="button" disabled={busy} onClick={()=>document.getElementById(id)?.focus()}>{value?value.path.join(' › '):'Sin lugar superior · buscar'}</button></FormField>
 <label className="place-parent-option"><input type="radio" name="parentCandidate" checked={!value} disabled={busy} onChange={()=>onChange(null)}/> Sin lugar superior</label>
 <PlaceAutocomplete renderCreate={renderCreate} id={id} label="Buscar un superior en cualquier nivel" scope={exclude||'new'} disabled={busy} selected={exclude?[exclude]:[]} load={async(q,page)=>{const r=await searchPlaceParents(q,page);if(!r.data)throw Error(r.error);return {items:r.data.items.filter(p=>p.id!==exclude).map(p=>({...p,label:p.name,route:p.path.map(n=>n.name).join(' › ')})),more:r.data.page*25<r.data.total};}} onSelect={p=>choose(p)}/>{error&&<p role="alert">{error}</p>}
 </div>;
}
