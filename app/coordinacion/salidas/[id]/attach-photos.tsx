'use client';
import {loadPlacePhotoGallery} from '../../../actions/place-photos';
import {navigationSaved} from '../../navigation-position';

import { useRef,useState } from 'react';
import { StatusRibbon } from '../../../status-ribbon';
import { attachOutingPhoto } from '../../../photo-actions';
import type { GalleryPhoto } from '../../../../lib/outing-photo-gallery';
import {checkedFormResult,type FormResult} from '../../../../lib/form-result';
import { PhotoDialog, type PhotoChoice } from '../../photo-dialog';

export function AttachPhotos({ id, gallery, initial,placeId }: {
  id: string;placeId?:string; gallery: GalleryPhoto[]; initial?: { id: string; alt: string; credit: string };
}) {
  const photoOperation=useRef('');
  const [added,setAdded] = useState<string[]>([]);
  const [saved,setSaved] = useState('');
  async function save(photo: PhotoChoice):Promise<FormResult> {
    const form = new FormData();if(!photoOperation.current)photoOperation.current=crypto.randomUUID();form.set('photoOperation',photoOperation.current);
    form.set('alt',photo.alt); form.set('credit',photo.credit);
    if (photo.kind === 'upload') {
      form.set('action','agregar'); form.set('photo',photo.file); form.set('permission','on');
    } else {
      form.set('action',photo.kind === 'edit' ? 'editar' : 'galeria'); form.set('photoId',photo.id);if(photo.kind==='gallery'&&photo.place)form.set('placePhoto',JSON.stringify(photo.place));
    }
    const result = checkedFormResult(await attachOutingPhoto(id,form));
    if (result.saved !== true) return result;
    photoOperation.current='';
    navigationSaved();
    if (photo.kind === 'gallery') setAdded(current => [...current,photo.id]);
    setSaved(initial ? 'Datos de foto actualizados.' : 'Foto agregada.');
    return result;
  }
  return <><PhotoDialog operation="persist" loadPlaceGallery={placeId?()=>loadPlacePhotoGallery({kind:'outing',id},placeId):undefined} gallery={gallery} selected={added}
    initial={initial ? { kind: 'edit',...initial } : undefined} onSave={save} />
    <StatusRibbon message={saved} onExpire={setSaved} /></>;
}
