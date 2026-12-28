import {uuid,formText,scalarInputErrors} from './form-input';
import {inputObject,placeVersion,placeToken} from './place-validation';
import type {FieldErrors} from './form-result';
type PlaceSnapshotBase={format:1;placeId:string;version:string;name:string;path:{id:string;name:string;version:string}[];label:string;labelSource:'catalogue'|'custom';fields:{location:{value:string;sourceId:string;sourceVersion:string}};actor:string;incorporatedAt:string};
export type PlaceSnapshot=PlaceSnapshotBase&{destinations?:PlaceSnapshotBase[]};
export const maxOutingPlaces=32;
export type PlaceGroup={place_id:string|null;place_snapshot:PlaceSnapshot|null;location:string};
export type PlaceReference={id:string;name:string;version:string;label:string;path:{id:string;name:string}[];destinations?:PlaceReference[]};
export const associationControls=['placeMode','placeId','placeVersion','placeConfirm','placeSourceVersion','placeDestinations'] as const;
export function validatePlaceAssociation(form:FormData):FieldErrors{
 const errors=scalarInputErrors(form,associationControls),mode=formText(form,'placeMode')||'keep';
 if(!['keep','select','label','detach'].includes(mode))errors.placeMode='Elegí cómo gestionar el vínculo del lugar.';
 if(mode==='select'){
  if(!uuid(formText(form,'placeId')))errors.placeId='Seleccioná un lugar disponible.';
  if(!placeToken(formText(form,'placeVersion')))errors.placeId='Volvé a revisar la selección del lugar.';
  if(!parsePlaceDestinations(formText(form,'placeDestinations'),formText(form,'placeId')))errors.placeId='Revisá los destinos: hasta 32 lugares distintos con su versión de selección.';
 }
 if(['select','label','detach'].includes(mode)&&formText(form,'placeConfirm')!=='on')errors.placeConfirm='Confirmá el lugar y el texto que se guardarán.';
 return errors;
}
/** Only stored, approved identity/label. No live join, private notes or contacts. */
function parseSinglePlaceSnapshot(value:unknown):PlaceSnapshotBase|null{
 if(!inputObject(value)||value.format!==1||typeof value.placeId!=='string'||!uuid(value.placeId)||!placeVersion(value.version)||typeof value.name!=='string'||!value.name||typeof value.label!=='string'||!value.label||value.label.length>240||!['catalogue','custom'].includes(String(value.labelSource))||typeof value.actor!=='string'||typeof value.incorporatedAt!=='string'||!Number.isFinite(Date.parse(value.incorporatedAt))||!Array.isArray(value.path)||!value.path.length||!inputObject(value.fields)||!inputObject(value.fields.location))return null;
 const path:{id:string;name:string;version:string}[]=[];
 for(const node of value.path){if(!inputObject(node)||typeof node.id!=='string'||!uuid(node.id)||typeof node.name!=='string'||!node.name||!placeVersion(node.version))return null;path.push({id:node.id,name:node.name,version:node.version});}
 if(new Set(path.map(p=>p.id)).size!==path.length||path.at(-1)?.id!==value.placeId||path.at(-1)?.version!==value.version||value.fields.location.value!==value.label||value.fields.location.sourceId!==value.placeId||value.fields.location.sourceVersion!==value.version)return null;
 return {format:1,placeId:value.placeId,version:value.version,name:value.name,path,label:value.label,labelSource:value.labelSource==='custom'?'custom':'catalogue',actor:value.actor,incorporatedAt:value.incorporatedAt,fields:{location:{value:value.label,sourceId:value.placeId,sourceVersion:value.version}}};
}
/** Additional terminals, never ancestor expansion; missing input preserves legacy single selection. */
export function parsePlaceDestinations(value:string,primary:string):{id:string;version:string}[]|null{
 if(!value)return [];if(value.length>12000)return null;
 let input:unknown;try{input=JSON.parse(value);}catch{return null;}
 if(!Array.isArray(input)||input.length>=maxOutingPlaces)return null;
 const seen=new Set([primary]),out:{id:string;version:string}[]=[];
 for(const item of input){if(!inputObject(item)||Object.keys(item).some(k=>!['id','version'].includes(k))||typeof item.id!=='string'||!uuid(item.id)||!placeToken(item.version)||seen.has(item.id))return null;seen.add(item.id);out.push({id:item.id,version:item.version});}return out;
}
export function parsePlaceSnapshot(value:unknown):PlaceSnapshot|null{
 const first=parseSinglePlaceSnapshot(value);if(!first||!inputObject(value))return null;
 if(value.destinations===undefined)return first;
 if(!Array.isArray(value.destinations)||value.destinations.length>=maxOutingPlaces)return null;
 const seen=new Set([first.placeId]),destinations:PlaceSnapshotBase[]=[];
 for(const item of value.destinations){if(!inputObject(item)||item.destinations!==undefined)return null;const parsed=parseSinglePlaceSnapshot(item);if(!parsed||seen.has(parsed.placeId))return null;seen.add(parsed.placeId);destinations.push(parsed);}
 return destinations.length?{...first,destinations}:first;
}
export function placeReference(value:unknown):PlaceReference|null{
 const s=parsePlaceSnapshot(value);return s?{id:s.placeId,name:s.name,version:s.version,label:s.label,path:s.path.map(({id,name})=>({id,name})),...(s.destinations?{destinations:s.destinations.map(d=>({id:d.placeId,name:d.name,version:d.version,label:d.label,path:d.path.map(({id,name})=>({id,name}))}))}:{})}:null;
}
