import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {PhotoMutationError} from './photo-result';
import {allows,type StaffPrincipal} from './authorization';
import {placePrincipal,placeLock,requirePlaceDetail,PlaceFailure,type PlaceDb} from './place-store';
import {authorizePlacePhotoContext,selectedPhotoSource,insertSelectedPhoto,placePhotoPreview} from './place-photo-sources';
import {placePhotoFormSelection} from './place-photo-types';
import {scalarInputErrors} from './form-input';
import {field,audit,uuid,type Transaction} from './registration';
import {validatePhoto} from './outing-form-validation';
import type {PhotoReference} from './photo-upload-workflow';
export async function authorizePlacePhotoMutation(tx:Transaction,id:string,user:NonNullable<StaffPrincipal>){if(!uuid(id)||!allows(await placePrincipal(tx,user,true),'places.photos.manage'))throw new PhotoMutationError('No tenés permiso para gestionar fotos del catálogo.');await authorizePlacePhotoContext(tx,user,{kind:'catalogue',id},true);}
export async function placePhotoVersion(tx:Transaction|PlaceDb,id:string){const[r]=await tx`select md5(p.version::text||coalesce((select jsonb_agg(jsonb_build_array(f.id,f.version,f.position) order by f.id)::text from place_photos f where f.place_id=p.id),'[]')) as version from places p where id=${id}`;return String(r?.version??'');}
export async function ownPlacePhotos(db:PlaceDb,user:StaffPrincipal,id:string){if(!user||!allows(user,'places.photos.manage'))return {error:'No tenés permiso.'};try{return {data:await db.begin('read only',async tx=>{await authorizePlacePhotoContext(tx,user,{kind:'catalogue',id});await placeLock(tx,false);const rows=await tx<{id:string;position:number;alt:string;credit:string}[]>`select id,position,alt,credit from place_photos where place_id=${id} and position is not null order by position`;return {version:await placePhotoVersion(tx,id),photos:rows.map(p=>({...p,previewSrc:placePhotoPreview(p.id,id,{kind:'catalogue',id})}))};})};}catch{return {error:'No se pudo consultar la galería propia.'};}}
export async function savePlacePhotoMutation(tx:Transaction,id:string,form:FormData,user:NonNullable<StaffPrincipal>,options:{preflightOnly?:boolean;expectedVersion?:string;prepared?:PhotoReference}={}){
 const scalar=scalarInputErrors(form,['version','action','photoId','alt','credit','permission','placePhoto','photoOperation']);if(Object.keys(scalar).length)throw new PhotoMutationError('Revisá los campos de la foto.',scalar);
 await authorizePlacePhotoMutation(tx,id,user);await placeLock(tx,true);const place=await requirePlaceDetail(tx,id),version=await placePhotoVersion(tx,id);
 if(field(form,'version')!==version||options.expectedVersion!==undefined&&options.expectedVersion!==version)throw new PhotoMutationError('El lugar o sus fotos cambiaron. Recargá y revisá antes de guardar.');
 const action=field(form,'action'),photoId=field(form,'photoId');if(!['agregar','galeria','editar','retirar','portada','subir','bajar'].includes(action))throw new PhotoMutationError('La acción no está disponible.');
 const errors=validatePhoto(form,{mode:action==='agregar'?'upload':'edit'});if(['agregar','editar','galeria'].includes(action)&&Object.keys(errors).length)throw new PhotoMutationError('Revisá los campos de la fotografía.',errors);
 const photos=await tx<{id:string;position:number;alt:string;credit:string}[]>`select id,position,alt,credit from place_photos where place_id=${id} and position is not null order by position for update`;
 if(['agregar','galeria'].includes(action)&&photos.length>=6)throw new PhotoMutationError('El lugar admite hasta seis fotos propias.');
 let source:Awaited<ReturnType<typeof selectedPhotoSource>>|undefined;
 if(action==='galeria'){let selection;try{selection=placePhotoFormSelection(form);}catch{throw new PhotoMutationError('Revisá la selección.',{photoId:'Seleccioná nuevamente una foto del lugar o superior.'});}if(!selection)throw new PhotoMutationError('Usá la galería explícita de Lugares.',{photoId:'Elegí una foto del lugar o un superior.'});source=await selectedPhotoSource(tx,user,{kind:'catalogue',id},photoId,selection,id);
 const[duplicate]=await tx`select 1 from place_photos p join place_photos s on s.id=${photoId} where p.place_id=${id} and p.position is not null and (p.id=s.id or p.source_place_photo=s.id or (s.original_drive is not null and s.original_item is not null and p.original_drive=s.original_drive and p.original_item=s.original_item))`;if(duplicate)throw new PhotoMutationError('Esa foto ya está en la galería propia.');}
 const index=photos.findIndex(p=>p.id===photoId);if(!['agregar','galeria'].includes(action)&&index<0)throw new PhotoMutationError('La foto ya no está disponible en este lugar.');
 if(options.preflightOnly)return version;
 const before=photos.map(p=>({...p}));
 if(action==='agregar'){if(!options.prepared)throw new PhotoMutationError('No se encontró el archivo preparado.');const p=options.prepared;await tx`insert into place_photos(place_id,position,alt,credit,authorized,authorized_by,original_item,original_drive,thumbnail,display_image)values(${id},${photos.length+1},${field(form,'alt')},${field(form,'credit')},true,${user.subject},${p.item},${p.drive},${p.thumbnail},${p.display})`;}
 else if(action==='galeria'&&source)await insertSelectedPhoto(tx,'place',id,photos.length+1,source,field(form,'alt'),field(form,'credit'),user.subject);
 else if(action==='editar'){if(photos[index].alt===field(form,'alt')&&photos[index].credit===field(form,'credit'))return version;await tx`update place_photos set alt=${field(form,'alt')},credit=${field(form,'credit')},version=version+1 where id=${photoId}`;}
 else if(action==='retirar'){await tx`update place_photos set position=null,version=version+1 where id=${photoId}`;await tx`update place_photos set position=position-1,version=version+1 where place_id=${id} and position>${photos[index].position}`;}
 else{const target=photos[action==='portada'?0:action==='subir'?index-1:index+1];if(!target||target.id===photoId)return version;await tx`update place_photos set position=case when id=${photoId} then ${target.position}::smallint else ${photos[index].position}::smallint end,version=version+1 where id in (${photoId},${target.id})`;}
 const after=await tx`select id,position,alt,credit from place_photos where place_id=${id} and position is not null order by position`;
 if(!isDeepStrictEqual(before,after)){await tx`update places set version=version+1,updated_at=clock_timestamp() where id=${id}`;await tx`insert into place_changes(place_id,actor,operation,before_version,after_version,changes)values(${id},${user.subject},'update',${place.version},${BigInt(place.version)+1n},${tx.json({photos:{before,after}})})`;await audit(tx,user.subject,'Actualizó fotografías de lugar',id,JSON.stringify({action,before,after}));}
 return version;
}
