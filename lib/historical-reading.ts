import {isActivityCategory,type ActivityCategory} from './activity-category';
import {validFormDate} from './form-dates.mjs';
export const historicalEntities=['convocatorias','salidas','inscripciones','informes','revisiones'] as const;
export type HistoricalEntity=typeof historicalEntities[number];
export type HistoricalScope='principal'|'reserva';
export const historicalLabels:Record<HistoricalEntity,string>={convocatorias:'Convocatorias',salidas:'Salidas',inscripciones:'Inscripciones',informes:'Informes',revisiones:'Revisiones'};
export const historicalId=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export const historicalText=(value:unknown,key:string):string=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&key in value&&typeof Reflect.get(value,key)==='string'?Reflect.get(value,key):'';
export type HistoricalCriteria={categoria:ActivityCategory|'';buscar:string;tipo:HistoricalEntity|'';ambito:HistoricalScope|'';desde:string;hasta:string;pagina:number;relacion:string;invalidRange:boolean};
export function historicalCriteria(input:Record<string,unknown>):HistoricalCriteria{
 const text=(key:string)=>typeof input[key]==='string'?input[key]:'';
 const requested=typeof input.pagina==='number'?input.pagina:Number(text('pagina')||1),from=text('desde'),to=text('hasta');
 const desde=validFormDate(from)?from:'',hasta=validFormDate(to)?to:'';
 return {categoria:isActivityCategory(input.categoria)?input.categoria:'',buscar:text('buscar').trim().slice(0,150),tipo:historicalEntities.find(v=>v===input.tipo)||'',ambito:input.ambito==='principal'||input.ambito==='reserva'?input.ambito:'',desde,hasta,pagina:Number.isSafeInteger(requested)&&requested>0&&requested<=100000?requested:1,relacion:historicalId(input.relacion)?input.relacion:'',invalidRange:!!desde&&!!hasta&&desde>hasta};
}
export type HistoricalWorkspace='convocatorias'|'inscripciones'|'informes';
export const historicalWorkspacePaths:Record<HistoricalWorkspace,string>={convocatorias:'/coordinacion/convocatorias',inscripciones:'/coordinacion/inscripciones',informes:'/coordinacion/informes'};
const recordPaths:Record<HistoricalEntity,string>={convocatorias:'/coordinacion/convocatorias',salidas:'/coordinacion/salidas',inscripciones:'/coordinacion/inscripciones',informes:'/coordinacion/informes',revisiones:'/coordinacion/revisiones'};
export function historicalRecordUrl(entity:HistoricalEntity,id:string){if(!historicalId(id))throw Error('Referencia histórica inválida.');return recordPaths[entity]+'/'+id;}
export function historicalWorkspaceCriteria(workspace:HistoricalWorkspace,input:Record<string,unknown>):HistoricalCriteria{
 const criteria=historicalCriteria(input);
 return {...criteria,tipo:workspace==='convocatorias'?(['convocatorias','salidas','revisiones'] as const).find(t=>t===criteria.tipo)||'salidas':workspace};
}
export function showHistoricalWorkspace(view:unknown,operationalCount:number,explicitOperationalFilters=false){return view==='historia'||(view!=='actual'&&operationalCount===0&&!explicitOperationalFilters);}
export function historicalUrl(criteria:Partial<HistoricalCriteria>={},path='/coordinacion/archivo'){
 if(!Object.values(historicalWorkspacePaths).includes(path)&&path!=='/coordinacion/archivo'&&!/^\/coordinacion\/(?:convocatorias|salidas|inscripciones|informes|revisiones)\/[a-f0-9]{64}$/.test(path))throw Error('Ruta histórica inválida.');
 const q=new URLSearchParams();if(Object.values(historicalWorkspacePaths).includes(path))q.set('vista','historia');
 for(const key of ['categoria','buscar','tipo','ambito','desde','hasta','relacion','pagina'] as const){const value=criteria[key];if(value&&!(key==='pagina'&&value===1))q.set(key,String(value));}return path+(q.size?'?'+q:'');
}
export function historicalDate(fields:unknown,...keys:string[]){for(const key of keys){if(!fields||typeof fields!=='object'||Array.isArray(fields))continue;const field=Reflect.get(fields,key);const value=historicalText(field,'value');if(validFormDate(value))return value;}return null;}
export function historicalTitle(raw:unknown,reference:string,parentTitle=''){return historicalText(raw,'titulo')||parentTitle||historicalText(raw,'lugar')||historicalText(raw,'lugar_visitado')||reference;}
export function historicalState(raw:unknown,completedHistorical=false){if(completedHistorical)return 'completada';return historicalText(raw,'estado')||historicalText(raw,'estado_original')||historicalText(raw,'estado_revision')||'Sin estado documentado';}
export function historicalSnapshotPath(value:unknown):string[]{if(!value||typeof value!=='object'||Array.isArray(value))return [];const path=Reflect.get(value,'path');if(!Array.isArray(path))return [];return path.map(p=>historicalText(p,'name')).filter(Boolean);}
