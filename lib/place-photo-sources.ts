import 'server-only';
import type {Transaction} from './registration';
import {digest,uuid} from './registration';
import {allows,type StaffPrincipal} from './authorization';
import {PhotoMutationError} from './photo-result';
import {placeLock,placePrincipal,placeChain,requirePlaceDetail,PlaceFailure,type PlaceDb} from './place-store';
import {authorizePlaceSelection} from './place-queries';
import {chainVersion} from './place-hierarchy';
import {parsePlacePhotoSelection,parsePlacePhotoSnapshot,type PlacePhotoContext,type PlacePhotoSelection,type PlacePhotoSnapshot} from './place-photo-types';
import {inputObject} from './place-validation';
import type {GalleryPhoto} from './outing-photo-gallery';
export type PhotoSource={kind:'outing'|'place';id:string;alt:string;credit:string;outingId?:string;version:string;sourceId:string|null;snapshot:PlacePhotoSnapshot|null};
function fail(message:string):never{throw new PhotoMutationError(message);}
export async function authorizePlacePhotoContext(tx:Transaction,user:StaffPrincipal,context:PlacePhotoContext,write=false){
 try{const principal=await placePrincipal(tx,user,write);if(inputObject(context)&&context.kind==='catalogue'){
 if(Object.keys(context).some(k=>!['kind','id'].includes(k))||!uuid(context.id)||!allows(principal,'places.photos.manage'))fail('No tenés permiso para gestionar fotografías de Lugares.');await requirePlaceDetail(tx,context.id);
 }else await authorizePlaceSelection(tx,principal,context);return principal;}catch(e){if(e instanceof PlaceFailure)fail(e.feedback.error||'No se pudo autorizar el lugar.');throw e;}
}
function token(path:Awaited<ReturnType<typeof placeChain>>,row:{id:string;place_id:string;version:string;position:number|null}){return digest(JSON.stringify([chainVersion(path),row.id,row.place_id,row.version,row.position]));}
/** Metadata only. File bytes are selected later, after these checks in the same transaction. */
export async function selectedPhotoSource(tx:Transaction,user:NonNullable<StaffPrincipal>,context:PlacePhotoContext,id:string,selection?:PlacePhotoSelection,expectedAnchor?:string|null,legacyCanOperate?:(unit:string)=>boolean):Promise<PhotoSource>{
 if(!uuid(id))fail('Elegí una fotografía válida.');
 if(selection){
  if(!parsePlacePhotoSelection(selection)||(expectedAnchor!==undefined&&selection.anchorId!==expectedAnchor))fail('El lugar vinculado cambió. Volvé a revisar las fotos de origen.');
  await authorizePlacePhotoContext(tx,user,context,true);await placeLock(tx,false);const path=await placeChain(tx,selection.anchorId);
  if(!path.length||path.some(p=>!p.active))fail('El lugar o un superior ya no está disponible para reutilizar fotografías.');
  if(context.kind==='catalogue'&&context.id!==selection.anchorId)fail('Revisá el lugar de destino.');
  const [p]=await tx<{id:string;place_id:string;version:string;position:number|null;alt:string;credit:string;authorized:boolean}[]>`select id,place_id,version::text,position,alt,credit,authorized from place_photos where id=${id} for share`;
  if(!p||p.position===null||!p.authorized||!path.some(n=>n.id===p.place_id)||token(path,p)!==selection.token)fail('La fotografía o su lugar de origen cambiaron. Revisá nuevamente la selección.');
  return {kind:'place',id,alt:p.alt,credit:p.credit,version:selection.token,sourceId:id,snapshot:{format:1,photoId:id,placeId:p.place_id,version:p.version,path:path.map(({id,name,version})=>({id,name,version})),alt:p.alt,credit:p.credit,authorized:true,actor:user.subject,incorporatedAt:new Date().toISOString()}};
 }
 const sourceUser=legacyCanOperate?user:await placePrincipal(tx,user,true);
 const [p]=await tx<{id:string;unit:string;source_place_photo:string|null;place_photo_snapshot:unknown;version:string;alt:string;credit:string;outing_id:string}[]>`select p.id,p.outing_id,p.alt,p.credit,o.unit,p.source_place_photo,p.place_photo_snapshot,md5(to_jsonb(p)::text) as version from outing_photos p join outings o on o.id=p.outing_id where p.id=${id} and p.position is not null for share of p,o`;
 if(!p||!(legacyCanOperate?legacyCanOperate(p.unit):allows(sourceUser,'photos.manage',{unit:p.unit})))fail('La foto ya no está disponible para tu unidad.');
 const snapshot=p.source_place_photo?parsePlacePhotoSnapshot(p.place_photo_snapshot):null;if(p.source_place_photo&&(!snapshot||snapshot.photoId!==p.source_place_photo))fail('La procedencia de la foto requiere revisión.');
 return {kind:'outing',id,alt:p.alt,credit:p.credit,outingId:p.outing_id,version:p.version,sourceId:p.source_place_photo,snapshot};
}
/** Copy references/approved derivatives, never re-upload an existing original. Fixed tables only. */
export async function insertSelectedPhoto(tx:Transaction,kind:'outing'|'request'|'place',target:string,position:number,source:PhotoSource,alt:string,credit:string,actor:string){
 const bytes=source.kind==='place'?tx`select original_item,original_drive,thumbnail,display_image from place_photos where id=${source.id}`:tx`select original_item,original_drive,thumbnail,display_image from outing_photos where id=${source.id}`;
 const snapshot=source.snapshot?tx.json(source.snapshot):null;
 if(kind==='outing')return tx`insert into outing_photos(outing_id,position,alt,credit,original_item,original_drive,thumbnail,display_image,source_place_photo,place_photo_snapshot) select ${target},${position},${alt},${credit},original_item,original_drive,thumbnail,display_image,${source.sourceId},${snapshot} from (${bytes}) p returning id`;
 if(kind==='request')return tx`insert into request_outing_photos(request_id,position,alt,credit,original_item,original_drive,thumbnail,display_image,source_place_photo,place_photo_snapshot) select ${target},${position},${alt},${credit},original_item,original_drive,thumbnail,display_image,${source.sourceId},${snapshot} from (${bytes}) p`;
 return tx`insert into place_photos(place_id,position,alt,credit,authorized,authorized_by,original_item,original_drive,thumbnail,display_image,source_place_photo,place_photo_snapshot) select ${target},${position},${alt},${credit},true,${actor},original_item,original_drive,thumbnail,display_image,${source.sourceId},${snapshot} from (${bytes}) p returning id`;
}
export function placePhotoPreview(id:string,anchor:string,context:PlacePhotoContext){const q=new URLSearchParams({anchor,kind:context.kind,v:'tarjeta'});if(context.kind==='create')q.set('unit',context.unit);else q.set('resource',context.id);return `/api/lugares/fotos/${id}?${q}`;}
export async function listPlacePhotos(db:PlaceDb,user:StaffPrincipal,context:PlacePhotoContext,anchor:string):Promise<{data:GalleryPhoto[];error?:never}|{data?:never;error:string}>{
 try{return {data:await db.begin('read only',async tx=>{await authorizePlacePhotoContext(tx,user,context);await placeLock(tx,false);if(!uuid(anchor))fail('Seleccioná primero un lugar.');const path=await placeChain(tx,anchor);if(!path.length||path.some(p=>!p.active))fail('El lugar o un superior no está disponible para reutilizar fotos.');if(context.kind==='catalogue'&&context.id!==anchor)fail('El lugar no coincide con el destino.');const rows=await tx<{id:string;place_id:string;version:string;position:number;alt:string;credit:string}[]>`select id,place_id,version::text,position,alt,credit from place_photos where place_id=any(${path.map(p=>p.id)}::uuid[]) and position is not null and authorized order by place_id,position,id`;return rows.map(p=>({id:p.id,alt:p.alt,credit:p.credit,title:`Lugar · versión ${p.version}`,location:path.slice(0,path.findIndex(n=>n.id===p.place_id)+1).map(n=>n.name).join(' › '),place:{anchorId:anchor,token:token(path,p)},previewSrc:placePhotoPreview(p.id,anchor,context)}));})};}catch(e){return {error:e instanceof PhotoMutationError?e.message:'No se pudo consultar la galería del lugar.'};}
}
/** Always private. No original/Graph bytes; authorization precedes derivative selection. */
export async function readPlacePhotoBytes(db:PlaceDb,user:StaffPrincipal,context:PlacePhotoContext,anchor:string,id:string,thumbnail:boolean){
 if(!user||!uuid(id)||!uuid(anchor))return null;try{return await db.begin(async tx=>{
  // Same resource -> grants -> catalogue order as destination mutations.
  if(context.kind==='outing')await tx`select id from outings where id=${context.id} for share`;
  if(context.kind==='request')await tx`select id from outings where request_id=${context.id} order by id for share`;
  await authorizePlacePhotoContext(tx,user,context,true);await placeLock(tx,false);const path=await placeChain(tx,anchor);if(!path.length||(context.kind!=='catalogue'&&path.some(p=>!p.active))||(context.kind==='catalogue'&&context.id!==anchor))return null;
  const [meta]=await tx<{place_id:string}[]>`select place_id from place_photos where id=${id} and position is not null and authorized`;if(!meta||!path.some(p=>p.id===meta.place_id))return null;
  const [content]=await tx`select case when ${thumbnail} then thumbnail else display_image end bytes from place_photos where id=${id} and position is not null and authorized`;return content?new Uint8Array(content.bytes):null;
 });}catch{return null;}
}
