'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ParentPicker,type Parent} from './parent-picker';
import {ContextualPlaceCreate} from '../contextual-place-create';
import {ActionModal} from '../action-modal';
import {FormField} from '../../form-feedback/form-feedback';
import {placeKinds,type PlaceDetail,type PlaceImpact} from '../../../lib/place-types';
import {placeFieldLabels,placeKindLabels,validatePlaceForm} from '../../../lib/place-presentation';
import {savePlace,loadPlaceParent,reviewPlaceStructure} from '../../actions/places';
import {checkedFormResult} from '../../../lib/form-result';
import type {FormResult} from '../../../lib/form-result';
import {uuid} from '../../../lib/form-input';


const groups=[{title:'Identificación del lugar',keys:['shortName','organizationLabel','description','technicalDescription','internalNotes','source','verifiedOn']},{title:'Ubicación',keys:['province','canton','district','address','latitude','longitude']},{title:'Logística propia',keys:['access','transport','food','lodging','equipment']}] as const;
export function PlaceEditor({place}:{place?:PlaceDetail}){
 const [parent,setParent]=useState<Parent|null>(null),[parentBusy,setParentBusy]=useState(false);const [intent,setIntent]=useState('');const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!place)setIntent(crypto.randomUUID());},[place]);
 const values=place?.values,operation=place?'update':'create';
 function reveal(name:string){for(const section of root.current?.querySelectorAll('details')||[])if(section.querySelector(`[name="${name}"]`))section.open=true;}
 const validate=(data:FormData)=>parentBusy?{parentId:'Esperá a que termine la consulta del superior.'}:validatePlaceForm(data,operation).fieldErrors||{};
 async function action(data:FormData):Promise<FormResult>{
  if(parentBusy)return {error:'Esperá a que termine la consulta del superior.'};
  const result=await savePlace(operation,data),checked=checkedFormResult(result);
  if(checked.saved!==true)return checked;
  if(!place){if(result.saved!==true||typeof result.id!=='string'||!uuid(result.id))return {error:'No se pudo confirmar la ficha creada. Conservá los datos y revisá antes de reintentar.'};setIntent(crypto.randomUUID());setParent(null);return {...checked,destination:`/coordinacion/lugares/${result.id}?confirmacion=lugar-creado`};}
  return checked;
 }
 return <div ref={root} className="place-editor"><ActionModal onClose={()=>{if(!place)setParent(null);}} title={place?'Editar lugar':'Crear lugar'} wide action={action} validate={validate} fieldDependencies={{parentCandidate:['parentId']}} fieldLabels={placeFieldLabels} revealField={reveal} successMessage="Lugar guardado.">
  <p>Estos datos son propios del lugar. No se heredan ni modifican convocatorias anteriores.</p>
  {place?<><input type="hidden" name="id" value={place.id}/><input type="hidden" name="expectedVersion" value={place.version}/></>:<><input type="hidden" name="creationIntent" value={intent}/></>}
  <FormField name="name" label="Nombre"><input name="name" defaultValue={values?.name||''} maxLength={240}/></FormField>
  <FormField name="kind" label="Tipo"><select name="kind" defaultValue={values?.kind||''}><option value="">Seleccioná un tipo</option>{placeKinds.map(k=><option key={k} value={k}>{placeKindLabels[k]}</option>)}</select></FormField>
  <FormField name="aliases" label="Nombres alternativos (uno por línea)"><textarea name="aliases" defaultValue={values?.aliases.join('\n')||''}/></FormField>
  {!place&&<><ParentPicker renderCreate={(query,close)=><ContextualPlaceCreate query={query} target={{kind:'parent'}} onOpen={close} onSelect={async p=>{const r=await loadPlaceParent(p.id);if(!r.data)throw Error(r.error);setParent(r.data);}}/>} value={parent} onChange={setParent} onBusy={setParentBusy}/><FormField name="active" label="Estado propio"><select name="active" defaultValue=""><option value="">Seleccioná el estado</option><option value="true">Activo</option><option value="false">Inactivo</option></select></FormField></>}
  {groups.map(group=><details key={group.title}><summary>{group.title}</summary><div className="place-field-grid">{group.keys.map(key=><FormField key={key} name={key} label={placeFieldLabels[key]}>{key==='latitude'||key==='longitude'?<input name={key} type="number" step="any" defaultValue={values?.[key]??''}/>:key==='verifiedOn'?<input name={key} type="date" defaultValue={values?.[key]||''}/>:<textarea name={key} defaultValue={values?.[key]||''} maxLength={key==='shortName'?240:5000}/>}</FormField>)}</div></details>)}
 </ActionModal></div>;
}
export function PlaceStructure({place,mode}:{place:PlaceDetail;mode:'move'|'status'}){
 const original=place.path.length>1?place.path[place.path.length-2]:null;
 const [parent,setParent]=useState<Parent|null>(original?{id:original.id,name:original.name,path:place.path.slice(0,-1).map(p=>p.name),chainVersion:''}:null);
 const [parentBusy,setParentBusy]=useState(false);
 const [impact,setImpact]=useState<PlaceImpact|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');const flight=useRef(false),container=useRef<HTMLDivElement>(null);
 async function review(){if(flight.current)return;flight.current=true;setBusy(true);setError('');setImpact(null);try{const result=await reviewPlaceStructure(place.id,mode==='move'?parent?.id||null:place.parentId);if(result.data)setImpact(result.data);else setError(result.error);}catch{setError('No se pudo revisar la estructura. Tus datos se conservan.');}finally{flight.current=false;setBusy(false);}}
 return <div ref={container}><ActionModal onClose={()=>{setImpact(null);setError('');setParent(original?{id:original.id,name:original.name,path:place.path.slice(0,-1).map(p=>p.name),chainVersion:''}:null);}} title={mode==='move'?'Reubicar lugar':place.active?'Desactivar lugar':'Activar lugar'} action={data=>parentBusy||busy?Promise.resolve({error:'Esperá a que terminen las consultas de estructura.'}):savePlace(mode,data)} fieldDependencies={{parentCandidate:['parentId']}} fieldLabels={placeFieldLabels} validate={data=>parentBusy||busy?{confirmEligibilityImpact:'Esperá a que terminen las consultas de estructura.'}:validatePlaceForm(data,mode).fieldErrors||{}} successMessage={mode==='move'?'Lugar reubicado.':'Estado del lugar guardado.'}>
  <input type="hidden" name="id" value={place.id}/><input type="hidden" name="expectedVersion" value={place.version}/>
  {mode==='move'?<fieldset disabled={busy}><ParentPicker renderCreate={(query,close)=><ContextualPlaceCreate query={query} target={{kind:'parent',...(place?{exclude:place.id}:{})}} onOpen={close} onSelect={async p=>{const r=await loadPlaceParent(p.id);if(!r.data)throw Error(r.error);setParent(r.data);setImpact(null);}}/>} value={parent} onBusy={setParentBusy} exclude={place.id} onChange={p=>{setParent(p);setImpact(null);}}/></fieldset>:<input type="hidden" name="active" value={String(!place.active)}/>}
  {/* Parent picker has a chain token for creation only; structure confirmation binds the whole impact. */}
  <input type="hidden" name="structureToken" value={impact?.chainVersion||''}/>
  <p>La operación cambia la estructura o la disponibilidad para nuevas selecciones. No cambia estados propios de descendientes ni reescribe convocatorias o su historia.</p>
  <button type="button" disabled={busy||parentBusy} onClick={()=>void review()}>{busy?'Revisando…':'Revisar impacto'}</button>
  {error&&<p role="alert">{error}</p>}{impact&&<p role="status">{impact.descendants} descendientes. {impact.affectedEligible} lugares de la subestructura con cadena propia activa. {impact.parentEligible?'Cadena superior activa.':'Cadena superior inactiva: no estará disponible para nuevas selecciones.'}</p>}
  <FormField name="confirmEligibilityImpact" label="Revisé el impacto sobre la estructura y las nuevas selecciones"><input type="checkbox" name="confirmEligibilityImpact" key={impact?.chainVersion||'unreviewed'} disabled={!impact||busy}/></FormField>
 </ActionModal></div>;
}
