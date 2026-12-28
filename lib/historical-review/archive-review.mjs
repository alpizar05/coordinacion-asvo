/** Pure archival projection. Never constructs operational entities or resolves a person. */
import {sha256} from './plan.mjs';
import {headers} from './contract.mjs';
import {proposePlaces} from './place-review.mjs';
import {validateExtendedReview,archiveReviewVersion,archiveTransformerVersion,historicalField,historicalRelationTargets} from './extended-contract.mjs';
export function extendReview(result){
 const plan=result.plan;
 if(!plan||plan.aplicable!==false||!Array.isArray(plan.records)||!Array.isArray(plan.reserve?.records)||plan.target?.comparisonPerformed!==false||plan.target?.snapshot!==null)throw Error('CONTRATO_BASE_DE_REVISION_INVALIDO');
 const index=new Map(),reserved=new Set(plan.reserve.records.map(r=>JSON.stringify([r.entity,r.reference]))),issues=[];
 for(const r of plan.records){
  if(r.scope!=='principal'||r.operationalEffects!==false||!Object.hasOwn(headers,r.entity)||!r.raw||Object.keys(r.raw).length!==headers[r.entity].length||headers[r.entity].some(f=>typeof r.raw[f]!=='string'))throw Error('REGISTRO_BASE_INVALIDO');
  const key=JSON.stringify([r.entity,r.reference]),list=index.get(key)||[];list.push(r);index.set(key,list);
 }
 for(const list of index.values())if(list.length>1)issues.push({code:'IDENTIDAD_DUPLICADA_EN_ORIGEN',originId:list[0].originId});
 const records=plan.records.map(r=>{
  const fields=Object.fromEntries(Object.entries(r.raw).map(([name,value])=>[name,historicalField(name,value)]));
  const links=(historicalRelationTargets[r.entity]||[]).map(([field,targetEntity])=>{
   const reference=r.raw[field],key=JSON.stringify([targetEntity,reference]),matches=index.get(key)||[],target=matches.length===1?matches[0]:null;
   const status=target?'resuelta_entre_archivos':reserved.has(key)?'dependencia_de_reserva':matches.length>1?'ambigua':'no_resuelta';
   if(!target&&reference)issues.push({code:'RELACION_HISTORICA_NO_RESUELTA',originId:r.originId,field,status});
   return {field,targetEntity,reference,originId:target?.originId||null,status};
  });
  if(r.entity==='revisiones'&&Object.hasOwn(headers,r.raw.archivo.replace(/\.csv$/u,''))){
   const targetEntity=r.raw.archivo.replace(/\.csv$/u,''),reference=r.raw.registro_ref,matches=index.get(JSON.stringify([targetEntity,reference]))||[];
   links.push({field:'registro_ref',targetEntity,reference,originId:matches.length===1?matches[0].originId:null,status:matches.length===1?'resuelta_entre_archivos':'no_resuelta'});
  }
  for(const [field,v]of Object.entries(fields))if(v.knowledge==='no_resuelto')issues.push({code:'VALOR_NO_INTERPRETABLE',originId:r.originId,field});
  return {originId:r.originId,entity:r.entity,reference:r.reference,scope:'principal',revisionKey:sha256(JSON.stringify([r.originId,r.recordHash,archiveTransformerVersion])),raw:{...r.raw},fields,relations:links,operationalEffects:false,operationalStatus:null,operationalUnit:null,attendanceAccredited:false,
   ...(r.entity==='inscripciones'?{personMatch:{identification:r.raw.identificacion,volunteerId:null,status:'NO_COMPROBADO_CONTRA_DESTINO'}}:{}),
   ...(r.entity==='revisiones'?{reviewClassification:r.reviewClassification}:{}),
  };
 });
 const recordIndex=new Map(records.map(r=>[r.originId,r]));
 for(const r of records.filter(r=>r.entity==='informes')){const lead=recordIndex.get(r.relations.find(l=>l.field==='responsable_inscripcion_ref')?.originId);if(lead&&(lead.raw.salida_ref!==r.raw.salida_ref||lead.raw.identificacion!==r.raw.responsable_identificacion))issues.push({code:'RESPONSABLE_HISTORICO_INCOMPATIBLE',originId:r.originId});}
 const archive={version:archiveReviewVersion,transformerVersion:archiveTransformerVersion,namespace:plan.namespace,packageFingerprint:plan.packageFingerprint,aplicable:false,comparisonPerformed:false,targetStatus:'NO_COMPROBADO_CONTRA_DESTINO',records,issues,sourceFindings:result.validation.findings,sourceStructurallyValid:result.validation.structurallyValid,reserve:{aplicable:false,counts:plan.summary.reserve,originIds:plan.reserve.records.map(r=>r.originId)},decisions:plan.decisions};
 const extended={archive,places:proposePlaces(plan)};const errors=validateExtendedReview(extended);if(errors.length)throw Error('CONTRATO_AMPLIADO_INVALIDO');
 return {...result,extended};
}

export {historicalField} from './extended-contract.mjs';
