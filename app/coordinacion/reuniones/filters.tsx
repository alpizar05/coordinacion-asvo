'use client';
import {useEffect,useRef,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {TableFilters} from '../table-filters';
import {FormFeedbackProvider,FormField,FormErrorSummary,useFormFeedback} from '../../form-feedback/form-feedback';
import {meetingDate} from '../../../lib/meeting-validation';
import {meetingsUrl,meetingStatusLabels} from '../../../lib/meeting-presentation';
import type {FieldErrors} from '../../../lib/form-result';
type Criteria={buscar:string;unidad:string;desde:string;hasta:string;estado:string};
export function MeetingFilters({criteria,units}:{criteria:Criteria;units:string[]}){
 const[value,setValue]=useState(criteria),[pending,start]=useTransition(),form=useRef<HTMLFormElement>(null),reveal=useRef<(()=>void)|null>(null),router=useRouter();
 useEffect(()=>setValue(criteria),[criteria.buscar,criteria.unidad,criteria.desde,criteria.hasta,criteria.estado]);
 const validate=(data:FormData)=>{const errors:FieldErrors={};const from=String(data.get('desde')||''),until=String(data.get('hasta')||'');if(from&&!meetingDate(from))errors.desde='Indicá una fecha real.';if(until&&!meetingDate(until))errors.hasta='Indicá una fecha real.';if(from&&until&&until<from)errors.hasta='Hasta debe ser igual o posterior a Desde.';return errors;};
 const feedback=useFormFeedback({form,validate,dependencies:{desde:['hasta']},revealField:()=>reveal.current?.()});
 useEffect(()=>{if(criteria.desde&&criteria.hasta&&criteria.hasta<criteria.desde)feedback.showErrors({hasta:'Hasta debe ser igual o posterior a Desde.'},'',false);},[criteria.desde,criteria.hasta]);
 const keys=['buscar','unidad','desde','hasta','estado'] as const;
 return <><TableFilters title="Filtros de reuniones" active={keys.some(k=>!!criteria[k])} revealRef={reveal}><FormFeedbackProvider feedback={feedback}><form ref={form} className="filters meeting-filters" noValidate onChange={e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)feedback.changed(e.target.name);}} onSubmit={e=>{e.preventDefault();const errors=validate(new FormData(e.currentTarget));if(Object.keys(errors).length){feedback.showErrors(errors);return;}feedback.reset();start(()=>router.replace(meetingsUrl(value),{scroll:false}));}}><FormErrorSummary purpose="filtrar"/>
 <FormField name="buscar" label="Buscar por título"><input name="buscar" value={value.buscar} maxLength={150} onChange={e=>setValue(v=>({...v,buscar:e.target.value}))}/></FormField>
 <FormField name="unidad" label="Unidad"><select name="unidad" value={value.unidad} onChange={e=>setValue(v=>({...v,unidad:e.target.value}))}><option value="">Todas las autorizadas</option>{units.map(u=><option key={u}>{u}</option>)}</select></FormField>
 <FormField name="estado" label="Estado"><select name="estado" value={value.estado} onChange={e=>setValue(v=>({...v,estado:e.target.value}))}><option value="">Todos</option>{Object.entries(meetingStatusLabels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></FormField>
 <FormField name="desde" label="Desde"><input type="date" name="desde" value={value.desde} onChange={e=>setValue(v=>({...v,desde:e.target.value}))}/></FormField><FormField name="hasta" label="Hasta"><input type="date" name="hasta" value={value.hasta} onChange={e=>setValue(v=>({...v,hasta:e.target.value}))}/></FormField>
 <div className="meeting-filter-actions"><button type="submit" disabled={pending} className="coord-button-primary">{pending?'Buscando…':'Aplicar filtros'}</button><Link href="/coordinacion/reuniones" scroll={false}>Restablecer</Link></div>
 </form></FormFeedbackProvider></TableFilters><div className="meeting-tags" aria-label="Filtros activos">{keys.filter(k=>criteria[k]).map(k=><Link key={k} href={meetingsUrl({...criteria,[k]:''})} scroll={false}>{({buscar:'Título',unidad:'Unidad',desde:'Desde',hasta:'Hasta',estado:'Estado'})[k]}: {k==='estado'?(meetingStatusLabels[criteria.estado as keyof typeof meetingStatusLabels]||criteria.estado):criteria[k]} ×</Link>)}</div></>;
}
