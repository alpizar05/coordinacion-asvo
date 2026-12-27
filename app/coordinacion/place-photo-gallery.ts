'use client';
import {loadPlacePhotoGallery} from '../actions/place-photos';
import type {PlaceSelectionContext} from '../../lib/place-types';
/** Only prepares a scoped query; never writes or stores files/tokens in browser storage. */
export function loadBoundPlacePhotos(form:HTMLFormElement|null,context:PlaceSelectionContext,initial?:string){
 const data=form?new FormData(form):null,mode=data?.get('placeMode');const anchor=mode==='select'?String(data?.get('placeId')||''):mode==='detach'?'':initial||'';
 return anchor?loadPlacePhotoGallery(context,anchor):Promise.resolve({error:'Seleccioná primero un lugar en Información general.'});
}
