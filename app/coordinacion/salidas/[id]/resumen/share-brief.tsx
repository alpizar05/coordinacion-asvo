'use client';

import {useRef,useState} from 'react';
import {checkedFormResult} from '../../../../../lib/form-result';
import type {StaffBriefLink} from '../../../../../lib/staff-communications';
import {PrivateLinkForm} from '../../../private-link-form';
import {revokeBrief} from '../../../../actions/communications';
import {StatusRibbon} from '../../../../status-ribbon';

export function ShareBrief({id,leads,activeLinks=[],title='la salida',starts,ends}:{id:string;leads:{id:string;name:string}[];activeLinks?:StaffBriefLink[];title?:string;starts?:string;ends?:string}){
 const [links,setLinks]=useState<StaffBriefLink[]>(activeLinks),[pending,setPending]=useState(false);
 const [message,setMessage]=useState(''),[revoking,setRevoking]=useState(false),[error,setError]=useState('');
 const revokeInFlight=useRef(false);
 const available=leads.filter(lead=>!links.some(link=>link.lead===lead.id));
 const date=(value:string)=>value.split('-').reverse().join('/');
 return <section className="card brief-share">
  <h2>Compartir con el 70</h2>
  <p>El enlace permite consultar este resumen y presentar el informe de salida durante siete días. Mostrará la información actualizada y dejará de funcionar si se retira la asignación de 70. Compartilo únicamente con la persona asignada.</p>
  {available.length>0 && <PrivateLinkForm id={id} kind="brief" leads={available} disabled={revoking} onPending={setPending} onGenerated={(link,lead)=>{
   if(!lead)return;
   setLinks(current=>[...current.filter(entry=>entry.lead!==lead),{lead,link,expires:''}]);setError('');setMessage('Enlace privado para el 70 disponible.');
  }}/>}
  {!leads.length && <p>Primero confirmá una inscripción y asigná a esa persona como 70 desde Gestionar.</p>}
  {links.map(entry=>{
   const name=leads.find(lead=>lead.id===entry.lead)?.name || 'Persona asignada';
   const whatsapp=`Hola, ${name}. Te compartimos el resumen de «${title}»${starts&&ends?` (${date(starts)}${starts!==ends?` al ${date(ends)}`:''})`:''} para tu gestión como 70 de ASVO. Desde este enlace podés revisar los participantes y la logística, guardar un borrador y finalizar el informe de salida.\n\n${entry.link}\n\nEl enlace es privado y de uso personal. Por favor, no lo reenvíes.`;
   return <div className="brief-share-result" key={entry.lead}>
    <h3>{name}</h3>
    {entry.expires && <p className="muted">Enlace vigente hasta {new Intl.DateTimeFormat('es-CR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Costa_Rica'}).format(new Date(entry.expires))}.</p>}
    {entry.link ? <>
     <label>Enlace privado<input value={entry.link} readOnly onFocus={event=>event.currentTarget.select()}/></label>
     <div className="actions">
      <a className="button" href={entry.link} target="_blank" rel="noreferrer">Abrir resumen</a>
      <button type="button" disabled={revoking||pending} onClick={async()=>{try{await navigator.clipboard.writeText(entry.link!);setError('');setMessage('Enlace del resumen copiado.');}catch{setError('No se pudo copiar. Seleccioná el enlace para copiarlo manualmente.');}}}>Copiar enlace</button>
      <a className="button coord-button-primary" href={`https://wa.me/?text=${encodeURIComponent(whatsapp)}`} target="_blank" rel="noreferrer">Compartir por WhatsApp</a>
     </div>
    </> : <p role="status">Existe un enlace vigente anterior que no se puede recuperar. Podés seguir usando el enlace compartido originalmente o revocar los enlaces de esta salida antes de generar uno nuevo.</p>}
   </div>;
  })}
  {links.length>0 && <button type="button" className="coord-button-danger" disabled={revoking||pending} onClick={async()=>{
   if(revokeInFlight.current)return;
   revokeInFlight.current=true;setRevoking(true);setError('');setMessage('');
   try{const result=checkedFormResult(await revokeBrief(id));if(result.saved===true){setLinks([]);setMessage('Los enlaces del resumen fueron revocados.');}else setError(result.error||'No se pudo confirmar la revocación. Volvé a intentarlo.');}
   catch{setError('No se pudieron revocar los enlaces. Volvé a intentarlo.');}
   finally{revokeInFlight.current=false;setRevoking(false);}
  }}>{revoking?'Revocando…':'Revocar enlaces del resumen'}</button>}
  {error && <p className="note" role="alert">{error}</p>}
  <StatusRibbon message={message} onExpire={setMessage}/>
 </section>;
}
