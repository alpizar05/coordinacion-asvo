import 'server-only';
import type postgres from 'postgres';
import {isDeepStrictEqual} from 'node:util';
import {allows,type StaffPrincipal} from './authorization';
import {historicalDocumentsQuery} from './historical-queries';
import {historicalId,type HistoricalScope,type HistoricalEntity} from './historical-reading';
import {historicalEditFields,historicalValue,validateHistoricalEdit,type HistoricalValues,type ManagedHistoricalEntity} from './historical-management-fields';
import {formText,scalarInputErrors,uuid} from './form-input';
import type {FormResult,FieldErrors} from './form-result';
import {digest,audit,eligible} from './registration';
import {registrationCoverage} from './registration-coverage';
import {registrationConsumesSeat,staffRegistrationTransition,assign70Transition,editRegistrationTransition,outingTransition,outingTransitionError,promotionTransition,outingIsOpen} from './workflow-transitions';
import {validateParticipation} from './registration-validation';
import {resolveOutingPlace,PlaceAssociationError} from './outing-place-association';
import {parsePlaceSnapshot,type PlaceGroup,type PlaceSnapshot,type PlaceReference} from './place-association';

type Db=postgres.Sql;type Tx=postgres.TransactionSql;
export const historyManagementActions=['editar','confirmar','espera','rechazar','cancelar','asignar70','retirar70','registrar-cola','abrir-gestion','cancelar-salida','completar'] as const;
export type HistoryManagementAction=typeof historyManagementActions[number];
type ManagedRow={course_completed:boolean;historical_completed:boolean;id:string;entity:ManagedHistoricalEntity;scope:HistoricalScope;namespace:string;batch_id:string;revision_id:string;raw:unknown;original_raw:unknown;volunteer_id:string|null;outing_id:string|null;management_version:string;management_conflict:boolean;overrides:HistoricalValues|null;places:PlaceSnapshot[]|null;queue_entered_at:Date|null};
type ManagementEvent={operation:string;reason:string;version:string;at:string};
export type HistoricalManagementView={courseCompleted?:boolean;historicalCompleted:boolean;id:string;entity:ManagedHistoricalEntity;scope:HistoricalScope;sourceRevision:string;version:string;current:HistoricalValues;original:HistoricalValues;outingId:string|null;place:PlaceReference|null;units:string[];events:ManagementEvent[];queueEnteredAt:string|null};
export type HistoryManagementResult=FormResult<string,{id:string;version:string;outcome:'saved'|'replayed'}>;
class ManagementFailure extends Error{readonly feedback:{error?:string;fieldErrors?:FieldErrors};constructor(feedback:{error?:string;fieldErrors?:FieldErrors}){super('Historical management rejected');this.feedback=feedback;}}
function fail(message:string):never{throw new ManagementFailure({error:message});}
function fieldsFail(fieldErrors:FieldErrors):never{throw new ManagementFailure({fieldErrors});}
const editable=(entity:HistoricalEntity):entity is ManagedHistoricalEntity=>['convocatorias','salidas','inscripciones'].includes(entity);
const value=(row:ManagedRow,key:string)=>historicalValue(row.raw,key);
async function authorize(tx:Tx,user:StaffPrincipal,write=false){
 if(!user?.subject)fail('No tenés permiso para gestionar estos registros.');
 const grants=write?await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject} for share`:await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${user.subject}`;
 if(!allows({subject:user.subject,grants},'history.manage'))fail('Solo Coordinación general puede gestionar el lote histórico.');return user.subject;
}
async function row(tx:Tx,id:string):Promise<ManagedRow>{
 const [r]=await tx<ManagedRow[]>`${historicalDocumentsQuery(tx,'management')} select d.*,m.overrides,m.places,m.queue_entered_at,
 (select e.parent_id from edges e join documents p on p.id=e.parent_id and p.batch_id=e.batch_id where e.child_id=d.id and e.batch_id=d.batch_id and p.entity='salidas' limit 1) outing_id
 from visible d left join asvo_history.management m on m.record_id=d.id where d.id=${id}`;
 if(!r||!editable(r.entity))fail('El registro no admite esta gestión.');if((await tx`select 1 from asvo_history.operational_links where record_id=${id}`).length)fail('La inscripción ya está vinculada a una salida operativa. Gestionála desde esa salida; el original histórico se conserva.');if(r.management_conflict)fail('El lote cambió después de la última edición. Revisá las versiones antes de continuar.');return r;
}
async function family(tx:Tx,outingId:string){const rows=await tx<ManagedRow[]>`${historicalDocumentsQuery(tx,'management')} select d.*,m.overrides,m.places,m.queue_entered_at,${outingId}::text outing_id from visible d left join asvo_history.management m on m.record_id=d.id where d.entity='inscripciones' and d.scope='principal' and exists(select 1 from edges e where e.child_id=d.id and e.batch_id=d.batch_id and e.parent_id=${outingId}) order by d.id`;if(rows.some(r=>r.management_conflict))fail('Una inscripción tiene cambios sobre otra versión del lote. Revisá esa fuente antes de gestionar cupos.');return rows;}
function currentValues(r:ManagedRow):HistoricalValues{
 if(!editable(r.entity))return {};
 return Object.fromEntries([...historicalEditFields[r.entity],'estado','es_70'].map(k=>[k,value(r,k)]));
}
async function placeGroup(tx:Tx,r:ManagedRow):Promise<PlaceGroup>{
 const location=value(r,'lugar')??'';if(r.places!==null){const first=r.places[0];return {location,place_id:first?.placeId??null,place_snapshot:first?{...first,label:location,fields:{location:{...first.fields.location,value:location}},...(r.places.length>1?{destinations:r.places.slice(1)}:{})}:null};}
 const source=await tx<{place_id:string;actor:string;created_at:Date;snapshot:{version:string;path:{id:string;name:string;version:string}[]}}[]>`select distinct l.place_id,l.snapshot,run.actor,run.created_at from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference join asvo_history.catalogue_history_runs run on run.id=d.run_id where run.completed and d.record_id=${r.id} and (d.principal_batch_id=${r.batch_id} or d.reserve_batch_id=${r.batch_id}) order by l.place_id`;
 const snapshots:PlaceSnapshot[]=source.map(p=>{const last=p.snapshot.path.at(-1);if(!last)fail('La copia de los lugares requiere revisión.');return {format:1,placeId:p.place_id,version:String(p.snapshot.version),name:last.name,path:p.snapshot.path.map(n=>({id:n.id,name:n.name,version:String(n.version)})),label:location,labelSource:'custom',fields:{location:{value:location,sourceId:p.place_id,sourceVersion:String(p.snapshot.version)}},actor:p.actor,incorporatedAt:p.created_at.toISOString()};});
 const first=snapshots[0];return {location,place_id:first?.placeId??null,place_snapshot:first?{...first,...(snapshots.length>1?{destinations:snapshots.slice(1)}:{})}:null};
}
function reference(s:PlaceSnapshot):PlaceReference{return {id:s.placeId,name:s.name,version:s.version,label:s.label,path:s.path.map(p=>({id:p.id,name:p.name})),...(s.destinations?.length?{destinations:s.destinations.map(reference)}:{})};}
export async function getHistoricalManagement(db:Db,user:StaffPrincipal,id:string):Promise<{data:HistoricalManagementView;error?:never}|{error:string;data?:never}>{
 if(!historicalId(id))return {error:'El registro no es válido.'};
 try{return {data:await db.begin('read only',async tx=>{await authorize(tx,user);const r=await row(tx,id);if(!editable(r.entity))fail('El registro no admite edición.');const group=await placeGroup(tx,r);
 const units=await tx<{name:string}[]>`select name from units order by name`,events=await tx<ManagementEvent[]>`select operation,reason,after_version::text version,happened_at::text at from asvo_history.management_events where record_id=${id} order by after_version desc limit 30`;
 return {courseCompleted:r.course_completed,historicalCompleted:r.historical_completed,id:r.id,entity:r.entity,scope:r.scope,sourceRevision:r.revision_id,version:r.management_version,current:currentValues(r),original:Object.fromEntries([...historicalEditFields[r.entity],'estado','es_70'].map(k=>[k,historicalValue(r.original_raw,k)])),outingId:r.outing_id,place:group?.place_snapshot?reference(group.place_snapshot):null,units:units.map(u=>u.name),events,queueEnteredAt:r.queue_entered_at?.toISOString()??null};})};}
 catch(e){return {error:e instanceof ManagementFailure?e.feedback.error||'Revisá los datos.':'No se pudo abrir la gestión. Comprobá que la migración 0015 esté aplicada en el entorno local.'};}
}
const stateSnapshot=(r:ManagedRow)=>({overrides:r.overrides??{},places:r.places,queueEnteredAt:r.queue_entered_at?.toISOString()??null});
async function write(tx:Tx,r:ManagedRow,patch:HistoricalValues,places:PlaceSnapshot[]|null,queue:Date|null,actor:string,reason:string,operation:string,intent:string,payload:string){
 const before=stateSnapshot(r),next={overrides:{...before.overrides,...patch},places,queueEnteredAt:queue?.toISOString()??null},version=String(BigInt(r.management_version)+1n);
 if(isDeepStrictEqual(before,next))fail('No hay cambios para guardar.');
 const changed=await tx`insert into asvo_history.management(record_id,entity,base_revision_id,scope,version,overrides,places,queue_entered_at,updated_by) values(${r.id},${r.entity},${r.revision_id},${r.scope},${version},${tx.json(next.overrides)},${places===null?null:tx.json(places)},${queue},${actor})
 on conflict(record_id) do update set version=excluded.version,overrides=excluded.overrides,places=excluded.places,queue_entered_at=excluded.queue_entered_at,updated_by=excluded.updated_by,updated_at=clock_timestamp() where asvo_history.management.version=${r.management_version}::bigint and asvo_history.management.base_revision_id=excluded.base_revision_id returning record_id`;
 if(!changed.length)fail('El registro cambió; recargá la gestión antes de guardar.');
 await tx`insert into asvo_history.management_events(intent_id,record_id,actor,operation,reason,payload_hash,before_version,after_version,before_state,after_state) values(${intent},${r.id},${actor},${operation},${reason},${payload},${r.management_version},${version},${tx.json(before)},${tx.json(next)})`;
 await audit(tx,actor,'Gestión histórica: '+operation,r.id,JSON.stringify({reason,before,after:next,sourceRevision:r.revision_id,intent}));return version;
}
async function ensurePerson(tx:Tx,r:ManagedRow,outing:ManagedRow,coverage=true){
 if(!r.volunteer_id)fail('La inscripción necesita una persona vinculada antes de gestionar cupos.');
 const unit=value(outing,'unidad');if(!unit||!(await tx`select 1 from units where name=${unit}`).length)fail('La unidad de la salida necesita una decisión explícita del catálogo; no se sustituye el literal histórico.');
 if(!await eligible(tx,r.volunteer_id,unit))fail('La persona no pertenece a la unidad de esta salida.');
 const starts=value(r,'llegada'),ends=value(r,'regreso');if(!starts||!ends)fail('Completá las fechas de la inscripción antes de gestionar cupos.');
 if(coverage&&!await registrationCoverage(tx,r.volunteer_id,starts,ends))fail('No consta una póliza verificada que cubra las fechas inscritas.');
}
function seats(rows:ManagedRow[],self:string){
 const others=rows.filter(r=>r.id!==self);if(others.some(r=>!value(r,'estado')))fail('Hay inscripciones sin estado documentado. Definí su estado de gestión antes de asignar un cupo.');
 return others.filter(r=>registrationConsumesSeat(value(r,'estado')??'')).length;
}
async function promote(tx:Tx,outing:ManagedRow,actor:string,reason:string,intent:string,now:Date,exclude:string|null=null){
 const rows=await family(tx,outing.id),waiting=rows.filter(r=>r.id!==exclude&&value(r,'estado')==='espera');if(!waiting.length)return;
 if(!outingIsOpen(value(outing,'estado')??''))fail('La salida debe estar abierta o confirmada para promover la lista de espera.');
 const capacity=value(outing,'cupo');if(!capacity||rows.some(r=>!value(r,'estado')))fail('Completá cupo y estados pendientes antes de liberar cupos con lista de espera.');
 const received=(r:ManagedRow)=>value(r,'recibida_en')||r.queue_entered_at?.toISOString()||null;
 if(waiting.some(r=>!received(r)))fail('La cola tiene recepción desconocida. Usá «Registrar en cola de gestión» sin inventar su recepción histórica.');
 waiting.sort((a,b)=>Date.parse(received(a)??'')-Date.parse(received(b)??'')||a.id.localeCompare(b.id));
 let used=rows.filter(r=>registrationConsumesSeat(value(r,'estado')??'')).length;
 for(const candidate of waiting){if(used>=Number(capacity))break;await ensurePerson(tx,candidate,outing);await write(tx,candidate,{estado:promotionTransition.status},candidate.places,candidate.queue_entered_at,actor,reason,'promoción FIFO',digest(intent+':'+candidate.id).slice(0,8)+'-'+digest(intent+':'+candidate.id).slice(8,12)+'-4'+digest(intent+':'+candidate.id).slice(13,16)+'-a'+digest(intent+':'+candidate.id).slice(17,20)+'-'+digest(intent+':'+candidate.id).slice(20,32),digest(intent+candidate.id+now.toISOString()));used++;}
}
export async function manageHistorical(db:Db,user:StaffPrincipal,form:FormData,now=new Date()):Promise<HistoryManagementResult>{
 try{
  const id=formText(form,'id'),expected=formText(form,'expectedVersion'),sourceRevision=formText(form,'sourceRevision'),intent=formText(form,'intentId'),op=formText(form,'operation'),reason=formText(form,'reason');
  if(!historicalId(id)||!historicalId(sourceRevision)||!uuid(intent)||!/^\d+$/.test(expected)||!historyManagementActions.some(a=>a===op))fail('La operación o su versión no son válidas.');
  const scalar=scalarInputErrors(form,['id','expectedVersion','sourceRevision','intentId','operation','reason']);if(Object.keys(scalar).length)fieldsFail(scalar);
  if(!reason||reason.length>2000)fieldsFail({reason:'Indicá el motivo, hasta 2000 caracteres.'});
  const serial:[string,string][]=[...form].map(([k,v]):[string,string]=>{if(typeof v!=='string')fail('No se admiten archivos en esta gestión.');return [k,v];}).sort((a,b)=>a[0].localeCompare(b[0]));const payload=digest(JSON.stringify(serial));
  return await db.begin(async tx=>{
   const actor=await authorize(tx,user,true);let r=await row(tx,id);await tx`select pg_advisory_xact_lock(hashtextextended(${'history-management:'+(r.outing_id??r.id)},0))`;r=await row(tx,id);
   const [receipt]=await tx<{record_id:string;actor:string;payload_hash:string;after_version:string}[]>`select record_id,actor,payload_hash,after_version::text from asvo_history.management_events where intent_id=${intent}`;
   if(receipt){if(receipt.record_id!==id||receipt.actor!==actor||receipt.payload_hash!==payload)fail('Este intento ya corresponde a otra operación. Recargá la gestión.');return {saved:true,id,version:receipt.after_version,outcome:'replayed'} as const;}
   if(r.management_version!==expected||r.revision_id!==sourceRevision)fail('El registro o su fuente cambió desde que lo abriste. Recargá antes de guardar.');
   if(!editable(r.entity))fail('El documento no admite esta edición.');
   const allowed=new Set([...historicalEditFields[r.entity],...historicalEditFields[r.entity].map(n=>'clear_'+n),'estado','id','expectedVersion','sourceRevision','intentId','operation','reason','approveDates','placeMode','placeId','placeVersion','placeDestinations','placeConfirm','placeSourceVersion','placeModeControl','placeSearch','placeCandidate']);
   if([...form.keys()].some(k=>!allowed.has(k)))fail('La solicitud intenta cambiar campos o relaciones que deben conservarse.');
   let patch:HistoricalValues={},places=r.places,queue=r.queue_entered_at;
   const outing=r.entity==='salidas'?r:r.outing_id?await row(tx,r.outing_id):null;
   if(op==='editar'){
    const parsed=validateHistoricalEdit(form,r.entity,currentValues(r));if(Object.keys(parsed.errors).length)fieldsFail(parsed.errors);patch=parsed.patch;
    if(r.entity==='inscripciones'&&r.scope==='principal'&&patch.lugar!==undefined)fieldsFail({lugar:'El lugar de esta inscripción corresponde a su salida; gestioná el destino desde ella.'});
    if(patch.unidad&&patch.unidad!==historicalValue(r.original_raw,'unidad')&&!(await tx`select 1 from units where name=${patch.unidad}`).length)fieldsFail({unidad:'Elegí una unidad existente o conservá el literal conciliado.'});
    if(r.entity!=='inscripciones'||r.scope==='reserva'){
     const location=patch.lugar!==undefined?patch.lugar??'':value(r,'lugar')??'',mode=formText(form,'placeMode')||'keep';
     if(mode!=='keep'&&location.length>240)fieldsFail({lugar:'Usá hasta 240 caracteres para una nueva asociación de lugar.'});
     const resolved=await resolveOutingPlace(tx,{actor,context:{kind:'historical',id:r.id},form,current:await placeGroup(tx,r),location});
     if(mode!=='keep'){const s=resolved.group.place_snapshot;if(s&&!parsePlaceSnapshot(s))fieldsFail({placeId:'Revisá la copia de los destinos.'});places=s?[{...s,destinations:undefined},...(s.destinations??[])]:[];}
    }
    if(r.entity==='salidas'&&patch.cupo){const entries=await family(tx,id),used=entries.filter(e=>registrationConsumesSeat(value(e,'estado')??'')).length;if(Number(patch.cupo)<used)fieldsFail({cupo:`Hay ${used} cupos ocupados documentados; el cupo no puede ser menor.`});}
    if(r.entity==='salidas'&&patch.unidad&&patch.unidad!==value(r,'unidad'))for(const entry of (await family(tx,id)).filter(e=>registrationConsumesSeat(value(e,'estado')??''))){if(!entry.volunteer_id||!await eligible(tx,entry.volunteer_id,patch.unidad))fieldsFail({unidad:'Una persona con cupo documentado no pertenece a esa unidad; revisá sus inscripciones antes de cambiarla.'});}
    if(r.entity==='inscripciones'){
     if(r.scope==='reserva'&&patch.estado!==undefined)fieldsFail({estado:'La reserva no tiene una salida documentada para iniciar una gestión de cupos.'});
     const datesChanged='llegada' in patch||'regreso' in patch;
     if(datesChanged&&outing){const flex=value(outing,'fechas_flexibles'),starts=value(outing,'inicio'),ends=value(outing,'fin');if(!flex||!starts||!ends)fail('Completá la modalidad y el periodo de la salida antes de cambiar las fechas inscritas.');
      const submitted=new FormData();submitted.set('starts',patch.llegada??value(r,'llegada')??'');submitted.set('ends',patch.regreso??value(r,'regreso')??'');const e=validateParticipation(submitted,{flexible:flex==='si',starts,ends},false,'submitted');const errors:FieldErrors={};if(e.starts)errors.llegada=e.starts;if(e.ends)errors.regreso=e.ends;if(Object.keys(errors).length)fieldsFail(errors);if(formText(form,'approveDates')!=='on')fieldsFail({approveDates:'Confirmá la revisión de las nuevas fechas.'});
      if(!outingIsOpen(value(outing,'estado')??''))fail('La salida debe estar abierta o confirmada para cambiar las fechas de participación.');
      await ensurePerson(tx,{...r,raw:{...currentValues(r),...patch}},outing);
      const transition=editRegistrationTransition(value(r,'estado')??'',true,'staff');if(transition.status&&transition.status!==value(r,'estado'))patch.estado=transition.status;
     }
     if(patch.estado==='espera')queue=now;
     if(patch.estado&&outing&&!outingIsOpen(value(outing,'estado')??''))fail('La salida debe estar abierta o confirmada antes de iniciar la gestión de su inscripción.');
     if(patch.estado&&registrationConsumesSeat(patch.estado)){if(!outing)fail('La reserva no tiene una salida documentada para asignar cupos.');await ensurePerson(tx,{...r,raw:{...currentValues(r),...patch}},outing);const capacity=value(outing,'cupo');if(!capacity||seats(await family(tx,outing.id),id)>=Number(capacity))fieldsFail({estado:'No hay un cupo conocido disponible para iniciar en revisión.'});}
    }
   }else if(r.entity==='inscripciones'){
    if(r.scope==='reserva'||!outing)fail('Esta inscripción de reserva no tiene salida documentada. Podés editar sus datos, pero no asignarle cupo o 70.');
    if(op==='registrar-cola'){if(value(r,'estado')!=='espera'||value(r,'recibida_en')||r.queue_entered_at)fail('Esta inscripción no requiere inicializar la cola de gestión.');queue=now;}
    else if(op==='asignar70'||op==='retirar70'){const d=assign70Transition(value(r,'estado')??'',value(outing,'estado')??'',op==='asignar70');if('error' in d)fail(d.error||'La acción no está disponible.');patch.es_70=op==='asignar70'?'si':'no';}
    else if(['confirmar','espera','rechazar','cancelar'].includes(op)){
     if(!value(r,'estado'))fail('La inscripción no tiene estado documentado. Definí su estado inicial en Editar inscripción antes de decidir sobre el cupo.');
     if(!value(outing,'estado'))fail('La salida no tiene estado documentado. Definí su estado inicial en Editar salida antes de gestionar cupos.');
     const d=staffRegistrationTransition(value(r,'estado')??'',value(outing,'estado')??'',op,reason);if('error' in d)fail(d.error||'La acción no está disponible.');patch.estado=d.status;
     if(d.status==='confirmada'){await ensurePerson(tx,r,outing);const capacity=value(outing,'cupo');if(!capacity||seats(await family(tx,outing.id),id)>=Number(capacity))fail('No hay un cupo conocido disponible. Completá el cupo y los estados pendientes de la salida.');}
     if(d.status==='espera'&&!value(r,'recibida_en')&&!queue)queue=now;
     if(d.status!=='confirmada')patch.es_70='no';
    }else fail('Esta acción no corresponde a una inscripción.');
   }else if(r.entity==='salidas'&&op==='abrir-gestion'){
    if(value(r,'estado')!=='borrador')fail('Solo puede abrirse la gestión de una salida en borrador. No se publica en el catálogo público.');patch.estado='abierta';
   }else if(r.entity==='salidas'&&(op==='completar'||op==='cancelar-salida')){
    if(!value(r,'estado'))fail('La salida no tiene estado documentado. Definí su estado inicial en Editar salida.');
    const entries=await family(tx,id),ends=value(r,'fin'),today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Costa_Rica',year:'numeric',month:'2-digit',day:'2-digit'}).format(now),decision=outingTransition(value(r,'estado')??'',op,{finished:!!ends&&ends<today,hasRegistrations:entries.length>0});
    if('error' in decision)fail(outingTransitionError(decision.error));if('noop' in decision||!decision.status)fail('No hay un cambio de estado disponible.');patch.estado=decision.status;
    if(op==='cancelar-salida')for(const child of entries.filter(e=>['revisión','confirmada','espera'].includes(value(e,'estado')??''))){const h=digest(intent+child.id);await write(tx,child,{estado:'cancelada por coordinación',es_70:'no'},child.places,child.queue_entered_at,actor,reason,'cancelación por salida',`${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`,payload);}
   }else fail('Esta acción no corresponde a este registro.');
   const version=await write(tx,r,patch,places,queue,actor,reason,op,intent,payload);
   if(r.entity==='inscripciones'&&outing&&patch.estado&&registrationConsumesSeat(value(r,'estado')??'')&&!registrationConsumesSeat(patch.estado))await promote(tx,outing,actor,reason,intent,now,patch.estado==='espera'?id:null);
   if(r.entity==='salidas'&&patch.cupo&&value(r,'cupo')&&Number(patch.cupo)>Number(value(r,'cupo')))await promote(tx,{...r,raw:{...currentValues(r),...patch}},actor,reason,intent,now);
   return {saved:true,id,version,outcome:'saved'} as const;
  });
 }catch(e){return e instanceof ManagementFailure?e.feedback:e instanceof PlaceAssociationError?{error:e.feedback.error||'Revisá los destinos seleccionados.',fieldErrors:e.feedback.fieldErrors}:{error:'No se pudo confirmar el guardado. Conservá los datos y reintentá; el mismo intento no se aplica dos veces.'};}
}
