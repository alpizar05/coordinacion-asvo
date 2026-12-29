'use client';
import {useState} from 'react';
import {reportDayIndex} from '../../../../lib/report-day-navigation';
import {CoordinationModal} from '../../../coordinacion/coordination-modal';
const dayLabel=(date:string)=>new Intl.DateTimeFormat('es-CR',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
export function ReportDayNavigation({calendar,date,pending,onSelect}:{calendar:string[];date:string;pending:boolean;onSelect:(date:string)=>void}){
 const[open,setOpen]=useState(false),index=calendar.indexOf(date);
 const choose=(value:string)=>{if(pending)return;setOpen(false);onSelect(value);};
 const strip=(compact:boolean)=><div className={compact?'report-day-index-compact':'report-day-index-wide'}>{reportDayIndex(calendar.length,index,compact).map((item,i)=>item==='gap'?<button type="button" key={`gap-${i}`} disabled={pending} aria-label="Saltar a cualquier día de la gira" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>…</button>:<button type="button" key={calendar[item]} disabled={pending} data-neighbor={item!==0&&item!==index&&item!==calendar.length-1||undefined} aria-current={item===index?'date':undefined} aria-label={`Día ${item+1} · ${dayLabel(calendar[item])}`} onClick={()=>choose(calendar[item])}>{item+1}</button>)}</div>;
 return <div className="report-day-navigation"><div className="report-day-index-caption"><span>Jornada del informe</span><span aria-live="polite">Día {index+1} de {calendar.length}</span></div><nav aria-label="Días de la gira" className="report-day-index">{strip(false)}{strip(true)}</nav>
 <CoordinationModal open={open} onClose={()=>setOpen(false)} pending={pending} title="Elegir día de la gira"><p>Seleccioná una fecha para continuar. Los datos preparados se conservan.</p><div className="report-day-picker">{calendar.map((value,i)=><button key={value} type="button" disabled={pending} aria-current={value===date?'date':undefined} aria-label={`Ir al día ${i+1} · ${dayLabel(value)}`} onClick={()=>choose(value)}><strong>Día {i+1}</strong><span>{dayLabel(value)}</span></button>)}</div></CoordinationModal></div>;
}
