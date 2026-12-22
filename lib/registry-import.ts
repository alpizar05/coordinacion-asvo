import 'server-only';
import {isDeepStrictEqual} from 'node:util';
import {scalarInputErrors} from './form-input';
import {parseRegistryCsv as parseRows} from './registry-csv';
import {createHash,createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
import type {FormResult} from './form-result';
import {audit,field,type Transaction} from './registration';
import {importFieldLabels,type ImportKind,type ImportRow,type ImportContext,type ImportField,type ImportJson} from './registry-import-types';
export type {ImportKind,ImportRow,ImportPreview,ImportContext};
type ImportPreview=FormResult & {rows?:ImportRow[];token?:string};
const canonical=(value:string)=>value.replace(/\r\n/g,'\n');
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
function signature(value:string){const secret=process.env.AUTH_SECRET||(process.env.ASVO_DEMO==='1'&&process.env.NODE_ENV==='development'?'local-demo-import':null);if(!secret)throw Error('No está configurada la firma de previsualizaciones.');return createHmac('sha256',secret).update(value).digest('hex');}
const same=(a:ImportJson,b:ImportJson)=>isDeepStrictEqual(a,b);
function mergeEvidence(before:ImportJson,proposed:ImportJson):ImportJson{
 const a=before&&typeof before==='object'&&!Array.isArray(before)?before:{};
 const b=proposed&&typeof proposed==='object'&&!Array.isArray(proposed)?proposed:{};
 const merged={...a,...b};
 if(Array.isArray(a.policy_claims)||Array.isArray(b.policy_claims)){
  const claims=[...(Array.isArray(a.policy_claims)?a.policy_claims:[]),...(Array.isArray(b.policy_claims)?b.policy_claims:[])];
  merged.policy_claims=claims.filter((claim,index)=>!claims.slice(0,index).some(previous=>same(previous,claim)));
 }
 return merged;
}
const empty=(v:ImportJson)=>v===null||v===''||(Array.isArray(v)&&v.length===0);
const payload=(csv:string,kind:ImportKind,context:ImportContext,versions:string[])=>JSON.stringify({kind,csv:hash(canonical(csv)),review:hash(canonical(context.reviewCsv||'')),excluded:hash(canonical(context.excludedCsv||'')),versions});
function authentic(supplied:string,actual:string){return Buffer.byteLength(supplied)===Buffer.byteLength(actual)&&timingSafeEqual(Buffer.from(supplied),Buffer.from(actual));}
export async function prepareRegistryImport(tx:Transaction,csv:string,kind:ImportKind,context:ImportContext={}):Promise<ImportPreview>{
 const parsed=parseRows(csv,kind,context);if('message'in parsed)return {fieldErrors:{csv:parsed.message}};
 const rows=parsed.rows,ids=rows.map(r=>r.id);
 const known=await tx`select v.*,to_char(birth,'YYYY-MM-DD') as birth_text,regexp_replace(upper(btrim(identification)),'[[:space:]-]','','g') as normalized from volunteers v where regexp_replace(upper(btrim(identification)),'[[:space:]-]','','g')=any(${ids}::text[])order by id`;
 const policies=known.length?await tx`select * from policies where volunteer_id=any(${known.map(p=>p.id)}::uuid[]) order by id`:[];
 for(const row of rows){
  const matches=known.filter(p=>p.normalized===row.id),person=matches[0];
  if(matches.length>1){row.valid=false;row.issues.push({column:'identificacion',reason:'Conflicto: varios registros existentes comparten la identificación normalizada. No se unirán automáticamente.'});}
  if(person)row.current={id:String(person.id),name:String(person.name),surname:String(person.surname),email:person.email};
  const currentPolicies=policies.filter(p=>p.volunteer_id===person?.id);
  row.version=hash(JSON.stringify({person:person||null,policies:currentPolicies}));
  if(kind==='policies'&&!person){row.valid=false;row.issues.push({column:'identificacion',reason:'No hay coincidencia en el registro de personas voluntarias.'});}
  const values=row.values||{};row.changes=[];
  for(const key of Object.keys(values)as ImportField[]){
   let after:ImportJson=values[key]??null,before:ImportJson=person?(key==='birth'?person.birth_text:key==='policies'?[]:person[key]??null):key==='additional_phones'?[]:key==='import_metadata'?{}:null;
   if(key==='policies'){
    if(!Array.isArray(after))continue;
    after=after.filter(p=>p&&typeof p==='object'&&!Array.isArray(p)&&!currentPolicies.some(existing=>existing.number===p.number));
    if(!after.length)continue;
    before=currentPolicies.map(p=>({number:String(p.number),kind:String(p.kind),status:p.reported_status||'Sin declaración importada',source:p.source||'',verified:p.verified_at!=null}));
    after=[...(before as ImportJson[]),...after];
   }
   if(key==='import_metadata'&&person)after=mergeEvidence(person.import_metadata||{},after);
   if(!person&&empty(after))continue;
   if(same(before,after))continue;
   const clear=empty(after)||(key==='additional_phones'&&Array.isArray(before)&&Array.isArray(after)&&before.some(p=>!after.includes(p)));
   row.changes.push({field:key,before,after,source:row.source!,clear,checked:!clear});
  }
  if(person&&!('second_surname'in values)&&person.second_surname&&row.surname.endsWith(' '+person.second_surname)){
   row.valid=false;row.issues.push({column:'primer_apellido',reason:'El CSV básico parece reunir ambos apellidos, pero la ficha ya los tiene separados. Usá columnas separadas; no se deduce una división.'});
  }
  if(person&&values.policy_declaration&&/no cuenta|sin p[oó]liza/i.test(String(values.policy_declaration))&&currentPolicies.length)row.review?.push('Se declara sin póliza, pero existen pólizas en la ficha. Revisá el conflicto; importar la declaración no elimina ni invalida el historial.');
  row.state=row.excluded?'Excluida':!row.valid?'Conflicto / inválida':row.review?.length?'Revisión requerida':!person?'Alta':row.changes.length?'Modificación':'Sin cambios';
  row.checked=row.valid&&!person&&!row.review?.length;
 }
 return {rows,token:signature(payload(csv,kind,context,rows.map(r=>r.version)))};
}
export async function applyRegistryImport(tx:Transaction,form:FormData,kind:ImportKind,actor:string):Promise<FormResult>{
 const malformed=scalarInputErrors(form,['csv','confirm','reviewCsv','excludedCsv','preview','versions','fieldSelection']);
 for(const key of ['selected','fields'])if(form.getAll(key).some(v=>typeof v!=='string'))malformed.selected='Revisá las filas y campos seleccionados.';
 if(Object.keys(malformed).length)return {fieldErrors:malformed};
 if(form.has('fieldSelection')&&field(form,'fieldSelection')!=='on')return {fieldErrors:{selected:'La selección de campos no es válida.'}};
 const csv=String(form.get('csv')??''),context={reviewCsv:String(form.get('reviewCsv')??''),excludedCsv:String(form.get('excludedCsv')??'')},selected=form.getAll('selected').map(String),chosen=form.getAll('fields').map(String);
 const errors:Record<string,string>={};if(!selected.length)errors.selected='Seleccioná al menos una fila válida.';if(field(form,'confirm')!=='on')errors.confirm='Confirmá que revisaste las filas y campos seleccionados.';
 if(new Set(selected).size!==selected.length||new Set(chosen).size!==chosen.length)errors.selected='La selección contiene registros o campos repetidos.';
 if(Object.keys(errors).length)return {fieldErrors:errors};
 let versions:unknown;try{versions=JSON.parse(field(form,'versions'));}catch{return {error:'La previsualización no es válida.'};}
 const parsed=parseRows(csv,kind,context);if('message'in parsed)return {fieldErrors:{csv:parsed.message}};
 if(!Array.isArray(versions)||versions.length!==parsed.rows.length||versions.some(v=>typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v)))return {error:'La previsualización no es válida.'};
 const supplied=field(form,'preview');if(!authentic(supplied,signature(payload(csv,kind,context,versions))))return {error:'La previsualización no es válida. Volvé a revisar el CSV.'};
 await tx`select pg_advisory_xact_lock(7162032026)`;
 const fingerprint=hash(JSON.stringify({actor,preview:supplied,selected:[...selected].sort(),fields:[...chosen].sort(),explicit:form.has('fieldSelection')}));
 if((await tx`select 1 from registry_import_batches where fingerprint=${fingerprint}`).length)return {saved:true};
 const preview=await prepareRegistryImport(tx,csv,kind,context);if(!preview.rows||!preview.token)return preview;
 if(!authentic(supplied,preview.token))return {error:'El registro cambió o falta una previsualización válida. Volvé a revisar el CSV antes de confirmar.'};
 const rows=preview.rows,applicable=rows.filter(r=>selected.includes(r.key));
 if(applicable.length!==selected.length||applicable.some(r=>!r.valid))return {fieldErrors:{selected:'La selección contiene filas inválidas o excluidas. Corregí el archivo o desmarcá esas filas.'}};
 if(chosen.some(key=>!applicable.some(r=>r.changes?.some(c=>`${r.key}:${c.field}`===key))))return {fieldErrors:{selected:'La selección contiene campos no previsualizados.'}};
 if(chosen.length&&!form.has('fieldSelection'))return {fieldErrors:{selected:'Confirmá la selección explícita de campos.'}};
 const changes=(row:ImportRow)=>row.changes!.filter(c=>form.has('fieldSelection')?chosen.includes(`${row.key}:${c.field}`):c.checked);
 if(applicable.some(r=>!r.current&&(!changes(r).some(c=>c.field==='name')||!changes(r).some(c=>c.field==='surname'))))return {fieldErrors:{selected:'Para dar de alta una persona, seleccioná nombre y primer apellido.'}};
 for(const row of applicable.filter(r=>r.current).sort((a,b)=>a.current!.id.localeCompare(b.current!.id)))await tx`select id from volunteers where id=${row.current!.id} for update`;
 const locked=await prepareRegistryImport(tx,csv,kind,context);if(locked.token!==preview.token)return {error:'El registro cambió durante la aplicación. Volvé a previsualizar el archivo.'};
 for(const row of applicable){
  const selectedChanges=changes(row);
  if(!selectedChanges.some(c=>c.field==='whatsapp'||c.field==='additional_phones'))continue;
  const [current]=row.current?await tx`select whatsapp,additional_phones from volunteers where id=${row.current.id}`:[];
  const primaryChange=selectedChanges.find(c=>c.field==='whatsapp');
  const primary=primaryChange?primaryChange.after:current?.whatsapp;
  const extras=selectedChanges.find(c=>c.field==='additional_phones')?.after??current?.additional_phones??[];
  if(typeof primary==='string'&&Array.isArray(extras)&&extras.some(p=>typeof p==='string'&&p.replace(/[^0-9]/g,'')===primary.replace(/[^0-9]/g,'')))return {fieldErrors:{selected:'El teléfono principal también figura en los adicionales. Revisá y seleccioná los campos para conservarlo una sola vez.'}};
 }
 if(!applicable.some(r=>changes(r).length))return {saved:true};
 const batch=randomUUID();await tx`insert into registry_import_batches(id,fingerprint,actor,kind,file_hash)values(${batch},${fingerprint},${actor},${kind},${hash(canonical(csv))})`;
 for(const row of applicable){
  const selectedChanges=changes(row);if(!selectedChanges.length)continue;
  let id:string;
  if(row.current)id=row.current.id;else{const [created]=await tx`insert into volunteers(identification,name,surname)values(${row.id},${row.name},${row.surname})on conflict do nothing returning id`;if(!created)throw Error('La identificación cambió durante la importación.');id=String(created.id);}
  for(const change of selectedChanges){
   if(change.field==='policies'){
    for(const item of change.after as {kind:string;number:string;status:string;source:string}[]){
     const exists=await tx`select 1 from policies where volunteer_id=${id} and number=${item.number}`;
     if(!exists.length)await tx`insert into policies(volunteer_id,kind,number,source,reported_status)values(${id},${item.kind},${item.number},${item.source},${item.status})`;
    }
   }else{
    // Column comes only from the typed, server-built plan, never from a submitted identifier.
    if(!Object.hasOwn(importFieldLabels,change.field))throw Error('Campo de importación no permitido');
    if(change.field==='import_metadata'){
     const [current]=await tx`select import_metadata from volunteers where id=${id}`;
     change.before=current.import_metadata;change.after=mergeEvidence(current.import_metadata,change.after);
     await tx`update volunteers set import_metadata=${tx.json(change.after)} where id=${id}`;
    }
    else if(change.field==='additional_phones'){
     if(!Array.isArray(change.after)||!change.after.every(v=>typeof v==='string'))throw Error('Teléfonos inválidos');
     const phones=change.after.filter((v):v is string=>typeof v==='string');
     await tx`update volunteers set additional_phones=${phones} where id=${id}`;
    }else{
     if(change.after!==null&&typeof change.after!=='string')throw Error('Valor escalar inválido');
     await tx`update volunteers set ${tx(change.field)}=${change.after} where id=${id}`;
    }
   }
   await tx`insert into registry_import_changes(batch_id,volunteer_id,row_key,field,old_value,new_value,source)values(${batch},${id},${row.key},${change.field},coalesce(${tx.json(change.before)},'null'::jsonb),coalesce(${tx.json(change.after)},'null'::jsonb),${change.source})`;
  }
  await audit(tx,actor,row.current?'Actualizó ficha por importación':'Importó ficha',id,`Lote ${batch}; campos: ${selectedChanges.map(c=>c.field).join(', ')}`);
 }
 return {saved:true};
}
