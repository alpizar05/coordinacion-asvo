import {checkedFormResult,type FormResult} from './form-result';
import {uuid} from './form-input';
import {isPlaceKind,inputObject,placeToken,placeVersion} from './place-validation';
import type {ContextualPlaceOption,ContextualPlaceReview} from './contextual-place';
/** Only the payloads this flow consumes; never infer a confirmed creation from a message. */
export function checkedContextualCreation(value:unknown):FormResult<string,{id:string}>{
 const checked=checkedFormResult(value);if(checked.saved!==true)return checked;
 if(!inputObject(value)||(typeof value.id!=='string'||!uuid(value.id))||!placeVersion(value.version)||(value.outcome!=='created'&&value.outcome!=='replayed'))return {error:'No se pudo confirmar la ficha creada. Conservá la intención y revisá antes de reintentar.'};
 return {saved:true,id:value.id};
}
export function checkedContextualReview(value:unknown):ContextualPlaceReview|null{
 if(!inputObject(value)||!placeToken(value.token)||typeof value.total!=='number'||!Number.isSafeInteger(value.total)||value.total<0||!Array.isArray(value.matches)||value.matches.length>25||value.matches.length>value.total)return null;
 const matches=[];for(const item of value.matches){if(!inputObject(item)||(typeof item.id!=='string'||!uuid(item.id))||typeof item.name!=='string'||!item.name.trim()||!Array.isArray(item.path)||!item.path.length||!item.path.every((part:unknown)=>typeof part==='string'&&part.trim()))return null;const path:string[]=[];for(const part of item.path)if(typeof part==='string')path.push(part);matches.push({id:item.id,name:item.name,path});}
 return {token:value.token,total:value.total,matches};
}
export function checkedContextualOption(value:unknown):ContextualPlaceOption|null{
 if(!inputObject(value)||(typeof value.id!=='string'||!uuid(value.id))||typeof value.name!=='string'||!value.name.trim()||!isPlaceKind(value.kind)||!placeToken(value.selectionVersion)||!Array.isArray(value.path)||!value.path.length)return null;
 const path=[];for(const node of value.path){if(!inputObject(node)||(typeof node.id!=='string'||!uuid(node.id))||typeof node.name!=='string'||!node.name.trim())return null;path.push({id:node.id,name:node.name});}
 if(path[path.length-1].id!==value.id||new Set(path.map(n=>n.id)).size!==path.length)return null;
 return {id:value.id,name:value.name,kind:value.kind,selectionVersion:value.selectionVersion,path};
}
