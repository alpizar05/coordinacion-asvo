'use client';
import {activityCategories,activityCategoryLabel} from '../../lib/activity-category';
import {useEffect,useState} from 'react';
import {ActionModal} from './action-modal';
import {RowActionPanel} from './row-action-panel';
import {FormField} from '../form-feedback/form-feedback';
import {OutingPlacePicker} from './outing-place-picker';
import {saveHistoricalManagement} from '../actions/historical-management';
import type {HistoricalManagementView,HistoryManagementAction} from '../../lib/historical-management';
import {historicalEditFields,historicalFieldLabels,historyDateFields,historyBooleanFields,validateHistoricalEdit} from '../../lib/historical-management-fields';

function Intent({view,operation}:{view:HistoricalManagementView;operation:HistoryManagementAction}){
 const [intent,setIntent]=useState('');useEffect(()=>{setIntent(crypto.randomUUID());},[view.version,operation]);
 return <><input type="hidden" name="id" value={view.id}/><input type="hidden" name="expectedVersion" value={view.version}/><input type="hidden" name="sourceRevision" value={view.sourceRevision}/><input type="hidden" name="operation" value={operation}/><input type="hidden" name="intentId" value={intent}/></>;
}
function Reason(){return <FormField name="reason" label="Motivo del cambio"><textarea name="reason" required maxLength={2000}/></FormField>;}
function EditFields({view}:{view:HistoricalManagementView}){
 const [place,setPlace]=useState(view.current.lugar??''),[unit,setUnit]=useState(view.current.unidad??'');
 return <><p>Los vacíos se conservan sin documentar. Para borrar un dato conocido, marcá su confirmación. Los originales conciliados y sus relaciones permanecen intactos.</p>
 {historicalEditFields[view.entity].filter(name=>name!=='lugar'||view.entity!=='inscripciones'||view.scope==='reserva').map(name=>{const current=view.current[name]??'',boolean=historyBooleanFields.has(name),long=['actividad','plan_trabajo','requisitos','logistica_general','logistica','transporte','alimentacion','hospedaje','restricciones_alimentarias','observaciones'].includes(name);
 return <div key={name}><FormField name={name} label={historicalFieldLabels[name]}>
 {name==='categoria'?<select name={name} defaultValue={current}><option value="">Sin documentar</option>{activityCategories.map(v=><option key={v} value={v}>{activityCategoryLabel(v)}</option>)}</select>:boolean?<select name={name} defaultValue={current}><option value="">Sin documentar</option><option value="si">{name==='fechas_flexibles'?'Fechas flexibles':'Sí'}</option><option value="no">{name==='fechas_flexibles'?'Fechas fijas':'No'}</option></select>
 :name==='visibilidad'?<select name={name} defaultValue={current}><option value="">Sin documentar</option><option value="publica">Pública</option><option value="privada">Privada</option></select>
 :name==='unidad'?<select name={name} value={unit} onChange={e=>setUnit(e.target.value)}><option value="">Sin documentar</option>{!view.units.includes(current)&&current&&<option value={current}>{current} · literal conciliado</option>}{view.units.map(u=><option key={u}>{u}</option>)}</select>
 :name==='lugar'?<input name={name} value={place} onChange={e=>setPlace(e.target.value)}/>
 :long?<textarea name={name} defaultValue={current} rows={3}/>
 :<input name={name} type={historyDateFields.has(name)?'date':['cupo','espacios_ofrecidos'].includes(name)?'number':'text'} min={name==='cupo'?1:name==='espacios_ofrecidos'?0:undefined} max={name==='espacios_ofrecidos'?100:undefined} defaultValue={current} placeholder={historyDateFields.has(name)?undefined:'Sin dato documentado'}/>}</FormField>
 {current&&<label className="historical-clear"><input type="checkbox" name={'clear_'+name}/> Confirmar borrado de {historicalFieldLabels[name].toLowerCase()} si lo dejo vacío</label>}</div>;
 })}
 {view.entity!=='convocatorias'&&!view.current.estado&&view.scope==='principal'&&<FormField name="estado" label="Estado inicial de gestión"><select name="estado" defaultValue=""><option value="">Conservar sin documentar</option>{(view.entity==='salidas'?['borrador','abierta','confirmada']:['revisión','espera']).map(state=><option key={state}>{state}</option>)}</select></FormField>}
 {view.entity==='inscripciones'&&view.outingId&&<FormField name="approveDates" label="Revisé y apruebo las nuevas fechas si las cambié"><input type="checkbox" name="approveDates"/></FormField>}
 {(view.entity!=='inscripciones'||view.scope==='reserva')&&<OutingPlacePicker context={{kind:'historical',id:view.id}} initial={view.place} location={place} onLocation={setPlace}/>}
 <p className="muted">Esta gestión no publica documentos en el catálogo público ni envía correos. Iniciar una espera registra la entrada actual en la cola de gestión; no completa la recepción histórica desconocida.</p><Reason/></>;
}
export function HistoricalManagement({view}:{view:HistoricalManagementView}){
 const [operation,setOperation]=useState<HistoryManagementAction|null>(null),[openedView,setOpenedView]=useState(view);
 const actions:{operation:HistoryManagementAction;label:string}[]=view.entity==='inscripciones'&&view.outingId&&view.scope==='principal'?
 [{operation:'confirmar',label:'Confirmar inscripción'},{operation:'espera',label:'Pasar a lista de espera'},{operation:'rechazar',label:'Rechazar inscripción'},{operation:'cancelar',label:'Cancelar inscripción'},{operation:'asignar70',label:'Asignar 70'},{operation:'retirar70',label:'Retirar asignación de 70'},{operation:'registrar-cola',label:'Registrar en cola de gestión'}]
 :view.entity==='salidas'?[...(view.current.estado==='borrador'?[{operation:'abrir-gestion' as const,label:'Abrir gestión de salida'}]:[]),{operation:'completar',label:'Completar salida'},{operation:'cancelar-salida',label:'Cancelar salida'}]:[];
 return <section className="card" aria-labelledby="history-manage-title"><h2 id="history-manage-title">Gestionar registro</h2><p>Versión de gestión {view.version}. Estado actual: {view.historicalCompleted?'completada (histórica)':view.courseCompleted?'completada (curso histórico)':view.current.estado??'Sin documentar'}.{view.scope==='reserva'?' Reserva sin salida: se pueden corregir sus datos, sin asignarle cupos ni 70.':''}</p>
 <RowActionPanel title="Gestionar registro histórico" triggerLabel="Gestionar registro histórico">{close=><ul className="registration-sheet-actions"><li><button type="button" onClick={()=>{setOpenedView(view);close();setOperation('editar');}}>Editar {view.entity==='convocatorias'?'convocatoria':view.entity==='salidas'?'salida':'inscripción'}</button></li>{actions.map(({operation:next,label})=><li key={next}><button type="button" className={['cancelar','rechazar','cancelar-salida'].includes(next)?'registration-sheet-danger':undefined} onClick={()=>{setOpenedView(view);close();setOperation(next);}}>{label}</button></li>)}</ul>}</RowActionPanel>
 <ActionModal open={operation==='editar'} onClose={()=>setOperation(null)} title={view.entity==='convocatorias'?'Editar convocatoria':view.entity==='salidas'?'Editar salida':'Editar inscripción'} action={saveHistoricalManagement} validate={form=>validateHistoricalEdit(form,openedView.entity,openedView.current).errors} wide fieldLabels={historicalFieldLabels} successMessage="Cambios de gestión guardados."><Intent view={openedView} operation="editar"/><EditFields key={openedView.version} view={openedView}/></ActionModal>
 <ActionModal open={operation!==null&&operation!=='editar'} onClose={()=>setOperation(null)} title={actions.find(a=>a.operation===operation)?.label??'Gestionar registro'} saveLabel="Confirmar gestión" action={saveHistoricalManagement} validate={form=>typeof form.get('reason')==='string'&&String(form.get('reason')).trim()?{}:{reason:'Indicá el motivo.'}} fieldLabels={historicalFieldLabels} successMessage="Gestión confirmada."><Intent view={openedView} operation={operation&&operation!=='editar'?operation:'confirmar'}/><p>Se conservarán los originales y se registrará esta decisión con su motivo. Las condiciones de estado, cupos y permisos se comprueban al guardar.</p><Reason/></ActionModal>
 {Object.keys(view.current).some(k=>view.current[k]!==view.original[k])&&<div><h3>Datos de gestión actuales</h3><dl className="historical-fields">{Object.entries(view.current).filter(([k,v])=>v!==view.original[k]).map(([k,v])=><div key={k}><dt>{historicalFieldLabels[k]??k}</dt><dd>{v??'Sin documentar'}</dd></div>)}</dl></div>}

 {view.queueEnteredAt&&<p>Entrada en cola de gestión: {view.queueEnteredAt}. La recepción original se conserva aparte.</p>}
 {view.events.length>0&&<details><summary>Historial de gestión</summary><ol>{view.events.map(e=><li key={e.version}><strong>{e.operation}</strong> · versión {e.version} · {e.at}<p>{e.reason}</p></li>)}</ol></details>}
 </section>;
}
