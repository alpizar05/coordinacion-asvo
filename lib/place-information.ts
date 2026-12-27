import {inputObject,placeToken,placeVersion} from './place-validation';
import {uuid,formText,scalarInputErrors} from './form-input';
import type {FieldErrors} from './form-result';
export const informationTargets=['requirements','logistics','transport_details','food_details','lodging_details'] as const;
export type InformationTarget=typeof informationTargets[number];
// Alternatives for one target are chosen explicitly; never concatenated or inherited by proximity.
export const informationSources=[{name:'description',target:'logistics',label:'Descripción'},{name:'access',target:'logistics',label:'Acceso'},{name:'equipment',target:'requirements',label:'Recomendaciones y equipo'},{name:'transport',target:'transport_details',label:'Transporte habitual'},{name:'food',target:'food_details',label:'Alimentación habitual'},{name:'lodging',target:'lodging_details',label:'Hospedaje habitual'}] as const;
export type InformationSource=typeof informationSources[number]['name'];
export type InformationChoice={target:InformationTarget;operation:'copy'|'clear';anchorId:string;chainVersion:string;sourceId:string;sourceVersion:string;sourceField:InformationSource;publicApproved:true};
export type InformationRecord={value:string;operation:'copy'|'clear';actor:string;incorporatedAt:string;source:null|{anchorId:string;path:{id:string;name:string;version:string}[];id:string;name:string;version:string;field:InformationSource}};
export type PlaceInformation=Partial<Record<InformationTarget,InformationRecord>>;
export type InformationProposal={anchorId:string;chainVersion:string;sources:{id:string;name:string;version:string;path:string;values:Record<InformationSource,string|null>}[]};
export const isInformationTarget=(v:string):v is InformationTarget=>informationTargets.some(k=>k===v);
export function informationInput(form:FormData):{choices:InformationChoice[];fieldErrors:FieldErrors}{
 const errors=scalarInputErrors(form,['placeInformation']);const raw=formText(form,'placeInformation');if(!raw)return {choices:[],fieldErrors:errors};
 if(raw.length>10000){errors.placeInformation='La selección supera el tamaño permitido.';return {choices:[],fieldErrors:errors};}
 let items:unknown;try{items=JSON.parse(raw);}catch{errors.placeInformation='Revisá los datos del lugar seleccionados.';return {choices:[],fieldErrors:errors};}
 if(!Array.isArray(items)||items.length>5){errors.placeInformation='Elegí como máximo un origen por campo.';return {choices:[],fieldErrors:errors};}
 const choices:InformationChoice[]=[],seen=new Set<string>();
 for(const item of items){if(!inputObject(item)||Object.keys(item).some(k=>!['target','operation','anchorId','chainVersion','sourceId','sourceVersion','sourceField','publicApproved'].includes(k))||typeof item.target!=='string'||!isInformationTarget(item.target)||seen.has(item.target)||!['copy','clear'].includes(String(item.operation))||item.publicApproved!==true){errors.placeInformation='Revisá la selección y confirmá su uso público.';continue;}
 seen.add(item.target);
 if(item.operation==='copy'&&(typeof item.anchorId!=='string'||!uuid(item.anchorId)||!placeToken(item.chainVersion)||typeof item.sourceId!=='string'||!uuid(item.sourceId)||!placeVersion(item.sourceVersion)||!informationSources.some(s=>s.name===item.sourceField&&s.target===item.target))){errors.placeInformation='Revisá el origen y la versión de cada campo.';continue;}
 choices.push({target:item.target,operation:item.operation==='clear'?'clear':'copy',anchorId:typeof item.anchorId==='string'?item.anchorId:'',chainVersion:typeof item.chainVersion==='string'?item.chainVersion:'',sourceId:typeof item.sourceId==='string'?item.sourceId:'',sourceVersion:typeof item.sourceVersion==='string'?item.sourceVersion:'',sourceField:informationSources.find(s=>s.name===item.sourceField)?.name??'description',publicApproved:true});}
 return {choices,fieldErrors:errors};
}
/** Runtime validation of stored provenance. Never passed to public consumers. */
export function parsePlaceInformation(value:unknown):PlaceInformation|null{
 if(!inputObject(value)||Object.keys(value).some(k=>!isInformationTarget(k)))return null;
 const result:PlaceInformation={};
 for(const name of informationTargets){const row=value[name];if(row===undefined)continue;if(!inputObject(row)||typeof row.value!=='string'||row.value.length>5000||!['copy','clear'].includes(String(row.operation))||typeof row.actor!=='string'||typeof row.incorporatedAt!=='string'||!Number.isFinite(Date.parse(row.incorporatedAt)))return null;
 if(row.operation==='clear'){if(row.value!==''||row.source!==null)return null;result[name]={value:'',operation:'clear',source:null,actor:row.actor,incorporatedAt:row.incorporatedAt};continue;}
 const s=row.source;if(!inputObject(s)||typeof s.id!=='string'||!uuid(s.id)||typeof s.anchorId!=='string'||!uuid(s.anchorId)||typeof s.name!=='string'||!placeVersion(s.version)||!informationSources.some(f=>f.name===s.field&&f.target===name)||!Array.isArray(s.path)||!s.path.length)return null;
 const path:{id:string;name:string;version:string}[]=[];for(const n of s.path){if(!inputObject(n)||typeof n.id!=='string'||!uuid(n.id)||typeof n.name!=='string'||!placeVersion(n.version))return null;path.push({id:n.id,name:n.name,version:n.version});}if(new Set(path.map(n=>n.id)).size!==path.length||path.at(-1)?.id!==s.anchorId||!path.some(n=>n.id===s.id&&n.version===s.version))return null;
 const field=informationSources.find(f=>f.name===s.field&&f.target===name)!.name;result[name]={value:row.value,operation:'copy',actor:row.actor,incorporatedAt:row.incorporatedAt,source:{id:s.id,name:s.name,anchorId:s.anchorId,version:s.version,field,path}};}
 return result;
}
