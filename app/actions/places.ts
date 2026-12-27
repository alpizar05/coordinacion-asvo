'use server';
import {reviewPlaceInformation} from '../../lib/outing-place-information';
import {revalidatePath} from 'next/cache';
import {staff,allows} from '../../lib/auth';
import {sql} from '../../lib/db';
import {createPlace,editPlace,movePlace,setPlaceStatus} from '../../lib/place-management';
import {getPlace,listPlaces,previewPlaceStructure,selectPlaces} from '../../lib/place-queries';
import {placeFormInput} from '../../lib/place-presentation';
import type {PlaceSelectionContext,PlaceMutationResult} from '../../lib/place-types';
export async function savePlace(operation:'create'|'update'|'move'|'status',form:FormData):Promise<PlaceMutationResult>{
 const user=await staff();if(!user||!allows(user,'places.update'))return {error:'No tenés permiso para gestionar Lugares.'};
 if(!['create','update','move','status'].includes(operation))return {error:'La operación no está disponible.'};
 const input=placeFormInput(form,operation);if(input.error)return {error:input.error};
 const result=operation==='create'?await createPlace(sql,user,input.command):operation==='update'?await editPlace(sql,user,input.command):operation==='move'?await movePlace(sql,user,input.command):await setPlaceStatus(sql,user,input.command);
 if(result.saved===true){revalidatePath('/coordinacion/lugares');revalidatePath(`/coordinacion/lugares/${result.id}`);}
 return result;
}
export async function searchPlaceParents(query:string,page=1){
 const user=await staff();if(!user||!allows(user,'places.read'))return {error:'No tenés permiso para consultar Lugares.'};
 return listPlaces(sql,user,{query,page});
}
export async function loadPlaceParent(id:string){
 const user=await staff();if(!user||!allows(user,'places.read'))return {error:'No tenés permiso para consultar Lugares.'};
 const result=await getPlace(sql,user,id);return result.data?{data:{id:result.data.id,name:result.data.name,chainVersion:result.data.chainVersion,path:result.data.path.map(p=>p.name)}}:{error:result.error};
}
export async function reviewPlaceStructure(id:string,parentId:string|null){
 const user=await staff();if(!user||!allows(user,'places.read'))return {error:'No tenés permiso para consultar Lugares.'};
 return previewPlaceStructure(sql,user,id,parentId);
}

export async function findOutingPlaces(context:PlaceSelectionContext,query:string){
 const user=await staff();if(!user)return {error:'No tenés permiso para seleccionar lugares.'};return selectPlaces(sql,user,context,query);
}

export async function loadOutingPlaceInformation(context:PlaceSelectionContext,id:string){const user=await staff();if(!user)return {error:'No tenés permiso para revisar información de Lugares.'};return reviewPlaceInformation(sql,user,context,id);}
