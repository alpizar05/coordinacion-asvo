/** Documentary proposals only. No destination adapter, master records or writes. */
import {identity,sha256} from './plan.mjs';
export const placesReviewVersion='asvo-place-proposals-v1';
export const placePathLimit=64;
export const placeProposalFingerprint=p=>sha256(JSON.stringify({version:p.version,namespace:p.namespace,candidates:p.candidates,correspondences:p.correspondences,issues:p.issues}));
const normalize=value=>value.normalize('NFC').trim().replace(/\s+/gu,' ');
export function proposePlaces(plan){
 const nodes=new Map(),correspondences=[],issues=[],occurrences=new Map(),reported=new Set();
 for(const r of plan.records){const key=JSON.stringify([r.entity,r.reference]);occurrences.set(key,(occurrences.get(key)||0)+1);}
 for(const record of plan.records){
  const field=record.entity==='informes'?'lugar_visitado':['convocatorias','salidas'].includes(record.entity)?'lugar':null;
  if(!field)continue;
  const original=record.raw[field],reference=identity(plan.namespace,'place-correspondence',JSON.stringify([record.entity,record.reference,field]));
  if(occurrences.get(JSON.stringify([record.entity,record.reference]))>1){if(!reported.has(reference)){issues.push({code:'ORIGEN_DUPLICADO_SIN_PROPUESTA_DE_LUGAR',correspondenceRef:reference});reported.add(reference);}continue;}
  const row={reference,entity:record.entity,recordReference:record.reference,originId:record.originId,field,original,path:[],terminalCandidateRef:null,placeId:null,placeVersion:null,decision:'pendiente',status:'NO_COMPROBADO_CONTRA_DESTINO',issues:[]};
  correspondences.push(row);if(!original){row.issues.push('LUGAR_DESCONOCIDO');continue;}
  const parts=original.split(/\s+[—–]\s+|\s+-\s+/u).map(normalize);
  if(parts.length>placePathLimit){row.issues.push('LIMITE_SEGMENTOS_PROPUESTA');continue;}
  if(parts.some(p=>!p||/^[—–]|[—–]$/u.test(p))){row.issues.push('SEPARADOR_O_SEGMENTO_AMBIGUO');continue;}
  if(parts.some(p=>/[—–]/u.test(p)))row.issues.push('SEPARADOR_NO_ESPACIADO_REVISAR');
  if(new Set(parts).size!==parts.length)row.issues.push('SEGMENTO_REPETIDO_REVISAR');
  if(/\s[-–]\s/u.test(original))row.issues.push('VARIANTE_SEPARADOR_REVISAR');
  if(parts.some(p=>p.length>240)){row.issues.push('NOMBRE_SUPERA_CATALOGO');continue;}
  let parent=null;
  for(let i=0;i<parts.length;i++){
   const path=parts.slice(0,i+1),candidateRef=identity(plan.namespace,'place-candidate',JSON.stringify(path));
   if(!nodes.has(candidateRef))nodes.set(candidateRef,{candidateRef,name:parts[i],path,parentCandidateRef:parent,kind:null,active:null,placeId:null,status:'NO_COMPROBADO_CONTRA_DESTINO',issues:['TIPO_ESTADO_E_IDENTIDAD_POR_REVISAR'],evidence:[]});
   const node=nodes.get(candidateRef);node.evidence.push({originId:record.originId,field,correspondenceRef:reference});parent=candidateRef;
  }
  row.path=parts;row.terminalCandidateRef=parent;
 }
 const byName=new Map();for(const node of nodes.values()){const list=byName.get(node.name)||[];list.push(node);byName.set(node.name,list);}
 for(const list of byName.values())if(list.length>1)for(const node of list)node.issues.push('HOMONIMO_O_RUTA_INCOMPLETA');
 for(const row of correspondences){if(row.path.some((_,i)=>nodes.get(identity(plan.namespace,'place-candidate',JSON.stringify(row.path.slice(0,i+1))))?.issues.includes('HOMONIMO_O_RUTA_INCOMPLETA')))row.issues.push('HOMONIMO_O_RUTA_INCOMPLETA');}
 for(const row of correspondences)for(const code of row.issues)issues.push({code,correspondenceRef:row.reference});
 const result={version:placesReviewVersion,namespace:plan.namespace,packageFingerprint:plan.packageFingerprint,aplicable:false,comparisonPerformed:false,candidates:[...nodes.values()].sort((a,b)=>a.candidateRef.localeCompare(b.candidateRef,'en')),correspondences,issues,proposalFingerprint:'',identityNote:'candidateRef identifica una propuesta de ruta; no un UUID maestro. Renombrar/reubicar exige correspondencia revisada, nunca fusión automática.'};
 result.proposalFingerprint=placeProposalFingerprint(result);return result;
}
