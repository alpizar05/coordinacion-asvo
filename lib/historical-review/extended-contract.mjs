/** Closed runtime envelope. These contracts describe review, never permission to apply. */
import {placeProposalFingerprint} from './place-review.mjs';
import {headers,keys} from './contract.mjs';
import {identity,sha256,realDate,realTimestamp} from './plan.mjs';
export const archiveReviewVersion='asvo-archive-review-v1';
export const archiveTransformerVersion='asvo-archive-projection-v1';
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys)=>Object.keys(v).every(k=>keys.includes(k));
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/u.test(v);
export const historicalRelationTargets={salidas:[['convocatoria_ref','convocatorias']],inscripciones:[['salida_ref','salidas']],informes:[['salida_ref','salidas'],['responsable_inscripcion_ref','inscripciones']],asistencia:[['informe_ref','informes'],['inscripcion_ref','inscripciones']],fotos:[['convocatoria_ref','convocatorias'],['salida_ref','salidas']]};
const dates=new Set(['inicio','fin','llegada','regreso','inicio_real','fin_real','limite_inscripcion']);
const times=new Set(['recibida_en','presentado_en','actualizado_en','revisado_en']);
const bools=new Set(['fechas_flexibles','transporte_propio','interes_70','es_70']);
const ints=new Set(['cupo','espacios_ofrecidos','posicion']);
export function historicalField(name,literal){
 if(literal==='')return {literal,value:null,knowledge:'desconocido',precision:'desconocida'};
 let value=literal,precision='literal',valid=true;
 if(dates.has(name)){valid=realDate(literal);precision='dia';}
 else if(times.has(name)){valid=realTimestamp(literal);precision='fecha_hora_con_zona';}
 else if(bools.has(name)){valid=['si','no'].includes(literal);value=literal==='si';precision='booleano';}
 else if(ints.has(name)){valid=/^\d+$/.test(literal)&&Number.isSafeInteger(Number(literal));value=Number(literal);precision='entero';}
 return {literal,value:valid?value:null,knowledge:valid?'conocido':'no_resuelto',precision:valid?precision:'literal_no_interpretable'};
}
export function validateExtendedReview(value){try{return validate(value);}catch{return ['ENVOLVENTE_INVALIDA'];}}
function validate(value){
 const errors=[];if(!object(value)||!only(value,['archive','places'])||!object(value.archive)||!object(value.places))return ['ENVOLVENTE_INVALIDA'];
 const {archive:a,places:p}=value;
 if(!only(a,['version','transformerVersion','namespace','packageFingerprint','aplicable','comparisonPerformed','targetStatus','records','issues','sourceFindings','sourceStructurallyValid','reserve','decisions'])||!only(p,['version','namespace','packageFingerprint','aplicable','comparisonPerformed','candidates','correspondences','issues','proposalFingerprint','identityNote']))return ['CAMPOS_DE_ENVOLVENTE_INVALIDOS'];
 if(a.version!==archiveReviewVersion||a.transformerVersion!==archiveTransformerVersion||typeof a.namespace!=='string'||!a.namespace||!hash(a.packageFingerprint)||a.aplicable!==false||a.comparisonPerformed!==false||a.targetStatus!=='NO_COMPROBADO_CONTRA_DESTINO'||!Array.isArray(a.records)||!Array.isArray(a.issues)||a.reserve?.aplicable!==false||!Array.isArray(a.reserve?.originIds))return ['ARCHIVO_INVALIDO'];
 if(p.version!=='asvo-place-proposals-v1'||p.namespace!==a.namespace||p.packageFingerprint!==a.packageFingerprint||p.aplicable!==false||p.comparisonPerformed!==false||!Array.isArray(p.candidates)||!Array.isArray(p.correspondences))return ['ANEXO_INVALIDO'];
 const records=new Map();
 for(const r of a.records){
  if(!object(r)||!only(r,['originId','entity','reference','scope','revisionKey','raw','fields','relations','operationalEffects','operationalStatus','operationalUnit','attendanceAccredited','personMatch','reviewClassification'])||!Object.hasOwn(headers,r.entity)||typeof r.reference!=='string'||!object(r.raw)||!object(r.fields)||!Array.isArray(r.relations)||r.scope!=='principal'||r.operationalEffects!==false||r.attendanceAccredited!==false||r.operationalStatus!==null||r.operationalUnit!==null){errors.push('REGISTRO_INVALIDO');continue;}
  if(r.originId!==identity(a.namespace,r.entity,r.reference)||r.revisionKey!==sha256(JSON.stringify([r.originId,sha256(JSON.stringify(r.raw)),archiveTransformerVersion])))errors.push('IDENTIDAD_O_REVISION_INVALIDA');
  const columns=headers[r.entity];if(r.reference!==r.raw[keys[r.entity]])errors.push('REFERENCIA_ORIGINAL_INVALIDA');if(Object.keys(r.raw).length!==columns.length||Object.keys(r.fields).length!==columns.length)errors.push('CAMPOS_INVALIDOS');
  for(const name of columns){const f=r.fields[name];if(typeof r.raw[name]!=='string'||!object(f)||JSON.stringify(f)!==JSON.stringify(historicalField(name,r.raw[name]))||!only(f,['literal','value','knowledge','precision'])||f.literal!==r.raw[name]||!['conocido','desconocido','no_resuelto'].includes(f.knowledge)||typeof f.precision!=='string'||!['string','boolean','number'].includes(typeof f.value)&&f.value!==null||typeof f.value==='number'&&!Number.isSafeInteger(f.value)||f.knowledge!=='conocido'&&f.value!==null||f.literal===''&&(f.value!==null||f.knowledge!=='desconocido'))errors.push('VALOR_HISTORICO_INVALIDO');}
  if(r.entity==='inscripciones'&&(!object(r.personMatch)||!only(r.personMatch,['identification','volunteerId','status'])||r.personMatch.identification!==r.raw.identificacion||r.personMatch.volunteerId!==null||r.personMatch.status!=='NO_COMPROBADO_CONTRA_DESTINO'))errors.push('CORRESPONDENCIA_PERSONA_NO_AUTORIZADA');
  if(a.reserve.originIds.includes(r.originId))errors.push('RESERVA_EN_PRINCIPAL');records.set(r.originId,r);
 }
 for(const r of a.records){if(!Array.isArray(r?.relations))continue;for(const l of r.relations){const target=records.get(l.originId);if(!object(l)||!only(l,['field','targetEntity','reference','originId','status'])||typeof l.field!=='string'||typeof l.reference!=='string'||l.reference!==r.raw[l.field]||!Object.hasOwn(headers,l.targetEntity)||!['resuelta_entre_archivos','no_resuelta','dependencia_de_reserva','ambigua'].includes(l.status)||l.status==='resuelta_entre_archivos'&&(!target||target.entity!==l.targetEntity||target.reference!==l.reference)||l.status!=='resuelta_entre_archivos'&&l.originId!==null)errors.push('RELACION_INVALIDA');}}
 for(const r of a.records){const expected=r.entity==='revisiones'?(Object.hasOwn(headers,r.raw.archivo.replace(/\.csv$/u,''))?[['registro_ref',r.raw.archivo.replace(/\.csv$/u,'')]]:[]):historicalRelationTargets[r.entity]||[];if(r.relations.length!==expected.length||expected.some(([field,entity])=>r.relations.filter(l=>l.field===field&&l.targetEntity===entity).length!==1))errors.push('RELACIONES_REQUERIDAS_INVALIDAS');}
 const nodes=new Map();for(const n of p.candidates){if(!object(n)||!only(n,['candidateRef','name','path','parentCandidateRef','kind','active','placeId','status','issues','evidence'])||!hash(n.candidateRef)||nodes.has(n.candidateRef)||typeof n.name!=='string'||!n.name||!Array.isArray(n.path)||!n.path.length||n.path.some(s=>typeof s!=='string'||!s)||n.path.at(-1)!==n.name||n.kind!==null||n.active!==null||n.placeId!==null||n.status!=='NO_COMPROBADO_CONTRA_DESTINO'||n.candidateRef!==identity(a.namespace,'place-candidate',JSON.stringify(n.path)))errors.push('NODO_PROPUESTO_INVALIDO');nodes.set(n?.candidateRef,n);}
 for(const n of p.candidates){const parent=nodes.get(n.parentCandidateRef);if(n.parentCandidateRef===null?n.path.length!==1:!parent||JSON.stringify(parent.path)!==JSON.stringify(n.path.slice(0,-1)))errors.push('PADRE_PROPUESTO_INVALIDO');}
 const refs=new Set();for(const c of p.correspondences){const r=records.get(c?.originId),terminal=nodes.get(c?.terminalCandidateRef);if(!object(c)||!only(c,['reference','entity','recordReference','originId','field','original','path','terminalCandidateRef','placeId','placeVersion','decision','status','issues'])||!r||!['convocatorias','salidas','informes'].includes(c.entity)||c.entity!==r.entity||c.recordReference!==r.reference||c.field!==(c.entity==='informes'?'lugar_visitado':'lugar')||c.original!==r.raw[c.field]||refs.has(c.reference)||c.reference!==identity(a.namespace,'place-correspondence',JSON.stringify([c.entity,c.recordReference,c.field]))||c.placeId!==null||c.placeVersion!==null||c.decision!=='pendiente'||c.status!=='NO_COMPROBADO_CONTRA_DESTINO'||!Array.isArray(c.path)||c.terminalCandidateRef!==null&&(!terminal||JSON.stringify(terminal.path)!==JSON.stringify(c.path)))errors.push('CORRESPONDENCIA_LUGAR_INVALIDA');refs.add(c?.reference);}
 if(!hash(p.proposalFingerprint)||p.proposalFingerprint!==placeProposalFingerprint(p))errors.push('HUELLA_ANEXO_INVALIDA');
 return [...new Set(errors)];
}

export function isExtendedHistoricalReview(value){return validateExtendedReview(value).length===0;}
