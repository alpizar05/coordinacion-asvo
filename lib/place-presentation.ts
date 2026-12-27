import type {FieldErrors} from './form-result';
import {placeTextFields,type PlaceKind} from './place-types';
import {parsePlaceCommand,placeInputFeedback} from './place-validation';
export const placeKindLabels:Record<PlaceKind,string>={conservation_area:'Área de conservación',protected_area:'Área silvestre protegida',sector:'Sector',station_project:'Estación o proyecto',education_site:'Centro educativo',community_site:'Sitio comunitario',other:'Otro'};
export const placeFieldLabels={name:'Nombre',kind:'Tipo',aliases:'Nombres alternativos',shortName:'Nombre corto',description:'Descripción',technicalDescription:'Ficha técnica',organizationLabel:'Organización',internalNotes:'Notas internas',province:'Provincia',canton:'Cantón',district:'Distrito',address:'Dirección',latitude:'Latitud',longitude:'Longitud',access:'Acceso',transport:'Transporte',food:'Alimentación',lodging:'Hospedaje',equipment:'Equipo recomendado',source:'Fuente',verifiedOn:'Fecha de verificación',parentId:'Lugar superior',active:'Estado propio',confirmEligibilityImpact:'Confirmación del impacto'};
/** FormData is untrusted: duplicate controls and File-as-text are not silently projected. */
export function placeFormInput(form:FormData,operation:'create'|'update'|'move'|'status'){
 const keys=['id','expectedVersion','creationIntent','parentId','expectedChainVersion','structureToken','active','confirmEligibilityImpact','name','kind','aliases','latitude','longitude',...placeTextFields];
 const data:Record<string,string>={};
 for(const key of keys){const values=form.getAll(key);if(values.length>1||values.some(v=>typeof v!=='string'))return {error:'El formulario contiene controles inválidos. Revisá los datos y volvé a intentar.'};if(typeof values[0]==='string')data[key]=values[0];}
 if(operation==='update'&&['name','kind','aliases','latitude','longitude',...placeTextFields].some(key=>!Object.hasOwn(data,key)))return {error:'La ficha está incompleta. Recargá antes de editar; no se borraron datos.'};
 const coordinate=(key:string)=>data[key]?.trim()?Number(data[key]):null;
 const values={...Object.fromEntries(placeTextFields.map(key=>[key,data[key]||null])),name:data.name,kind:data.kind,aliases:(data.aliases||'').split('\n').map(x=>x.trim()).filter(Boolean),latitude:coordinate('latitude'),longitude:coordinate('longitude')};
 const command=operation==='create'?{creationIntent:data.creationIntent,parentId:data.parentId||null,expectedChainVersion:data.expectedChainVersion||null,active:data.active==='true'?true:data.active==='false'?false:undefined,values}:operation==='update'?{id:data.id,expectedVersion:data.expectedVersion,values}:operation==='move'?{id:data.id,expectedVersion:data.expectedVersion,parentId:data.parentId||null,expectedChainVersion:data.structureToken,confirmEligibilityImpact:data.confirmEligibilityImpact==='on'}:{id:data.id,expectedVersion:data.expectedVersion,active:data.active==='true'?true:data.active==='false'?false:undefined,expectedChainVersion:data.structureToken,confirmEligibilityImpact:data.confirmEligibilityImpact==='on'};
 return {command};
}
export function validatePlaceForm(form:FormData,operation:'create'|'update'|'move'|'status'):{error?:string;fieldErrors?:FieldErrors}{
 const input=placeFormInput(form,operation);if(input.error)return {error:input.error};
 // Overloads preserve each domain contract; no broad cast or parallel validator.
 const result=operation==='create'?parsePlaceCommand(input.command,'create'):operation==='update'?parsePlaceCommand(input.command,'update'):operation==='move'?parsePlaceCommand(input.command,'move'):parsePlaceCommand(input.command,'status');
 return result.fieldErrors?placeInputFeedback(result.fieldErrors):{};
}
export function placesUrl({buscar='',tipo='',estado='',pagina=1}:{buscar?:string;tipo?:string;estado?:string;pagina?:number}={}){
 const query=new URLSearchParams();if(buscar)query.set('buscar',buscar);if(tipo)query.set('tipo',tipo);if(estado)query.set('estado',estado);if(pagina>1)query.set('pagina',String(pagina));return '/coordinacion/lugares'+(query.size?'?'+query:'');
}
