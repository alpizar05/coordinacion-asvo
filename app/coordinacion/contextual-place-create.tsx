'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CoordinationModal} from './coordination-modal';
import {ParentPicker,type Parent} from './lugares/parent-picker';
import {FormFeedbackProvider,FormField,FormErrorSummary,useFormFeedback} from '../form-feedback/form-feedback';
import {canCreateContextualPlace,reviewContextualPlaceForm,saveContextualPlace,recoverContextualPlace} from '../actions/places';
import {checkedFormResult,fieldErrorMessages} from '../../lib/form-result';
import {checkedContextualCreation,checkedContextualReview,checkedContextualOption} from '../../lib/contextual-place-result';
import {placeKinds} from '../../lib/place-types';
import {placeFieldLabels,placeKindLabels,validatePlaceForm} from '../../lib/place-presentation';
import type {ContextualPlaceTarget,ContextualPlaceOption,ContextualPlaceReview} from '../../lib/contextual-place';

/** Portal sibling of the origin dialog, never a nested HTML form. Native top-layer isolates focus.
 * The origin stays mounted; no refresh/navigation is issued by this independent creation. */
export function ContextualPlaceCreate({query,target,onSelect,onOpen}:{query:string;target:ContextualPlaceTarget;onSelect:(p:ContextualPlaceOption)=>void|Promise<void>;onOpen:()=>void}){
 const [allowed,setAllowed]=useState(false),[open,setOpen]=useState(false),[cycle,setCycle]=useState(0),[message,setMessage]=useState('');const origin=useRef<HTMLInputElement|null>(null);const scope=JSON.stringify(target);
 useEffect(()=>{let current=true;setAllowed(false);void canCreateContextualPlace(target).then(value=>{if(current)setAllowed(value===true);},()=>{});return()=>{current=false;};},[scope]);
 function finish(){setOpen(false);requestAnimationFrame(()=>origin.current?.focus({preventScroll:true}));}
 return <>{allowed&&query.trim()&&<button type="button" onClick={e=>{origin.current=e.currentTarget.closest('[data-place-autocomplete]')?.querySelector<HTMLInputElement>('[role=combobox]')||null;setCycle(n=>n+1);setOpen(true);setMessage('');onOpen();}}>Crear lugar «{query.trim()}»…</button>}{message&&origin.current?.parentElement&&createPortal(<p role="status">{message}</p>,origin.current.parentElement)}{open&&createPortal(<div className="coordination-content"><ContextualCreateForm key={cycle} name={query.trim()} target={target} onSelect={onSelect} onClose={finish} onDone={()=>{setMessage(target.kind==='parent'?'Lugar creado y seleccionado. La ficha hija todavía no se guardó.':'Lugar creado y seleccionado. La convocatoria o reunión todavía no se guardó.');finish();}}/></div>,document.body)}</>;
}
function ContextualCreateForm({name,target,onSelect,onClose,onDone}:{name:string;target:ContextualPlaceTarget;onSelect:(p:ContextualPlaceOption)=>void|Promise<void>;onClose:()=>void;onDone:()=>void}){
 const [intent]=useState(()=>crypto.randomUUID()),[parent,setParent]=useState<Parent|null>(null),[parentBusy,setParentBusy]=useState(false),[pending,setPending]=useState(false),[dirty,setDirty]=useState(false),[review,setReview]=useState<ContextualPlaceReview|null>(null),[confirmed,setConfirmed]=useState(false),[created,setCreated]=useState<string|null>(null),[notice,setNotice]=useState('');
 const form=useRef<HTMLFormElement>(null),flight=useRef(false),recoveryButton=useRef<HTMLButtonElement>(null);const feedback=useFormFeedback({form,labels:placeFieldLabels,validate:data=>validatePlaceForm(data,'create').fieldErrors||{}});
 function invalidate(){setDirty(true);setReview(null);setConfirmed(false);}
 useEffect(()=>{if(created&&!pending&&notice)recoveryButton.current?.focus();},[created,pending,notice]);
 async function recover(id:string){try{const r=await recoverContextualPlace(target,id);const option=checkedContextualOption(r.data);if(!option){setNotice('La ficha ya se creó. No se creó otra. '+(r.error||'No se pudo confirmar la opción recuperada.'));return;}await onSelect(option);onDone();}catch{setNotice('La ficha ya se creó, pero no se pudo seleccionar. Volvé a consultar; no hace falta crear otra.');}}
 async function run(operation:'review'|'save'|'recover'){
  if(flight.current||parentBusy||!form.current)return;flight.current=true;setPending(true);
  try{
   if(created){await recover(created);return;}
   const data=new FormData(form.current),validation=validatePlaceForm(data,'create');if(validation.error||Object.values(validation.fieldErrors||{}).some(v=>fieldErrorMessages(v).length)){feedback.showErrors(validation.fieldErrors,validation.error);return;}
   if(operation==='review'){
    const result=await reviewContextualPlaceForm(target,data);const checkedReview='data' in result?checkedContextualReview(result.data):null;if(checkedReview){setReview(checkedReview);setConfirmed(false);feedback.reset();}else{const checked=checkedFormResult(result);feedback.showErrors(checked.fieldErrors,checked.error);}return;
   }
   if(!review||!confirmed){feedback.showErrors({},'Revisá las coincidencias y confirmá antes de crear.');return;}
   const checked=checkedContextualCreation(await saveContextualPlace(target,data,review.token));
   if(checked.saved!==true){feedback.showErrors(checked.fieldErrors,checked.error);return;}
   setCreated(checked.id);setDirty(false);setNotice('La ficha ya se creó. Falta recuperar la selección.');await recover(checked.id);
  }catch{feedback.showErrors({},created?'La ficha ya se creó. Reintentá solo recuperar la selección.':'No se pudo confirmar la operación. Tus datos y la misma intención se conservan para revisar o reintentar.');}
  finally{flight.current=false;setPending(false);}
 }
 return <CoordinationModal open onClose={onClose} title="Crear lugar desde la selección" dirty={dirty} pending={pending||parentBusy} wide footer={<button ref={recoveryButton} type="button" disabled={pending||parentBusy||!created&&(!review||!confirmed)} className="coord-button-primary" onClick={()=>void run(created?'recover':'save')}>{pending?'Procesando…':created?'Volver a consultar la ficha creada':'Crear y seleccionar lugar'}</button>}>
 <p>Creás una ficha independiente. El formulario de origen y sus archivos se conservan y todavía no se guardan. Cancelarlo después no elimina este lugar.</p>
 <FormFeedbackProvider feedback={feedback}><form ref={form} noValidate onSubmit={e=>{e.preventDefault();e.stopPropagation();}} onChange={e=>{e.stopPropagation();invalidate();const t=e.target;if(t instanceof HTMLInputElement||t instanceof HTMLSelectElement)feedback.changed(t.name);}}>
 <FormErrorSummary/>{notice&&<p role="status">{notice}</p>}
 <fieldset className="coordination-modal-form-fields" disabled={pending||!!created}>
 <input type="hidden" name="creationIntent" value={intent}/>
 <FormField name="name" label="Nombre"><input name="name" defaultValue={name} maxLength={240}/></FormField>
 <FormField name="kind" label="Tipo"><select name="kind" defaultValue=""><option value="">Seleccioná un tipo</option>{placeKinds.map(k=><option key={k} value={k}>{placeKindLabels[k]}</option>)}</select></FormField>
 <ParentPicker value={parent} onChange={p=>{setParent(p);invalidate();}} onBusy={setParentBusy}/>
 <p>No se propone un superior automáticamente. Para crear otro superior, completá la jerarquía desde Lugares.</p>
 <FormField name="active" label="Estado propio"><select name="active" defaultValue=""><option value="">Seleccioná el estado</option><option value="true">Activo</option><option value="false">Inactivo</option></select></FormField>
 <button type="button" disabled={parentBusy} onClick={()=>void run('review')}>Revisar coincidencias antes de crear</button>
 </fieldset>
 {review&&!created&&<section aria-label="Coincidencias para revisar"><p>{review.total?`${review.total} fichas con el mismo nombre normalizado. Pueden ser homónimos legítimos; revisá la jerarquía.`:'No hay fichas con el mismo nombre normalizado. Esto no descarta nombres parecidos.'}</p>{review.matches.map(p=><p key={p.id}>{p.path.join(' › ')} <button type="button" disabled={pending} onClick={()=>{if(flight.current)return;flight.current=true;setPending(true);void recoverContextualPlace(target,p.id).then(async r=>{const option=checkedContextualOption(r.data);if(!option){feedback.showErrors({},r.error||'No se pudo confirmar la opción.');return;}await onSelect(option);onClose();}).catch(()=>feedback.showErrors({},'No se pudo seleccionar la ficha existente.')).finally(()=>{flight.current=false;setPending(false);});}}>Usar ficha existente</button></p>)}{review.total>review.matches.length&&<p>Se muestran las primeras 25. Revisá las demás desde Lugares antes de confirmar.</p>}<label><input type="checkbox" checked={confirmed} disabled={pending} onChange={e=>{e.stopPropagation();setConfirmed(e.target.checked);}}/> Revisé las coincidencias y quiero crear una ficha independiente.</label></section>}
 </form></FormFeedbackProvider>
 </CoordinationModal>;
}
