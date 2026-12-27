'use server';
import {revalidatePath} from 'next/cache';
import {staff} from '../../lib/auth';import {sql} from '../../lib/db';
import {listPlacePhotos} from '../../lib/place-photo-sources';
import type {PlacePhotoContext} from '../../lib/place-photo-types';
import {authorizePlacePhotoMutation,savePlacePhotoMutation} from '../../lib/place-photo-management';
import {withPhotoUploads,PhotoUploadError} from '../../lib/photo-upload-workflow';
import {preparePhoto,graphPhotoStore} from '../../lib/outing-photos';
import {PhotoMutationError} from '../../lib/photo-result';
import type {FormResult} from '../../lib/form-result';
import {field} from '../../lib/registration';
export async function loadPlacePhotoGallery(context:PlacePhotoContext,anchor:string){const user=await staff();if(!user)return {error:'No tenés permiso para consultar estas fotografías.'};return listPlacePhotos(sql,user,context,anchor);}
export async function savePlacePhoto(id:string,form:FormData):Promise<FormResult>{
 const user=await staff();if(!user)return {error:'No tenés permiso para gestionar fotografías.'};const file=form.get('photo');
 try{const result=await withPhotoUploads({sql,principal:user,scope:`place-photos:${id}`,form,files:field(form,'action')==='agregar'&&file instanceof File?[{key:'photo',file}]:[],store:graphPhotoStore(),prepare:preparePhoto,authorize:(tx,p)=>authorizePlacePhotoMutation(tx,id,p),validate:(tx,p)=>savePlacePhotoMutation(tx,id,form,p,{preflightOnly:true}),commit:async(tx,p,uploads,version)=>{if(typeof version!=='string')throw new PhotoMutationError('No se pudo comprobar el guardado.');await savePlacePhotoMutation(tx,id,form,p,{expectedVersion:version,prepared:uploads.get('photo')});return {saved:true as const};}});revalidatePath(`/coordinacion/lugares/${id}`);return result;}
 catch(e){if(e instanceof PhotoUploadError)return e.kind==='provider'?{error:e.message}:{fieldErrors:{photo:Object.values(e.fieldErrors).flat()}};if(e instanceof PhotoMutationError)return {error:e.message,fieldErrors:e.fieldErrors};return {error:'No se pudo guardar. El archivo y sus datos se conservan para reintentar.'};}
}
