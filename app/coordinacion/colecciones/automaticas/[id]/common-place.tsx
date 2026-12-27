'use client';
import {useState} from 'react';
import {OutingPlacePicker} from '../../../outing-place-picker';
import type {PlaceReference} from '../../../../../lib/place-association';
export function CommonPlace({id,location,place}:{id:string;location:string;place:PlaceReference|null}){
 const [value,setValue]=useState(location),[apply,setApply]=useState(false);
 return <div><label><input type="checkbox" name="apply" value="location" checked={apply} onChange={e=>setApply(e.target.checked)}/> Actualizar estación o lugar</label><label>Estación o lugar<input name="location" value={value} onChange={e=>setValue(e.target.value)}/></label><OutingPlacePicker disabled={!apply} context={{kind:'request',id}} initial={place} location={value} onLocation={setValue}/></div>;
}
