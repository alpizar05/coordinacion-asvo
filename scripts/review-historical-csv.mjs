import {sha256} from '../lib/historical-review/plan.mjs';
import {safeRelative} from '../lib/historical-review/local-read.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {reviewAllHistory} from '../lib/historical-review/all-history.mjs';
import {csvPresentation} from '../lib/historical-review/csv.mjs';
/** Read-only local review. Intentionally no dotenv, DB, Graph, mail, DEMO or apply imports. */
import {resolve,dirname} from 'node:path';
import {existsSync,realpathSync,lstatSync} from 'node:fs';
import {readLocalPackage,unchangedPackage,inside} from '../lib/historical-review/local-read.mjs';
import {planReview} from '../lib/historical-review/plan.mjs';
import {parseCsv} from '../lib/historical-review/csv.mjs';
import {headers} from '../lib/historical-review/contract.mjs';
import {extendReview} from '../lib/historical-review/archive-review.mjs';
import {writeArtifacts} from '../lib/historical-review/artifacts.mjs';
export function main(args){
 const allHistory=args.includes('--all-history');if(args.filter(a=>a==='--all-history').length>1)throw Error('OPCION_REPETIDA');args=args.filter(a=>a!=='--all-history');
 const extended=args.includes('--extended');if(args.filter(a=>a==='--extended').length>1)throw Error('OPCION_REPETIDA');args=args.filter(a=>a!=='--extended');
 const values={};
 for(let i=0;i<args.length;i+=2){const name=args[i];if(!['--input','--output','--namespace','--place-decisions','--assignment-evidence','--evidence-root'].includes(name)||values[name]||!args[i+1]||args[i+1].startsWith('--'))throw Error('USO: --input DIRECTORIO --output CARPETA_NUEVA --namespace ORIGEN_ESTABLE');values[name]=args[i+1];}
 if(!values['--input']||!values['--output']||!values['--namespace'])throw Error('FALTAN_ARGUMENTOS');
 if(values['--place-decisions']&&!allHistory)throw Error('DECISIONES_REQUIEREN_HISTORIA_COMPLETA');
 if(Boolean(values['--assignment-evidence'])!==Boolean(values['--evidence-root'])||values['--assignment-evidence']&&!allHistory)throw Error('EVIDENCIA_REQUIERE_RAIZ_E_HISTORIA_COMPLETA');
 const source=realpathSync(resolve(values['--input'])),output=resolve(values['--output']);
 if(!existsSync(dirname(output))||existsSync(output)||inside(source,output)||inside(output,source)||inside(source,realpathSync(dirname(output))))throw Error('SALIDA_DEBE_SER_NUEVA_Y_FUERA_DEL_LOTE');
 const pkg=readLocalPackage(values['--input']);
 let result=planReview({...pkg,namespace:values['--namespace']});
 // The dictionary documents required fields, but cannot redefine the versioned header contract.
 try{const dict=parseCsv(pkg.files['diccionario-campos.csv'],['archivo','campo','requerido','instrucciones']);
  for(const [name,fields]of Object.entries(headers)){const actual=dict.rows.filter(r=>r.raw.archivo===name+'.csv').map(r=>r.raw.campo);if(JSON.stringify(fields)!==JSON.stringify(actual))throw Error('DICCIONARIO_NO_COINCIDE');}
 }catch{result.validation.findings.push({category:'estructural',code:'DICCIONARIO_NO_COINCIDE'});result.validation.structurallyValid=false;}
 result.validation.sourceFilesUnchanged=unchangedPackage(pkg);
 result.plan.sourceFilesUnchanged=result.validation.sourceFilesUnchanged;
 if(!result.validation.sourceFilesUnchanged){result.validation.structurallyValid=false;result.validation.findings.push({category:'estructural',code:'FUENTE_CAMBIO_DURANTE_REVISION'});}
 let supplemental=null;const checkExternal=()=>{if(!supplemental)return;const root=realpathSync(resolve(values['--evidence-root']));for(const [name,hash]of Object.entries(supplemental.sources??{})){if(!safeRelative(name))throw Error('RUTA_EVIDENCIA_INVALIDA');const path=resolve(root,name);if(!inside(root,realpathSync(path))||lstatSync(path).isSymbolicLink()||sha256(readFileSync(path))!==hash)throw Error('HUELLA_EVIDENCIA_NO_COINCIDE');}};if(values['--assignment-evidence']){supplemental=JSON.parse(readFileSync(values['--assignment-evidence'],'utf8'));checkExternal();}
 let full;if(allHistory){if(!result.validation.structurallyValid)throw Error('FUENTE_CON_ERRORES');full=reviewAllHistory(result.plan,pkg.files,values['--place-decisions']?JSON.parse(readFileSync(values['--place-decisions'],'utf8')):null,supplemental);checkExternal();if(supplemental)full.originalEvidenceSourcesUnchanged=true;}
 if(extended)result=extendReview(result);
 const folder=writeArtifacts(values['--output'],pkg.root,result);
 if(full?.placeAnnex){writeFileSync(resolve(folder,'anexo-lugares-asignados.json'),JSON.stringify(full.placeAnnex,null,2)+'\n',{mode:0o600,flag:'wx'});writeFileSync(resolve(folder,'jerarquia-lugares-asignados.txt'),full.placeAnnex.candidates.map(c=>c.path.join(' — ')).sort().join('\n')+'\n',{mode:0o600,flag:'wx'});}
 if(full){writeFileSync(resolve(folder,'historia-completa.json'),JSON.stringify(full,null,2)+'\n',{mode:0o600,flag:'wx'});writeFileSync(resolve(folder,'lugares-asignados.json'),JSON.stringify({version:full.version,sourceFingerprint:full.sourceFingerprint,aplicable:false,summary:full.summary,assignments:full.assignments,entityAssignments:full.entityAssignments,findings:full.findings},null,2)+'\n',{mode:0o600,flag:'wx'});writeFileSync(resolve(folder,'lugares-asignados.csv'),csvPresentation(full.assignments.flatMap(a=>(a.targets.length?a.targets:[null]).map(t=>({inscripcion_ref:a.registrationRef,ambito:a.scope,estado:a.status,lugar_original:a.original??'',otro_original:a.other??'',lugar_informe:a.documentedReportPlace??'',destino:t?.path.join(' — ')??'',salida_ref:a.linkedOutingRef??'',fuente:a.evidence?.file??'',fuente_registro:a.evidence?.sourceReference??'',decision:a.decisionId??'',uuid:''}))),['inscripcion_ref','ambito','estado','lugar_original','otro_original','lugar_informe','destino','salida_ref','fuente','fuente_registro','decision','uuid']),{mode:0o600,flag:'wx'});writeFileSync(resolve(folder,'lugares-asignados-entidades.csv'),csvPresentation(full.entityAssignments.flatMap(a=>(a.targets.length?a.targets:[null]).map(t=>({entidad:a.entity,registro_ref:a.recordReference,campo:a.field,lugar_original:a.original,destino:t?.path.join(' — ')??'',decision:a.decisionId??'',actividad:a.activity??'',uuid:''}))),['entidad','registro_ref','campo','lugar_original','destino','decision','actividad','uuid']),{mode:0o600,flag:'wx'});writeFileSync(resolve(folder,'resumen-historia-completa.md'),'# Revisión documental completa\n\n'+JSON.stringify(full.summary,null,2)+'\n\nAplicable: false. Reserva conservada como documentos, sin crear salidas. Ausencias de evidencia original no se rellenan con el lugar de la salida. Sin base ni importación.\n',{mode:0o600,flag:'wx'});}
 console.log(JSON.stringify({...(allHistory?{allHistory,fullSummary:full.summary}:{}),status:'REVISION_LOCAL_NO_APLICABLE',output:folder,aplicable:false,structurallyValid:result.validation.structurallyValid,counts:result.plan.summary.counts,reserve:result.plan.summary.reserve,sourceFilesUnchanged:result.validation.sourceFilesUnchanged,extended}));
 return result.validation.structurallyValid?0:2;
}
try{process.exitCode=main(process.argv.slice(2));}catch(error){console.error(JSON.stringify({status:'REVISION_NO_EJECUTADA',code:/^[A-Z_ :>\-]+$/.test(error.message)?error.message:'ERROR_LOCAL_DE_LECTURA_O_SALIDA',aplicable:false}));process.exitCode=1;}
