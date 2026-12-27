'use client';
import {useState} from 'react';
import {OutingPlaceInformation} from '../../../outing-place-information';
import {informationTargets,type InformationTarget} from '../../../../../lib/place-information';
import {commonOutingFields} from '../../../../../lib/collection-fields';
export function CommonInformation({id,placeId,defaults}:{id:string;placeId?:string;defaults:Record<string,string>}){
 const [values,setValues]=useState(defaults),[apply,setApply]=useState<string[]>([]);
 function prepare(name:InformationTarget,value:string){setValues(v=>({...v,[name]:value}));setApply(a=>a.includes(name)?a:[...a,name]);}
 return <><p>Solo los campos seleccionados cambian en bloques editables que los heredan. Las condiciones antiguas de transporte, alimentación y hospedaje sin dato común permanecen propias del bloque.</p><div className="grid">{commonOutingFields.filter(f=>informationTargets.some(k=>k===f.name)).map(item=><div key={item.name}><label><input type="checkbox" name="apply" value={item.name} checked={apply.includes(item.name)} onChange={e=>setApply(v=>e.target.checked?[...v,item.name]:v.filter(n=>n!==item.name))}/> Actualizar {item.label.toLowerCase()}</label><label>{item.label}<textarea name={item.name} maxLength={5000} value={values[item.name]||''} onChange={e=>setValues(v=>({...v,[item.name]:e.target.value}))}/></label></div>)}</div><OutingPlaceInformation context={{kind:'request',id}} initialPlaceId={placeId} onApply={prepare}/></>;
}
