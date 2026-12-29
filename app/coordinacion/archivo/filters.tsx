'use client';
import {activityCategories,activityCategoryLabel,isActivityCategory} from '../../../lib/activity-category';
import {useEffect,useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {FormFeedbackProvider,FormErrorSummary,FormField,useFormFeedback} from '../../form-feedback/form-feedback';
import {validateDateFilter} from '../../../lib/filter-validation';
import {historicalEntities,historicalLabels,historicalUrl,type HistoricalCriteria,type HistoricalEntity} from '../../../lib/historical-reading';
import {TableFilters} from '../table-filters';
export function HistoricalFilters({criteria,path='/coordinacion/archivo',fixedEntity}:{criteria:HistoricalCriteria;path?:string;fixedEntity?:HistoricalEntity}){
 const router=useRouter(),form=useRef<HTMLFormElement>(null),reveal=useRef<(()=>void)|null>(null),[pending,start]=useTransition();
 const [selection,setSelection]=useState(criteria);const feedback=useFormFeedback({form,revealField:()=>reveal.current?.(),validate:data=>validateDateFilter(String(data.get('desde')||''),String(data.get('hasta')||'')),dependencies:{desde:['hasta']}});
 useEffect(()=>{setSelection(criteria);if(criteria.invalidRange)feedback.showErrors(validateDateFilter(criteria.desde,criteria.hasta),'',false);},[criteria.categoria,criteria.buscar,criteria.tipo,criteria.ambito,criteria.desde,criteria.hasta,criteria.relacion,criteria.pagina]);
 return <FormFeedbackProvider feedback={feedback}><TableFilters title="Filtros del archivo histórico" revealRef={reveal} active={!!(criteria.categoria||criteria.buscar||criteria.tipo||criteria.ambito||criteria.desde||criteria.hasta||criteria.relacion)}>
 <form className="filters" ref={form} noValidate onChange={e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)feedback.changed(e.target.name);}} onSubmit={e=>{e.preventDefault();const errors=validateDateFilter(selection.desde,selection.hasta);if(Object.keys(errors).length){feedback.showErrors(errors);return;}start(()=>router.replace(historicalUrl({...selection,tipo:fixedEntity??selection.tipo,pagina:1},path),{scroll:false}));}}>
 <FormErrorSummary purpose="aplicar los filtros"/>
 <FormField name="buscar" label="Buscar por título, referencia, persona o identificación"><input name="buscar" maxLength={150} value={selection.buscar} onChange={e=>setSelection({...selection,buscar:e.target.value})}/></FormField>
 {!fixedEntity&&<FormField name="tipo" label="Tipo de documento"><select name="tipo" value={selection.tipo} onChange={e=>setSelection({...selection,tipo:historicalEntities.find(v=>v===e.target.value)||''})}><option value="">Todos</option>{historicalEntities.map(v=><option key={v} value={v}>{historicalLabels[v]}</option>)}</select></FormField>}
 <FormField name="categoria" label="Categoría"><select name="categoria" value={selection.categoria} onChange={e=>setSelection({...selection,categoria:isActivityCategory(e.target.value)?e.target.value:''})}><option value="">Todas</option>{activityCategories.map(v=><option key={v} value={v}>{activityCategoryLabel(v)}</option>)}</select></FormField>
 <FormField name="ambito" label="Ámbito"><select name="ambito" value={selection.ambito} onChange={e=>setSelection({...selection,ambito:e.target.value==='principal'?'principal':e.target.value==='reserva'?'reserva':''})}><option value="">Principal y reserva</option><option value="principal">Historia principal</option><option value="reserva">Reserva documental</option></select></FormField>
 <FormField name="desde" label="Desde"><input type="date" name="desde" value={selection.desde} onChange={e=>{setSelection({...selection,desde:e.target.value});}}/></FormField>
 <FormField name="hasta" label="Hasta"><input type="date" name="hasta" value={selection.hasta} onChange={e=>{setSelection({...selection,hasta:e.target.value});}}/></FormField>
 <button className="coord-button-primary" type="submit" disabled={pending}>{pending?'Buscando…':'Aplicar filtros'}</button><Link href={historicalUrl(fixedEntity?{tipo:fixedEntity}:{},path)} scroll={false}>Restablecer</Link>
 </form></TableFilters></FormFeedbackProvider>;
}
