import {uuid,formText,scalarInputErrors} from './form-input';
import {inputObject,placeVersion,placeToken} from './place-validation';
import type {FieldErrors} from './form-result';
export type PlaceSnapshot={format:1;placeId:string;version:string;name:string;path:{id:string;name:string;version:string}[];label:string;labelSource:'catalogue'|'custom';fields:{location:{value:string;sourceId:string;sourceVersion:string}};actor:string;incorporatedAt:string};
export type PlaceGroup={place_id:string|null;place_snapshot:PlaceSnapshot|null;location:string};
export type PlaceReference={id:string;name:string;version:string;label:string;path:{id:string;name:string}[]};
export const associationControls=['placeMode','placeId','placeVersion','placeConfirm','placeSourceVersion'] as const;
export function validatePlaceAssociation(form:FormData):FieldErrors{
 const errors=scalarInputErrors(form,associationControls),mode=formText(form,'placeMode')||'keep';
 if(!['keep','select','label','detach'].includes(mode))errors.placeMode='Elegí cómo gestionar el vínculo del lugar.';
 if(mode==='select'){
  if(!uuid(formText(form,'placeId')))errors.placeId='Seleccioná un lugar disponible.';
  if(!placeToken(formText(form,'placeVersion')))errors.placeId='Volvé a revisar la selección del lugar.';
 }
 if(['select','label','detach'].includes(mode)&&formText(form,'placeConfirm')!=='on')errors.placeConfirm='Confirmá el lugar y el texto que se guardarán.';
 return errors;
}
/** Only stored, approved identity/label. No live join, private notes or contacts. */
export function parsePlaceSnapshot(value:unknown):PlaceSnapshot|null{
 if(!inputObject(value)||value.format!==1||typeof value.placeId!=='string'||!uuid(value.placeId)||!placeVersion(value.version)||typeof value.name!=='string'||!value.name||typeof value.label!=='string'||!value.label||value.label.length>240||!['catalogue','custom'].includes(String(value.labelSource))||typeof value.actor!=='string'||typeof value.incorporatedAt!=='string'||!Number.isFinite(Date.parse(value.incorporatedAt))||!Array.isArray(value.path)||!value.path.length||!inputObject(value.fields)||!inputObject(value.fields.location))return null;
 const path:{id:string;name:string;version:string}[]=[];
 for(const node of value.path){if(!inputObject(node)||typeof node.id!=='string'||!uuid(node.id)||typeof node.name!=='string'||!node.name||!placeVersion(node.version))return null;path.push({id:node.id,name:node.name,version:node.version});}
 if(new Set(path.map(p=>p.id)).size!==path.length||path.at(-1)?.id!==value.placeId||path.at(-1)?.version!==value.version||value.fields.location.value!==value.label||value.fields.location.sourceId!==value.placeId||value.fields.location.sourceVersion!==value.version)return null;
 return {format:1,placeId:value.placeId,version:value.version,name:value.name,path,label:value.label,labelSource:value.labelSource==='custom'?'custom':'catalogue',actor:value.actor,incorporatedAt:value.incorporatedAt,fields:{location:{value:value.label,sourceId:value.placeId,sourceVersion:value.version}}};
}
export function placeReference(value:unknown):PlaceReference|null{
 const s=parsePlaceSnapshot(value);return s?{id:s.placeId,name:s.name,version:s.version,label:s.label,path:s.path.map(({id,name})=>({id,name}))}:null;
}
