import {createHash} from 'node:crypto';
import {headers,keys,contractVersion,profileVersion,units,unitLiteral,decisions} from './contract.mjs';
import {parseCsv} from './csv.mjs';
import {modelCompatibility} from './model-compatibility.mjs';
export const sha256=value=>createHash('sha256').update(value).digest('hex');
export const identity=(namespace,entity,reference)=>sha256(JSON.stringify([namespace,entity,reference]));
export function realDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const [y,m,d]=value.split('-').map(Number);if(y<1||m<1||m>12||d<1)return false;
 return d<=[31,(y%4===0&&(y%100!==0||y%400===0))?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
}
export function realTimestamp(value){
 const match=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/.exec(value);
 return !!match&&realDate(match[1])&&Number(match[2])<24&&Number(match[3])<60&&Number(match[4])<60&&(!match[6]||(Number(match[6])<=14&&Number(match[7])<60&&(Number(match[6])!==14||Number(match[7])===0)));
}
const dateFields=new Set(['inicio','fin','llegada','regreso','inicio_real','fin_real','limite_inscripcion']);
const timestamps=new Set(['recibida_en','presentado_en','actualizado_en','revisado_en']);
const booleanFields=new Set(['fechas_flexibles','transporte_propio','interes_70','es_70']);
const required={convocatorias:['titulo','lugar','unidad','actividad'],salidas:['convocatoria_ref','titulo','lugar','unidad','inicio','fin'],inscripciones:['salida_ref','identificacion','llegada','regreso'],informes:['salida_ref','responsable_inscripcion_ref','responsable_identificacion'],revisiones:['archivo','registro_ref','campo','motivo','estado_revision']};
const validStates={salidas:['borrador','abierta','confirmada','completada','cancelada'],inscripciones:['validación','revisión','espera','confirmada','rechazada','cancelada por coordinación','cancelada por voluntariado'],informes:['borrador','finalizado']};
/** Pure review. `files` contains immutable bytes supplied by the bounded local reader. No target adapter. */
export function planReview({files,namespace,integrity={verified:false},baseline=null}){
 if(typeof namespace!=='string'||!namespace.trim()||namespace.length>200)throw Error('ESPACIO_DE_NOMBRES_REQUERIDO');
 const findings=[],parsed={},reserved={inscripciones:[],revisiones:[]};
 const add=(category,code,entity='',reference='',field='',extra={})=>findings.push({category,code,entity,reference,field,...extra});
 const read=(path,entity)=>{
  if(!files[path]){add('estructural','ARCHIVO_REQUERIDO',entity,'','',{path});return [];}
  try{return parseCsv(files[path],headers[entity]).rows;}catch(e){add('estructural',e.code||'CSV_INVALIDO',entity,'','',{path,line:e.line,record:e.record,column:e.column});return [];}
 };
 for(const name of Object.keys(headers))parsed[name]=read(name+'.csv',name);
 for(const name of ['inscripciones','revisiones'])reserved[name]=read('reserva-documental/'+name+'.csv',name);
 const documents=Object.entries(files).filter(([path])=>path.startsWith('antecedentes/')&&path.endsWith('.json')).map(([path,bytes])=>{
  try{return {path,sha256:sha256(bytes),value:JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,''))};}catch{add('estructural','DECISION_JSON_INVALIDA','','','',{path});return {path,sha256:sha256(bytes),value:null};}
 });
 const decision=name=>documents.find(d=>d.path==='antecedentes/decisiones/'+decisions[name]);
 const decisionValue=name=>decision(name)?.value??{};
 const list=(value,field)=>{if(!Array.isArray(value)||value.some(v=>typeof v!=='string')){add('estructural','CONTRATO_DECISION_INVALIDO','','',field);return [];}return value;};
 for(const name of Object.keys(decisions))if(!decision(name))add('tecnico','EVIDENCIA_PERFIL_AUSENTE','','','',{decision:decisions[name]});
 const approvedOutings=new Set(list(decisionValue('outings').salidas,'salidas')),approvedRequests=new Set(list(decisionValue('requests').convocatorias,'convocatorias')),approvedReports=new Set(list(decisionValue('reports').informe_refs,'informe_refs'));
 const indexes={};
 const index=(rows,entity,scope)=>{
  const map=new Map();for(const r of rows){const ref=r.raw[keys[entity]];
   if(!ref||ref.trim()!==ref)add('estructural','REFERENCIA_INVALIDA',entity,ref||'',keys[entity],{scope,line:r.line});
   if(map.has(ref))add(scope==='reserva'?'reserva':'estructural','REFERENCIA_DUPLICADA',entity,ref,keys[entity],{scope});else map.set(ref,r);
  }return map;
 };
 for(const [entity,rows]of Object.entries(parsed))indexes[entity]=index(rows,entity,'principal');
 const reserveIndexes={};for(const [entity,rows]of Object.entries(reserved))reserveIndexes[entity]=index(rows,entity,'reserva');
 for(const entity of ['inscripciones','revisiones'])for(const ref of reserveIndexes[entity].keys())if(indexes[entity].has(ref))add('estructural','PRINCIPAL_RESERVA_SOLAPADOS',entity,ref);
 const reviewsFor=(entity,ref,field)=>parsed.revisiones.filter(r=>r.raw.archivo===entity+'.csv'&&r.raw.registro_ref===ref&&(!field||r.raw.campo===field));
 const relation=(entity,row,field,target,scope='principal')=>{
  const ref=row.raw[keys[entity]],value=row.raw[field];
  if(!value||!indexes[target]?.has(value))add('estructural',target==='inscripciones'&&reserveIndexes.inscripciones.has(value)?'DEPENDENCIA_DE_RESERVA':'REFERENCIA_HUERFANA',entity,ref,field,{scope,line:row.line});
  return indexes[target]?.get(value)?.raw;
 };
 for(const [entity,rows]of Object.entries(parsed))for(const row of rows){
  const r=row.raw,ref=r[keys[entity]];
  for(const field of [...(required[entity]||[]),'fuente_archivo','fuente_registro'])if(!r[field]?.trim())add('estructural','DATO_REQUERIDO',entity,ref,field,{line:row.line});
  for(const [field,value]of Object.entries(r)){
   if(value&&dateFields.has(field)&&!realDate(value))add('estructural','FECHA_INVALIDA',entity,ref,field,{line:row.line});
   if(value&&timestamps.has(field)&&!realTimestamp(value))add('estructural','TIMESTAMP_INVALIDO',entity,ref,field,{line:row.line});
   if(value&&booleanFields.has(field)&&!['si','no'].includes(value))add('estructural','BOOLEANO_INVALIDO',entity,ref,field);
   if(/^[\s\uFEFF]*[=+\-@]/u.test(value))add('advertencia','PRESENTACION_HOJA_CALCULO',entity,ref,field);
  }
  for(const [start,end]of [['inicio','fin'],['llegada','regreso'],['inicio_real','fin_real']])if(realDate(r[start]||'')&&realDate(r[end]||'')&&r[start]>r[end])add('estructural','RANGO_INVERTIDO',entity,ref,end);
  if(r.identificacion&&!/^\d+$/.test(r.identificacion))add('estructural','IDENTIFICACION_NO_TEXTUAL_DIGITOS',entity,ref,'identificacion');
  if(r.identificacion&&r.identificacion.length!==9)add('advertencia','IDENTIFICACION_HISTORICA_INTEGRA',entity,ref,'identificacion');
  if(validStates[entity]&&r.estado&&!validStates[entity].includes(r.estado))add('estructural','ESTADO_NO_RECONOCIDO',entity,ref,'estado');
  if(r.unidad&&!units.includes(r.unidad)){
   const allowed=decisionValue('units').valor_confirmado===unitLiteral&&Array.isArray(decisionValue('units').registros?.[entity+'.csv'])&&decisionValue('units').registros[entity+'.csv'].includes(ref)&&r.unidad===unitLiteral;
   add('tecnico',allowed?'UNIDAD_LITERAL_CONFIRMADA_FUERA_CATALOGO':'UNIDAD_FUERA_CATALOGO',entity,ref,'unidad',{literal:r.unidad,decision:allowed?decision('units')?.path:null});
  }
 }
 const unknown=(entity,row,field,approved,proof)=>{
  const ref=row.raw[keys[entity]];
  if(row.raw[field]===''){
   add(approved?'aceptado':'documental',approved?'DESCONOCIDO_HISTORICO_ACEPTADO':'DESCONOCIDO_SIN_RESPALDO',entity,ref,field,{decision:proof||null});
   if(entity==='inscripciones'&&field==='recibida_en')add('aceptado','RECEPCION_NULL_ADMITIDA_BASELINE_SIN_FIFO',entity,ref,field);
   else add('tecnico','MODELO_OPERATIVO_NO_PRESERVA_DESCONOCIDO',entity,ref,field);
  }
 };
 for(const row of parsed.convocatorias){
  unknown('convocatorias',row,'organizacion_solicitante',approvedRequests.has(row.raw.convocatoria_ref),decision('requests')?.path);
  if(approvedRequests.has(row.raw.convocatoria_ref)&&row.raw.organizacion_solicitante!=='')add('estructural','DECISION_CERRADA_DIFIERE','convocatorias',row.raw.convocatoria_ref,'organizacion_solicitante');
 }
 for(const row of parsed.salidas){
  relation('salidas',row,'convocatoria_ref','convocatorias');
  for(const field of ['cupo','estado','visibilidad','fechas_flexibles']){
   unknown('salidas',row,field,approvedOutings.has(row.raw.salida_ref),decision('outings')?.path);
   if(approvedOutings.has(row.raw.salida_ref)&&row.raw[field]!=='')add('estructural','DECISION_CERRADA_DIFIERE','salidas',row.raw.salida_ref,field);
  }
  const r=row.raw;if(r.cupo&&(!/^\d+$/.test(r.cupo)||!Number.isSafeInteger(Number(r.cupo))||Number(r.cupo)<1))add('estructural','CUPO_INVALIDO','salidas',r.salida_ref,'cupo');
  if(r.visibilidad&&!['publica','privada'].includes(r.visibilidad))add('estructural','VISIBILIDAD_INVALIDA','salidas',r.salida_ref,'visibilidad');
 }
 const peopleOuting=new Map();let individualPeriods=0;
 for(const row of parsed.inscripciones){
  const r=row.raw,ref=r.inscripcion_ref,o=relation('inscripciones',row,'salida_ref','salidas');
  for(const field of ['estado','recibida_en'])unknown('inscripciones',row,field,!!decision('derived')&&reviewsFor('inscripciones',ref,field).length>0,decision('derived')?.path);
  if(r.estado_original==='completada'&&r.estado==='confirmada'){
   const review=reviewsFor('inscripciones',ref,'estado').find(v=>v.raw.estado_revision==='resuelta'&&v.raw.decision&&v.raw.revisado_por&&v.raw.valor_original==='completada'&&v.raw.valor_propuesto==='confirmada');
   if(!decision('completed')||!review)add('estructural','EQUIVALENCIA_NO_RESPALDADA','inscripciones',ref,'estado');
   else add('aceptado','COMPLETADA_EQUIVALENCIA_SIN_EFECTOS','inscripciones',ref,'estado',{decision:decision('completed').path,revision:review.raw.revision_ref});
  }
  if(r.observaciones.length>500)add('tecnico','TEXTO_HISTORICO_SUPERA_FORMULARIO_ACTUAL','inscripciones',ref,'observaciones',{characters:r.observaciones.length});
  if(r.espacios_ofrecidos&&(!/^\d+$/.test(r.espacios_ofrecidos)||Number(r.espacios_ofrecidos)>100))add('estructural','ASIENTOS_INVALIDOS','inscripciones',ref,'espacios_ofrecidos');
  if(r.espacios_ofrecidos&&Number(r.espacios_ofrecidos)>0&&r.transporte_propio==='no')add('estructural','TRANSPORTE_CONTRADICTORIO','inscripciones',ref,'espacios_ofrecidos');
  if(r.transporte_propio==='si'&&!r.espacios_ofrecidos)add('aceptado','ASIENTOS_DESCONOCIDOS_SIN_INFERIR','inscripciones',ref,'espacios_ofrecidos');
  if(o&&(r.llegada!==o.inicio||r.regreso!==o.fin)){
   individualPeriods++;
   const evidence=[...reviewsFor('inscripciones',ref,'llegada'),...reviewsFor('inscripciones',ref,'regreso')];
   const outside=r.llegada<o.inicio||r.regreso>o.fin;
   add(evidence.length||!outside?'aceptado':'documental',evidence.length||!outside?'PERIODO_INDIVIDUAL_CONSERVADO':'PERIODO_INDIVIDUAL_SIN_CONTROL','inscripciones',ref,'llegada',{outside,revisions:evidence.map(v=>v.raw.revision_ref)});
  }
  const pk=JSON.stringify([r.salida_ref,r.identificacion]);if(peopleOuting.has(pk))add('documental','POSIBLE_DUPLICADO_PERSONA_SALIDA','inscripciones',ref,'identificacion',{otherReference:peopleOuting.get(pk)});else peopleOuting.set(pk,ref);
 }
 let responsibleCount=0,unknownLead=0;
 for(const row of parsed.informes){
  const r=row.raw,lead=relation('informes',row,'responsable_inscripcion_ref','inscripciones');relation('informes',row,'salida_ref','salidas');
  unknown('informes',row,'estado',approvedReports.has(r.informe_ref),decision('reports')?.path);
  if(approvedReports.has(r.informe_ref)&&r.estado!=='')add('estructural','DECISION_CERRADA_DIFIERE','informes',r.informe_ref,'estado');
  if(lead){
   if(lead.identificacion!==r.responsable_identificacion||lead.salida_ref!==r.salida_ref||lead.es_70!=='si')add('estructural','RESPONSABLE_INCOMPATIBLE','informes',r.informe_ref,'responsable_inscripcion_ref');
   else {responsibleCount++;if(!lead.estado){unknownLead++;add('tecnico','ROL70_HISTORICO_SIN_ESTADO_OPERATIVO','informes',r.informe_ref,'responsable_inscripcion_ref');}}
  }
 }
 for(const entity of ['asistencia','fotos'])if(parsed[entity].length)add('estructural','CAMBIO_DE_ALCANCE',entity);
 for(const row of parsed.asistencia){const r=row.raw,rep=relation('asistencia',row,'informe_ref','informes'),reg=relation('asistencia',row,'inscripcion_ref','inscripciones');if(rep&&reg&&(rep.salida_ref!==reg.salida_ref||r.identificacion!==reg.identificacion))add('estructural','ASISTENCIA_INCOMPATIBLE','asistencia',r.asistencia_ref);}
 for(const row of parsed.fotos){const r=row.raw;if(Boolean(r.convocatoria_ref)===Boolean(r.salida_ref))add('estructural','DESTINO_FOTO_INVALIDO','fotos',r.foto_ref);else relation('fotos',row,r.salida_ref?'salida_ref':'convocatoria_ref',r.salida_ref?'salidas':'convocatorias');}
 const closedControls=[];
 for(const d of documents){
  const value=d.value;if(!value||typeof value!=='object'||Array.isArray(value))continue;
  const absent=value.inscripcion_antecedente_ref||value.inscripcion_extension_ref||(d.path.endsWith('/Exclusion confirmada solicitud 51 Gabriela.json')?value.inscripcion_ref:null);
  if(absent){const retained=indexes.inscripciones.has(absent)||reserveIndexes.inscripciones.has(absent);closedControls.push({document:d.path,rule:'referencia_retirada_no_reinsertada',reference:absent,valid:!retained});if(retained)add('estructural','ANTECEDENTE_REINSERTADO','inscripciones',absent);}
 }
 for(const d of documents.filter(v=>v.path==='antecedentes/Antecedente informe 470 retirado.json')){
  const sourceId=d.value?.informe_original;
  if(typeof sourceId==='string'){
   const retained=parsed.informes.some(row=>row.raw.fuente_registro.split(';').some(part=>part.trim()==='Fila exportación='+sourceId));
   closedControls.push({document:d.path,rule:'informe_retirado_no_reinsertado_por_clave_fuente',sourceId,valid:!retained});
   if(retained)add('estructural','INFORME_RETIRADO_REINSERTADO','informes');
  }
 }
 for(const [file,refs]of Object.entries(decisionValue('units').registros||{}))if(Array.isArray(refs))for(const ref of refs){const entity=file.replace(/\.csv$/,''),row=indexes[entity]?.get(ref)?.raw;if(row&&row.unidad!==decisionValue('units').valor_confirmado)add('estructural','DECISION_CERRADA_DIFIERE',entity,ref,'unidad');}
 const classification={};
 for(const row of parsed.revisiones){
  const r=row.raw,entity=r.archivo.replace(/\.csv$/,'');
  if(!indexes[entity]?.has(r.registro_ref))add('estructural','REVISION_HUERFANA','revisiones',r.revision_ref,'registro_ref');
  if(!['pendiente','resuelta','excluida'].includes(r.estado_revision))add('estructural','ESTADO_REVISION_INVALIDO','revisiones',r.revision_ref,'estado_revision');
  if(entity==='inscripciones'&&r.campo==='estado'&&r.estado_revision==='resuelta'&&r.valor_original==='completada'&&r.valor_propuesto==='confirmada'){const target=indexes.inscripciones.get(r.registro_ref)?.raw;if(target&&(target.estado!=='confirmada'||target.estado_original!=='completada'))add('estructural','DECISION_CERRADA_DIFIERE','inscripciones',r.registro_ref,'estado');}
  if(r.estado_revision==='resuelta'&&(!r.decision||!r.revisado_por))add('estructural','DECISION_SIN_RESPALDO','revisiones',r.revision_ref,'decision');
  // A revision records evidence; a proposed value is never applied here.
  const target=indexes[entity]?.get(r.registro_ref)?.raw;
  let category=r.estado_revision==='resuelta'?'decision_cerrada':r.estado_revision==='excluida'?'exclusion_documentada':'pendiente_documental';
  if(r.estado_revision==='pendiente'&&target){
   if(findings.some(f=>f.entity===entity&&f.reference===r.registro_ref&&f.field===r.campo&&f.category==='aceptado'))category='desconocido_o_periodo_aceptado';
   if((r.campo==='inicio_real'||r.campo==='fin_real')&&realTimestamp(r.valor_original)&&r.valor_propuesto===target[r.campo])category='precision_original_conservada';
   if(r.campo==='convocatoria_ref'&&entity==='convocatorias'&&(approvedRequests.has(r.registro_ref)||documents.some(d=>d.value?.convocatoria_ref_reservada===r.registro_ref)))category='agrupacion_documental_confirmada';
  }
  classification[r.revision_ref]=category;
 }
 for(const [entity,rows]of Object.entries(reserved))for(const row of rows){
  for(const [field,value]of Object.entries(row.raw)){
   if(value&&dateFields.has(field)&&!realDate(value))add('reserva','FECHA_INVALIDA_EN_RESERVA',entity,row.raw[keys[entity]],field);
   if(value&&timestamps.has(field)&&!realTimestamp(value))add('reserva','TIMESTAMP_INVALIDO_EN_RESERVA',entity,row.raw[keys[entity]],field);
  }
  if(entity==='revisiones'&&(row.raw.archivo!=='inscripciones.csv'||!reserveIndexes.inscripciones.has(row.raw.registro_ref)))add('reserva','REVISION_RESERVA_HUERFANA',entity,row.raw.revision_ref);
 }
 const counts=Object.fromEntries(Object.entries(parsed).map(([name,rows])=>[name,rows.length]));
 const reserveCounts=Object.fromEntries(Object.entries(reserved).map(([name,rows])=>[name,rows.length]));
 if(baseline?.conteos_csv)for(const [name,count]of Object.entries(baseline.conteos_csv))if(counts[name]!==count)add('estructural','CONTEO_DIFIERE_DE_MANIFIESTO',name,'','',{expected:count,observed:counts[name]});
 const reservation=decisionValue('reservation');
 for(const [field,observed]of [['inscripciones_reserva',reserveCounts.inscripciones],['revisiones_reserva',reserveCounts.revisiones],['revisiones_principales',counts.revisiones]])if(reservation[field]!==undefined&&(Array.isArray(reservation[field])?reservation[field].length:reservation[field])!==observed)add('estructural','CONTEO_RESERVA_DIFIERE_DECISION','','',field,{expected:Array.isArray(reservation[field])?reservation[field].length:reservation[field],observed});
 if(Array.isArray(reservation.inscripciones_reserva)){const expected=reservation.inscripciones_reserva;const actual=[...reserveIndexes.inscripciones.keys()];if(expected.length!==new Set(expected).size||expected.length!==actual.length||expected.some(ref=>!reserveIndexes.inscripciones.has(ref)))add('estructural','REFERENCIAS_RESERVA_DIFIEREN_DECISION');}
 if(baseline?.reserva_documental){const b=baseline.reserva_documental;if(b.csv_principal!==counts.inscripciones||b.reserva!==reserveCounts.inscripciones||b.consolidadas!==counts.inscripciones+reserveCounts.inscripciones)add('estructural','BALANCE_RESERVA_INCORRECTO');}
 if(integrity.verified!==true)add('estructural','INTEGRIDAD_NO_VERIFICADA');
 for(const issue of integrity.issues||[])add('estructural',issue.code,'','','',{path:issue.path});
 const fingerprint=sha256(JSON.stringify(Object.entries(files).sort(([a],[b])=>a.localeCompare(b,'en')).map(([name,bytes])=>[name,sha256(bytes)])));
 const records=[];
 function makeRecord(entity,row,scope){
  const reference=row.raw[keys[entity]],blocking=findings.filter(f=>f.entity===entity&&f.reference===reference&&(f.category==='estructural'||f.category==='tecnico'));
  const values=Object.fromEntries(Object.entries(row.raw).map(([field,value])=>[field,value===''?null:value]));
  return {entity,reference,originId:identity(namespace,entity,reference),recordHash:sha256(JSON.stringify(row.raw)),scope,action:scope==='reserva'?'reservado':blocking.some(f=>f.category==='estructural')?'conflicto':blocking.length?'bloqueado_por_modelo':'crear_propuesto',comparisonPerformed:false,raw:row.raw,values,precision:Object.fromEntries(Object.entries(row.raw).filter(([field])=>dateFields.has(field)||timestamps.has(field)).map(([field,value])=>[field,value===''?'desconocida':dateFields.has(field)?'dia':'fecha_hora_con_zona'])),...(entity==='revisiones'?{reviewClassification:classification[reference]||'reserva'}:{}),operationalEffects:false};
 }
 for(const [entity,rows]of Object.entries(parsed))for(const row of rows)records.push(makeRecord(entity,row,'principal'));
 const reserveRecords=Object.entries(reserved).flatMap(([entity,rows])=>rows.map(row=>makeRecord(entity,row,'reserva')));
 const notChecked=['NO_COMPROBADO_CONTRA_DESTINO','Existencia/unicidad actual de personas en el padrón','Esquema, catálogo y restricciones desplegados','Correspondencias previas y diferencias contra entidades del destino','Triggers, procesos de fondo, persistencia y recuperación','Autorización de aplicación, publicación o efectos externos'];
 const modalityRefs=parsed.revisiones.filter(r=>r.raw.archivo==='inscripciones.csv'&&r.raw.campo==='llegada'&&r.raw.estado_revision==='pendiente').map(r=>r.raw.registro_ref);
 const summary={counts,reserve:reserveCounts,balance:{inscripciones:counts.inscripciones+reserveCounts.inscripciones,revisiones:counts.revisiones+reserveCounts.revisiones},responsibleLinksValid:responsibleCount,unknownLeadControls:unknownLead,individualPeriodRecords:individualPeriods,outsideBlockRecords:parsed.inscripciones.filter(r=>{const o=indexes.salidas.get(r.raw.salida_ref)?.raw;return o&&(r.raw.llegada<o.inicio||r.raw.regreso>o.fin);}).length,modalityUniquePeople:new Set(modalityRefs.map(ref=>indexes.inscripciones.get(ref)?.raw.identificacion).filter(Boolean)).size,modalityControls:parsed.revisiones.filter(r=>r.raw.archivo==='inscripciones.csv'&&r.raw.campo==='llegada'&&r.raw.estado_revision==='pendiente').length,modalityUniqueRegistrations:new Set(parsed.revisiones.filter(r=>r.raw.archivo==='inscripciones.csv'&&r.raw.campo==='llegada'&&r.raw.estado_revision==='pendiente').map(r=>r.raw.registro_ref)).size,reviewClassifications:Object.fromEntries([...new Set(Object.values(classification))].sort().map(k=>[k,Object.values(classification).filter(v=>v===k).length]))};
 return {plan:{contractVersion,profileVersion,namespace,identityScheme:'SHA-256(JSON([namespace, entity, reference])); independiente de la huella de versión',packageFingerprint:fingerprint,aplicable:false,target:{snapshot:null,comparisonPerformed:false,status:'NO_COMPROBADO_CONTRA_DESTINO'},integrity,summary,closedControls,modelCompatibility:{basis:'Código y migraciones locales, NO verificados contra destino',fields:modelCompatibility},decisions:documents.map(({path,sha256})=>({path,sha256,importAuthorization:false})),scope:{principalOnly:true,reserveApplicable:false,attendance:false,photos:false},records,reserve:{applicable:false,reason:'Reserva documental confirmada, no cola operativa',records:reserveRecords},notChecked},validation:{aplicable:false,structurallyValid:!findings.some(f=>f.category==='estructural'),findings,summary,notChecked}};
}
