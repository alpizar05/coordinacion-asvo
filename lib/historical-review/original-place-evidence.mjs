/** Supplemental documentary evidence only; never a destination match or an application grant. */
import {identity} from './plan.mjs';
const fail=()=>{throw Error('EVIDENCIA_ORIGINAL_INVALIDA');};
export function originalPlaceEvidence(plan,evidence){
 const index=new Map();if(evidence===null)return index;
 if(!evidence||evidence.version!=='asvo-original-place-evidence-v1'||evidence.aplicable!==false||evidence.sourceFingerprint!==plan.packageFingerprint||!evidence.sources||typeof evidence.sources!=='object'||Array.isArray(evidence.sources)||!Array.isArray(evidence.rows))fail();
 for(const [file,hash]of Object.entries(evidence.sources))if(!file||file.startsWith('/')||file.split('/').some(p=>!p||p==='.'||p==='..')||/[\\:\0]/u.test(file)||typeof hash!=='string'||!/^[a-f0-9]{64}$/u.test(hash))fail();
 const records=new Map([...plan.records,...plan.reserve.records].filter(r=>r.entity==='inscripciones').map(r=>[r.reference,r]));
 for(const e of evidence.rows){const r=records.get(e?.registrationRef);if(!r||index.has(e.registrationRef)||r.originId!==e.originId||e.identification!==r.raw.identificacion||e.sourceReference!==r.raw.fuente_registro||!Object.hasOwn(evidence.sources,e.file)||!Number.isSafeInteger(e.row)||e.row<2||typeof e.place!=='string'||e.place.length>16000||e.other!==null&&typeof e.other!=='string')fail();
  if(e.kind==='request'){if(!e.sourceReference.startsWith(`Solicitudes de salida!A${e.row}:Q${e.row}; Timestamp=`)||typeof e.other!=='string')fail();}
  else if(e.kind==='report'){if(!e.sourceReference.startsWith(`Informes 2026!A${e.row}:M${e.row}; Fila exportación=`)||typeof e.authorizationFile!=='string'||!Object.hasOwn(evidence.sources,e.authorizationFile)||e.other!==null)fail();}else fail();
  index.set(e.registrationRef,e);
 }return index;
}
export function assignedPlaceAnnex(namespace,assignments,entityAssignments,pendingCatalogue=[]){
 const nodes=new Map();for(const a of [...assignments,...entityAssignments])for(const t of a.targets){let parent=null;for(let i=1;i<=t.path.length;i++){const path=t.path.slice(0,i),ref=identity(namespace,'place-candidate',JSON.stringify(path));if(!nodes.has(ref))nodes.set(ref,{candidateRef:ref,path,name:path.at(-1),parentCandidateRef:parent,placeId:null,catalogueApproved:false,evidence:[]});nodes.get(ref).evidence.push({reference:a.reference,originId:a.originId,decisionId:a.decisionId,kind:a.status==='LUGAR_DOCUMENTADO_EN_INFORME_DERIVADO'?'report':a.evidence?'assigned':'entity'});parent=ref;}}
 return {version:'asvo-assigned-place-annex-v1',aplicable:false,comparisonPerformed:false,candidates:[...nodes.values()].sort((a,b)=>a.candidateRef.localeCompare(b.candidateRef,'en')),correspondences:[...assignments,...entityAssignments],pendingCatalogue};
}

/** Explicit catalogue representation decisions do not approve creation, types or current activity. */
export function applyCatalogueRepresentation(candidates,decisions=[]){
 if(!Array.isArray(decisions))throw Error('DECISION_CATALOGO_INVALIDA');
 const ids=new Set(),paths=new Map();for(const d of decisions){if(!d||typeof d.id!=='string'||!d.id||ids.has(d.id)||!['ficha_padre_geografica','ficha_padre_estaciones','sede_compartida'].includes(d.representation)||d.authorizesDatabaseWrite!==false||typeof d.evidence!=='string'||!d.evidence||!Array.isArray(d.paths)||!d.paths.length)throw Error('DECISION_CATALOGO_INVALIDA');if(d.representation==='sede_compartida'&&(!Array.isArray(d.names)||d.names.length!==2||d.names.some(n=>typeof n!=='string'||!n||n!==n.trim())||new Set(d.names).size!==2))throw Error('DECISION_CATALOGO_INVALIDA');ids.add(d.id);for(const path of d.paths){if(!Array.isArray(path)||!path.length||path.some(x=>typeof x!=='string'||!x||x!==x.trim())||paths.has(JSON.stringify(path)))throw Error('DECISION_CATALOGO_INVALIDA');paths.set(JSON.stringify(path),d);}}
 return candidates.map(c=>paths.has(JSON.stringify(c.path))?{...c,catalogueRepresentation:paths.get(JSON.stringify(c.path)).representation,representationConfirmed:true,...(paths.get(JSON.stringify(c.path)).representation==='sede_compartida'?{confirmedNames:[...paths.get(JSON.stringify(c.path)).names]}:{})}:c);
}

/** Confirmed proposal metadata only. Does not approve writes or assert destination state. */
export function applyConfirmedCatalogue(candidates,confirmed,requireComplete=false){
 if(confirmed===undefined)return candidates;
 if(!Array.isArray(confirmed)||!confirmed.length)throw Error('CATALOGO_CONFIRMADO_INVALIDO');
 const index=new Map(),paths=new Set();for(const r of confirmed){if(!r||typeof r.candidateRef!=='string'||index.has(r.candidateRef)||!Array.isArray(r.path)||!r.path.length||r.path.some(x=>typeof x!=='string'||!x)||paths.has(JSON.stringify(r.path))||!['conservation_area','protected_area','sector','station_project','education_site','community_site','other'].includes(r.kind)||typeof r.active!=='boolean')throw Error('CATALOGO_CONFIRMADO_INVALIDO');index.set(r.candidateRef,r);paths.add(JSON.stringify(r.path));}
 if(requireComplete&&(index.size!==candidates.length||candidates.some(c=>!index.has(c.candidateRef))))throw Error('COBERTURA_CATALOGO_INCOMPLETA');
 return candidates.map(c=>{const r=index.get(c.candidateRef);if(!r)return c;if(JSON.stringify(r.path)!==JSON.stringify(c.path))throw Error('RUTA_CATALOGO_NO_COINCIDE');return {...c,kind:r.kind,active:r.active,classificationConfirmed:true,stateConfirmed:true,proposalOnly:true};});
}
