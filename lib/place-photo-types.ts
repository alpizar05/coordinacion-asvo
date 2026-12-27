import {uuid} from './form-input';
import {inputObject,placeToken,placeVersion} from './place-validation';
import type {PlaceSelectionContext} from './place-types';
export type PlacePhotoContext=PlaceSelectionContext|{kind:'catalogue';id:string};
export type PlacePhotoSelection={anchorId:string;token:string};
export type PlacePhotoSnapshot={format:1;photoId:string;placeId:string;version:string;path:{id:string;name:string;version:string}[];alt:string;credit:string;authorized:true;actor:string;incorporatedAt:string};
export function parsePlacePhotoSelection(value:unknown):PlacePhotoSelection|null{if(!inputObject(value)||Object.keys(value).some(k=>!['anchorId','token'].includes(k))||typeof value.anchorId!=='string'||!uuid(value.anchorId)||!placeToken(value.token))return null;return {anchorId:value.anchorId,token:value.token};}
export function placePhotoFormSelection(form:FormData,name='placePhoto'):PlacePhotoSelection|undefined{const values=form.getAll(name);if(!values.length)return;let raw:unknown;try{raw=typeof values[0]==='string'?JSON.parse(values[0]):null;}catch{raw=null;}const parsed=parsePlacePhotoSelection(raw);if(values.length!==1||!parsed)throw Error('Selección de fotografía inválida');return parsed;}
export function parsePlacePhotoSnapshot(value:unknown):PlacePhotoSnapshot|null{
 if(!inputObject(value)||value.format!==1||typeof value.photoId!=='string'||!uuid(value.photoId)||typeof value.placeId!=='string'||!uuid(value.placeId)||!placeVersion(value.version)||typeof value.alt!=='string'||!value.alt.trim()||value.alt.length>240||typeof value.credit!=='string'||value.credit.length>150||value.authorized!==true||typeof value.actor!=='string'||typeof value.incorporatedAt!=='string'||!Number.isFinite(Date.parse(value.incorporatedAt))||!Array.isArray(value.path)||!value.path.length)return null;
 const path:{id:string;name:string;version:string}[]=[];for(const p of value.path){if(!inputObject(p)||typeof p.id!=='string'||!uuid(p.id)||typeof p.name!=='string'||!placeVersion(p.version))return null;path.push({id:p.id,name:p.name,version:p.version});}if(new Set(path.map(p=>p.id)).size!==path.length||!path.some(p=>p.id===value.placeId))return null;
 return {format:1,photoId:value.photoId,placeId:value.placeId,version:value.version,path,alt:value.alt,credit:value.credit,authorized:true,actor:value.actor,incorporatedAt:value.incorporatedAt};
}
