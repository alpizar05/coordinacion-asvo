import {uuid} from './form-input';
import {validFormDate} from './form-dates.mjs';
import {placeKinds,placeTextFields,type PlaceKind,type PlaceOwnFields,type PlaceTextField,type PlaceField,type PlaceCreateCommand,type PlaceEditCommand,type PlaceMoveCommand,type PlaceStatusCommand} from './place-types';
import type {FieldErrors} from './form-result';
export const isPlaceKind=(value:unknown):value is PlaceKind=>typeof value==='string'&&placeKinds.some(k=>k===value);
export const placeVersion=(value:unknown):value is string=>typeof value==='string'&&/^[1-9]\d{0,18}$/.test(value)&&BigInt(value)<=9223372036854775807n;
export const placeToken=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
export function inputObject(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype;}
type Parsed<T>={data:T;fieldErrors?:never}|{data?:never;fieldErrors:FieldErrors<PlaceField>};
export function parsePlaceValues(value:unknown,complete=false):Parsed<PlaceOwnFields>{
 if(!inputObject(value))return {fieldErrors:{values:'Revisá los datos de la ficha.'}};
 const errors:FieldErrors<PlaceField>={},allowed=['name','kind','aliases','latitude','longitude',...placeTextFields];
 if(Object.keys(value).some(key=>!allowed.includes(key)))errors.values='La ficha contiene campos no permitidos.';
 if(complete&&allowed.some(key=>!Object.hasOwn(value,key)))errors.values='Enviá la ficha completa; los vacíos deben ser explícitos.';
 if(typeof value.name!=='string'||!value.name.trim()||value.name.length>240)errors.name='Ingresá un nombre de hasta 240 caracteres.';
 if(!isPlaceKind(value.kind))errors.kind='Seleccioná un tipo de lugar disponible.';
 const fields:Record<PlaceTextField,string|null>={shortName:null,description:null,technicalDescription:null,organizationLabel:null,internalNotes:null,province:null,canton:null,district:null,address:null,access:null,transport:null,food:null,lodging:null,equipment:null,source:null,verifiedOn:null};
 for(const key of placeTextFields){const v=value[key];if(v===undefined||v===null||v==='')continue;if(typeof v!=='string'||v.length>(key==='shortName'?240:5000))errors[key]='Revisá la longitud y el contenido del campo.';else fields[key]=v;}
 if(fields.verifiedOn&&!validFormDate(fields.verifiedOn))errors.verifiedOn='Indicá una fecha real AAAA-MM-DD o dejala vacía.';
 let aliases:string[]=[];
 if(value.aliases!==undefined){if(!Array.isArray(value.aliases)||value.aliases.length>20||!value.aliases.every((v:unknown)=>typeof v==='string'&&v.trim().length>0&&v.length<=240))errors.aliases='Ingresá hasta 20 nombres alternativos de hasta 240 caracteres.';else aliases=value.aliases.filter((v):v is string=>typeof v==='string');}
 const latitude=value.latitude??null,longitude=value.longitude??null;
 const coordinate=(v:unknown,max:number)=>v===null||(typeof v==='number'&&Number.isFinite(v)&&v>=-max&&v<=max);
 if(!coordinate(latitude,90))errors.latitude='Ingresá una latitud entre -90 y 90.';
 if(!coordinate(longitude,180))errors.longitude='Ingresá una longitud entre -180 y 180.';
 if((latitude===null)!==(longitude===null)){errors.latitude='Completá ambas coordenadas o dejá ambas vacías.';errors.longitude='Completá ambas coordenadas o dejá ambas vacías.';}
 if(Object.keys(errors).length||typeof value.name!=='string'||!isPlaceKind(value.kind)||(latitude!==null&&typeof latitude!=='number')||(longitude!==null&&typeof longitude!=='number'))return {fieldErrors:errors};
 return {data:{name:value.name.trim(),kind:value.kind,aliases,latitude,longitude,...fields}};
}
export function parsePlaceCommand(value:unknown,operation:'create'):Parsed<PlaceCreateCommand>;
export function parsePlaceCommand(value:unknown,operation:'update'):Parsed<PlaceEditCommand>;
export function parsePlaceCommand(value:unknown,operation:'move'):Parsed<PlaceMoveCommand>;
export function parsePlaceCommand(value:unknown,operation:'status'):Parsed<PlaceStatusCommand>;
export function parsePlaceCommand(value:unknown,operation:'create'|'update'|'move'|'status'):Parsed<PlaceCreateCommand|PlaceEditCommand|PlaceMoveCommand|PlaceStatusCommand>{
 if(!inputObject(value))return {fieldErrors:{values:'La operación no es válida.'}};
 const errors:FieldErrors<PlaceField>={};
 const allowed=operation==='create'?['creationIntent','parentId','active','expectedChainVersion','values']:operation==='update'?['id','expectedVersion','values']:operation==='move'?['id','expectedVersion','parentId','expectedChainVersion','confirmEligibilityImpact']:['id','expectedVersion','active','expectedChainVersion','confirmEligibilityImpact'];
 if(Object.keys(value).some(key=>!allowed.includes(key)))errors.values='La operación contiene campos no permitidos.';
 if(operation!=='create'){
  if(typeof value.id!=='string'||!uuid(value.id))errors.id='El lugar no es válido.';
  if(!placeVersion(value.expectedVersion))errors.expectedVersion='Falta una versión válida de la ficha.';
 }
 if(operation==='create'&&(typeof value.creationIntent!=='string'||!uuid(value.creationIntent)))errors.creationIntent='Falta una intención válida de creación.';
 if(operation==='create'||operation==='move')if(value.parentId!==null&&(typeof value.parentId!=='string'||!uuid(value.parentId)))errors.parentId='Seleccioná un lugar superior válido o ninguno.';
 if(operation==='create'||operation==='status')if(typeof value.active!=='boolean')errors.active='Indicá explícitamente si el lugar está activo.';
 if(operation==='create'){if(value.parentId===null?value.expectedChainVersion!==null:!placeToken(value.expectedChainVersion))errors.expectedChainVersion='Revisá la versión del superior.';}
 if(operation==='move'||operation==='status'){
  if(!placeToken(value.expectedChainVersion))errors.expectedChainVersion='Revisá la estructura antes de confirmar.';
  if(typeof value.confirmEligibilityImpact!=='boolean')errors.confirmEligibilityImpact='Revisá y confirmá el efecto de la operación.';
 }
 const parsed=operation==='create'||operation==='update'?parsePlaceValues(value.values,operation==='update'):null;
 if(parsed?.fieldErrors)Object.assign(errors,parsed.fieldErrors);
 if(Object.keys(errors).length)return {fieldErrors:errors};
 if(operation==='create'&&typeof value.creationIntent==='string'&&(value.parentId===null||typeof value.parentId==='string')&&typeof value.active==='boolean'&&(value.expectedChainVersion===null||typeof value.expectedChainVersion==='string')&&parsed?.data)return {data:{creationIntent:value.creationIntent.toLowerCase(),parentId:value.parentId?.toLowerCase()??null,active:value.active,expectedChainVersion:value.expectedChainVersion,values:parsed.data}};
 if(typeof value.id!=='string'||typeof value.expectedVersion!=='string')return {fieldErrors:{values:'La operación no es válida.'}};
 if(operation==='update'&&parsed?.data)return {data:{id:value.id.toLowerCase(),expectedVersion:value.expectedVersion,values:parsed.data}};
 if(operation==='move'&&(value.parentId===null||typeof value.parentId==='string')&&typeof value.expectedChainVersion==='string'&&typeof value.confirmEligibilityImpact==='boolean')return {data:{id:value.id.toLowerCase(),expectedVersion:value.expectedVersion,parentId:value.parentId?.toLowerCase()??null,expectedChainVersion:value.expectedChainVersion,confirmEligibilityImpact:value.confirmEligibilityImpact}};
 if(operation==='status'&&typeof value.active==='boolean'&&typeof value.expectedChainVersion==='string'&&typeof value.confirmEligibilityImpact==='boolean')return {data:{id:value.id.toLowerCase(),expectedVersion:value.expectedVersion,active:value.active,expectedChainVersion:value.expectedChainVersion,confirmEligibilityImpact:value.confirmEligibilityImpact}};
 return {fieldErrors:{values:'La operación no es válida.'}};
}
/** Metadata is not a user-editable control; preserve real field errors alongside it. */
export function placeInputFeedback(errors:FieldErrors<PlaceField>){
 const {id,expectedVersion,expectedChainVersion,creationIntent,values,...fieldErrors}=errors;
 const messages=[id,expectedVersion,expectedChainVersion,creationIntent,values].flatMap(value=>Array.isArray(value)?value:value?[value]:[]);
 return {error:messages.length?messages.join(' '):undefined,fieldErrors:Object.keys(fieldErrors).length?fieldErrors:undefined};
}
