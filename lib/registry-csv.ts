import {historicalIdentification} from './form-input';
import {validFormDate} from './form-dates.mjs';
import {parse} from 'csv-parse/sync';
import type {ImportKind,ImportRow,ImportContext,ImportJson} from './registry-import-types';

function records(csv:string,required:string[]){
 if(typeof csv!=='string'||Buffer.byteLength(csv,'utf8')>150000)throw Error('El CSV supera 150 KB o no es texto.');
 return parse(csv,{columns:(headers:string[])=>{if(required.some(h=>!headers.includes(h))||new Set(headers).size!==headers.length)throw Error(`Encabezados requeridos: ${required.join(', ')}. No deben repetirse.`);return headers;},bom:true,skip_empty_lines:true,trim:true,info:true}) as {record:Record<string,string>;info:{lines:number}}[];
}
export function normalizeImportPhone(value:string){
 const text=value.trim();if(!text)return '';
 if(!/^\+?[0-9\s().-]+$/.test(text))return null;
 const digits=text.replace(/[^0-9]/g,'');return digits.length>=7&&digits.length<=15?(text.startsWith('+')?'+':'')+digits:null;
}
const parts=(value:string)=>value.split(/[;|\n]/).map(v=>v.trim()).filter(Boolean);
function uniquePhones(phones:string[]){const result=new Map<string,string>();for(const phone of phones){const key=phone.replace('+','');if(!result.has(key)||phone.startsWith('+'))result.set(key,phone);}return [...result.values()];}
export function parseRegistryCsv(csv:string,kind:ImportKind,context:ImportContext={}):{rows:ImportRow[]}|{message:string}{
 if(typeof csv!=='string'||!['volunteers','policies'].includes(kind))return {message:'Seleccioná un CSV de texto válido.'};
 if(!csv.trim())return {message:'Seleccioná un CSV con datos.'};
 let input:ReturnType<typeof records>,review:ReturnType<typeof records>=[],excluded:ReturnType<typeof records>=[];
 try{
  input=records(csv,kind==='volunteers'?['identificacion','nombre','primer_apellido','correo']:['identificacion','tipo','numero']);
  if(context.reviewCsv)review=records(context.reviewCsv,['identificacion','campo','detalle']);
  if(context.excludedCsv)excluded=records(context.excludedCsv,['identificacion','motivo']);
  if(input.some(r=>'estado_migracion'in r.record)&&(!context.reviewCsv||!context.excludedCsv))return {message:'La base completa requiere cargar también los CSV de revisión y exclusiones antes de previsualizar.'};
 }catch(error){return {message:error instanceof Error?error.message:'No se pudo leer el CSV. Revisá comillas, columnas y separadores.'};}
 if(!input.length)return {message:'El CSV no contiene filas de datos.'};
 const counts=new Map<string,number>();for(const {record:r}of input){const id=historicalIdentification(r.identificacion||''),key=kind==='policies'?id+'/'+r.numero:id;counts.set(key,(counts.get(key)||0)+1);}
 const rows:ImportRow[]=input.map(({record:r,info},i)=>{
  const id=historicalIdentification(r.identificacion||''),issues:ImportRow['issues']=[],add=(column:string,reason:string)=>issues.push({column,reason});
  const related=review.filter(x=>historicalIdentification(x.record.identificacion)===id).map(x=>x.record);
  const isExcluded=excluded.some(x=>historicalIdentification(x.record.identificacion)===id);
  const notes=related.map(x=>`${x.campo}: ${x.detalle}`);
  if(r.estado_migracion&&r.estado_migracion!=='lista_para_revision')notes.push('Inclusión reservada: requiere revisión explícita.');
  if(isExcluded)notes.push('Persona excluida: '+excluded.filter(x=>historicalIdentification(x.record.identificacion)===id).map(x=>x.record.motivo).join('; '));
  if(!/^[A-Z0-9]{4,30}$/.test(id))add('identificacion','Identificación inválida.');
  const source=r.fuentes||r.fuente||'CSV revisado por Administración';
  if(source.length>4000)add('fuentes','La fuente supera 4000 caracteres.');
  const values:NonNullable<ImportRow['values']>={};
  if(kind==='volunteers'){
   if(!r.nombre||r.nombre.length>200)add('nombre','Indicá un nombre de hasta 200 caracteres.');
   if(!r.primer_apellido||r.primer_apellido.length>200)add('primer_apellido','Indicá un apellido de hasta 200 caracteres.');
   if(r.segundo_apellido?.length>200)add('segundo_apellido','Usá hasta 200 caracteres.');
   if(r.correo&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.correo))add('correo','Correo inválido.');
   Object.assign(values,{name:r.nombre||'',surname:r.primer_apellido||'',email:r.correo||null});
   if('segundo_apellido'in r)values.second_surname=r.segundo_apellido||null;
   const blockedBirth=related.some(x=>x.campo==='fecha_nacimiento');
   const blockedEmail=related.some(x=>/correo/i.test(x.campo));
   if(blockedEmail)delete values.email;
   if('fecha_nacimiento'in r){
    if(r.fecha_nacimiento&&!validFormDate(r.fecha_nacimiento))add('fecha_nacimiento','Ingresá una fecha real AAAA-MM-DD.');
    if(!blockedBirth)values.birth=r.fecha_nacimiento||null;
   }
   if('telefono'in r){const phone=normalizeImportPhone(r.telefono);if(phone===null)add('telefono','Teléfono inválido: conservá el prefijo internacional y 7–15 dígitos.');else values.whatsapp=phone||null;}
   if('telefonos_adicionales'in r){const phones=parts(r.telefonos_adicionales).map(normalizeImportPhone);if(phones.includes(null))add('telefonos_adicionales','Revisá los teléfonos separados por ; o |.');else values.additional_phones=uniquePhones(phones.filter((p):p is string=>!!p)).filter(p=>p.replace('+','')!==String(values.whatsapp||'').replace('+',''));}
   if('situacion_poliza'in r)values.policy_declaration=r.situacion_poliza||null;
   const evidence:Record<string,ImportJson>={};for(const key of ['telefono_original','fecha_nacimiento_original','monto_poliza_2026_registrado','observaciones','fuentes','estado_migracion'])if(r[key])evidence[key]=r[key];
   if(related.length)evidence.revision=related.map(x=>({campo:x.campo,detalle:x.detalle}));
   if(Object.keys(evidence).length)values.import_metadata=evidence;
  }else{
   if(!r.tipo||r.tipo.length>200)add('tipo','Indicá un tipo de póliza de hasta 200 caracteres.');
   if(!r.numero||r.numero.length>200)add('numero','Indicá un número de póliza de hasta 200 caracteres.');
  }
  const numbers=parts(kind==='policies'?r.numero:r.numero_poliza||'');
  if(numbers.some(n=>n.length>200))add('numero_poliza','Cada número de póliza admite hasta 200 caracteres.');
  if(numbers.length&&/no cuenta|sin p[oó]liza/i.test(r.situacion_poliza||''))add('situacion_poliza','Conflicto: se declara sin póliza pero se aporta un número. Revisá la fuente.');
  if(numbers.length){
   const claims=[...new Set(numbers)].map(number=>({number,kind:r.tipo||'Por confirmar',status:r.situacion_poliza||'Pendiente de verificación',source}));
   values.policies=claims;
   values.import_metadata={...(values.import_metadata as Record<string,ImportJson>||{}),policy_claims:claims};
  }
  const key=kind==='policies'?id+'/'+r.numero:id;if((counts.get(key)||0)>1)add('identificacion','Registro repetido dentro del archivo; revisá todas las filas de esta identificación.');
  return {key:String(i),line:info.lines,id,name:r.nombre||'',surname:r.primer_apellido||'',email:r.correo||'',kind:r.tipo||'',number:r.numero||'',issues,valid:!issues.length&&!isExcluded,checked:false,state:'',version:'',values,review:notes,excluded:isExcluded,source};
 });
 return {rows};
}
