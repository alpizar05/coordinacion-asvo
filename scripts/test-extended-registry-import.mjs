import {requireDisposableTestDatabase} from '../tests/integration/target.mjs';requireDisposableTestDatabase();
import {registerHooks}from'node:module';import{existsSync}from'node:fs';import{randomUUID}from'node:crypto';import assert from'node:assert/strict';
process.env.NODE_ENV='development';
registerHooks({resolve(s,c,n){if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const p=new URL(s+'.ts',c.parentURL);if(existsSync(p))return n(p.href,c);}return n(s,c);}});
const{sql}=await import('../lib/db.ts'),{prepareRegistryImport:preview,applyRegistryImport:apply}=await import('../lib/registry-import.ts');
const form=(csv,p,selected=['0'],fields)=>{const f=new FormData();for(const[k,v]of Object.entries({csv,preview:p.token,versions:JSON.stringify(p.rows.map(r=>r.version)),confirm:'on'}))f.set(k,v);for(const row of selected)f.append('selected',row);if(fields){f.set('fieldSelection','on');for(const name of fields)f.append('fields',name);}return f;};
const actor='fictitious-import-admin';const header='identificacion,nombre,primer_apellido,segundo_apellido,correo,telefono,telefonos_adicionales,fecha_nacimiento,fecha_nacimiento_original,numero_poliza,situacion_poliza,fuentes,estado_migracion';
const context={reviewCsv:'identificacion,campo,detalle\n800000002,inclusion,Reservada 1\n800000003,inclusion,Reservada 2\n800000004,inclusion,Reservada 3\n800000005,inclusion,Reservada 4\n800000006,inclusion,Reservada 5\n800000007,fecha_nacimiento,Original pendiente\n',excludedCsv:'identificacion,motivo\n800000008,Baja confirmada\n800000009,Baja confirmada\n'};
const extended=(row)=>header+'\n'+row;
function withContext(f){f.set('reviewCsv',context.reviewCsv);f.set('excludedCsv',context.excludedCsv);return f;}
const originalFetch=globalThis.fetch;globalThis.fetch=async()=>{throw Error('Servicios externos prohibidos');};
try{
 const person=randomUUID();await sql`insert into volunteers(id,identification,name,surname,second_surname,email,whatsapp,birth)values(${person},'800000001','Nombre','Ficticio','Local','keep@example.test','+34612345678','1980-01-02')`;
 const basic='identificacion,nombre,primer_apellido,correo\n800-000-001,Nombre,Ficticio,\n';
 const counts=async()=>JSON.stringify((await sql`select (select count(*) from volunteers) as people,(select count(*) from policies)as policies,(select count(*)from audit)as audit,(select count(*)from registry_import_batches)as batches`)[0]);
 const before=await counts(),p=await sql.begin(tx=>preview(tx,basic,'volunteers'));assert.equal(await counts(),before,'Preview nunca escribe');assert.equal(p.rows[0].checked,false);assert.ok(p.rows[0].changes.find(c=>c.field==='email').clear);
 const f=form(basic,p);assert.equal((await sql.begin(tx=>apply(tx,f,'volunteers',actor))).saved,true);assert.equal((await sql`select email from volunteers where id=${person}`)[0].email,'keep@example.test','Vacío no borra automáticamente');
 // Explicitly selected empty value is a reviewed deletion, audited with old/new values.
 const clear=form(basic,p,['0'],['0:email']);assert.equal((await sql.begin(tx=>apply(tx,clear,'volunteers',actor))).saved,true);assert.equal((await sql`select email from volunteers where id=${person}`)[0].email,null);
 const afterClear=await counts();assert.equal((await sql.begin(tx=>apply(tx,clear,'volunteers',actor))).saved,true);assert.equal(await counts(),afterClear,'Recibo del mismo intento evita duplicados');
 const csv=extended('800000010,Persona,Ficticia,Dos,shared@example.test,+506 80000010,+12025550101|+12025550101|+50680000010,2000-02-29,29/02/2000,00001|00002,Número registrado; vigencia no verificada,Fuente ficticia,lista_para_revision');
 assert.ok((await sql.begin(tx=>preview(tx,csv,'volunteers'))).fieldErrors.csv);
 const pp=await sql.begin(tx=>preview(tx,csv,'volunteers',context));assert.equal(pp.rows[0].checked,true);
 const add=withContext(form(csv,pp));assert.equal((await sql.begin(tx=>apply(tx,add,'volunteers',actor))).saved,true);
 const[v]=await sql`select *,birth::text as birth_text from volunteers where identification='800000010'`;assert.equal(v.second_surname,'Dos');assert.equal(v.birth_text,'2000-02-29');assert.equal(v.whatsapp,'+50680000010');assert.deepEqual(v.additional_phones,['+12025550101']);
 const policies=await sql`select * from policies where volunteer_id=${v.id}`;assert.equal(policies.length,2);for(const item of policies){assert.equal(item.starts,null);assert.equal(item.ends,null);assert.equal(item.verified_at,null);assert.equal(item.verified_by,null);assert.equal(item.source,'Fuente ficticia');assert.match(item.reported_status,/no verificada/);}
 const after=await counts();assert.equal((await sql.begin(tx=>apply(tx,add,'volunteers',actor))).saved,true);assert.equal(await counts(),after);
 const fresh=await sql.begin(tx=>preview(tx,csv,'volunteers',context));assert.equal(fresh.rows[0].state,'Sin cambios');assert.equal((await sql.begin(tx=>apply(tx,withContext(form(csv,fresh)),'volunteers',actor))).saved,true);assert.equal(await counts(),after,'Reimportación nueva tampoco duplica');
 assert.equal((await sql`select * from registry_import_changes where field='email' and volunteer_id=${person}`)[0].old_value,'keep@example.test');
 assert.equal((await sql`select count(*)::int as n from registry_import_changes where batch_id is null`)[0].n,0);
 // Stale preview and forged field plans must not apply anything.
 const edit=extended('800000010,Otro,Ficticia,Dos,other@example.test,+50680000010,,2000-02-29,,00003,Pendiente,Otra fuente,lista_para_revision');
 const ep=await sql.begin(tx=>preview(tx,edit,'volunteers',context)),ef=withContext(form(edit,ep,['0'],['0:email']));
 await sql`update volunteers set whatsapp='+50680000011'where id=${v.id}`;
 assert.match((await sql.begin(tx=>apply(tx,ef,'volunteers',actor))).error,/cambió/);
 const updated=await sql.begin(tx=>preview(tx,edit,'volunteers',context));const invalid=withContext(form(edit,updated,['0'],['0:units']));assert.ok((await sql.begin(tx=>apply(tx,invalid,'volunteers',actor))).fieldErrors.selected);
 const selectEmail=withContext(form(edit,updated,['0'],['0:email']));assert.equal((await sql.begin(tx=>apply(tx,selectEmail,'volunteers',actor))).saved,true);const [kept]=await sql`select name,email,whatsapp,additional_phones from volunteers where id=${v.id}`;assert.equal(kept.name,'Persona');assert.equal(kept.email,'other@example.test');assert.equal(kept.whatsapp,'+50680000011');assert.equal((await sql`select count(*)::int as n from policies where volunteer_id=${v.id}`)[0].n,2);
 // Five reserved entries and two exclusions remain outside automatic selection.
 const rows=['800000002','800000003','800000004','800000005','800000006','800000008','800000009'].map(id=>`${id},Ficticia,Reservada,Local,,,,,,,,Fuente,lista_para_revision`);
 const rp=await sql.begin(tx=>preview(tx,header+'\n'+rows.join('\n'),'volunteers',context));assert.ok(rp.rows.every(r=>!r.checked));assert.equal(rp.rows.filter(r=>!r.valid).length,2);
 const reservedForm=withContext(form(header+'\n'+rows.join('\n'),rp,['5']));assert.ok((await sql.begin(tx=>apply(tx,reservedForm,'volunteers',actor))).fieldErrors.selected);
 // Original doubtful date is kept as evidence and never overwrites a birth date.
 const birthCsv=extended('800000007,Fecha,Ficticia,Local,,,,2021-08-11,11/08/2021,,,Fuente,lista_para_revision');const bp=await sql.begin(tx=>preview(tx,birthCsv,'volunteers',context));assert.equal(bp.rows[0].changes.some(c=>c.field==='birth'),false);assert.equal((await sql.begin(tx=>apply(tx,withContext(form(birthCsv,bp)),'volunteers',actor))).saved,true);const[birth]=await sql`select birth,import_metadata from volunteers where identification='800000007'`;assert.equal(birth.birth,null);assert.equal(birth.import_metadata.fecha_nacimiento_original,'11/08/2021');
 // Confirmed no-policy declaration creates neither a policy nor coverage.
 const noPolicy=extended('800000011,Sin,Ficticia,Local,,,,,,,No cuenta con póliza: confirmado por usuario,Fuente,lista_para_revision');const np=await sql.begin(tx=>preview(tx,noPolicy,'volunteers',context));assert.equal((await sql.begin(tx=>apply(tx,withContext(form(noPolicy,np)),'volunteers',actor))).saved,true);assert.equal((await sql`select p.id from policies p join volunteers v on v.id=p.volunteer_id where v.identification='800000011'`).length,0);
 // Distinct identifications never merge, even when all other identity/contact values match.
 const sameNames='identificacion,nombre,primer_apellido,correo\n800000021,Igual,Ficticia,shared@example.test\n800000022,Igual,Ficticia,shared@example.test\n800000023,Igual,Ficticia,shared@example.test\n800000024,Igual,Ficticia,shared@example.test';const sp=await sql.begin(tx=>preview(tx,sameNames,'volunteers'));assert.equal((await sql.begin(tx=>apply(tx,form(sameNames,sp,['0','1','2','3']),'volunteers',actor))).saved,true);assert.equal((await sql`select count(*)::int as n from volunteers where identification in ('800000021','800000022','800000023','800000024')`)[0].n,4);
 await sql`insert into volunteers(identification,name,surname)values('800-000-021','Otra','Duplicada')`;const conflict=await sql.begin(tx=>preview(tx,sameNames,'volunteers'));assert.equal(conflict.rows[0].valid,false);assert.match(conflict.rows[0].issues[0].reason,/varios registros/);
 // The policy CSV can append two different numbers for one person without duplicating a claim.
 const multiple=`identificacion,tipo,numero,fuente
800000010,DEMO,00004,Fuente cuatro
800000010,DEMO,00005,Fuente cinco`;
 const mp=await sql.begin(tx=>preview(tx,multiple,'policies'));assert.equal((await sql.begin(tx=>apply(tx,form(multiple,mp,['0','1']),'policies',actor))).saved,true);assert.equal((await sql`select count(*)::int as n from policies where volunteer_id=${v.id}`)[0].n,4);assert.equal((await sql`select import_metadata from volunteers where id=${v.id}`)[0].import_metadata.policy_claims.length,4);
 // A new source about a verified number is evidence, never replacement of verified coverage.
 await sql`update policies set starts='2035-01-01',ends='2035-12-31',verified_at=now(),verified_by='fictitious-verifier'where volunteer_id=${v.id} and number='00001'`;
 const observation=`identificacion,tipo,numero,fuente
800000010,DEMO,00001,Fuente adicional`;
 const op=await sql.begin(tx=>preview(tx,observation,'policies'));assert.equal(op.rows[0].changes.some(c=>c.field==='policies'),false);assert.equal((await sql.begin(tx=>apply(tx,form(observation,op),'policies',actor))).saved,true);
 const [preserved]=await sql`select source,verified_by,starts::text as starts from policies where volunteer_id=${v.id} and number='00001'`;assert.equal(preserved.source,'Fuente ficticia');assert.equal(preserved.verified_by,'fictitious-verifier');assert.equal(preserved.starts,'2035-01-01');assert.equal((await sql`select count(*)::int as n from policies where volunteer_id=${v.id}`)[0].n,4);assert.equal((await sql`select import_metadata from volunteers where id=${v.id}`)[0].import_metadata.policy_claims.length,5);
 // Concurrent requests of the same reviewed attempt are serialized and return one receipt.
 const concurrent='identificacion,nombre,primer_apellido,correo\n800000030,Concurrente,Ficticia,concurrent@example.test',cp=await sql.begin(tx=>preview(tx,concurrent,'volunteers')),cf=form(concurrent,cp);const results=await Promise.all([sql.begin(tx=>apply(tx,cf,'volunteers',actor)),sql.begin(tx=>apply(tx,cf,'volunteers',actor))]);assert.ok(results.every(r=>r.saved));assert.equal((await sql`select count(*)::int as n from volunteers where identification='800000030'`)[0].n,1);
 assert.equal((await sql`select count(*)::int as n from demo_mail`)[0].n,0);assert.equal((await sql`select count(*)::int as n from registration_mail_outbox`)[0].n,0);
 console.log('OK: preview sin escritura, cambios/campos/vacíos, duplicados normalizados, cuatro identidades, cinco reservas/dos exclusiones, teléfonos internacionales, fechas originales, pólizas pendientes, auditoría por lote, concurrencia y reintentos; cero mensajes.');
}finally{globalThis.fetch=originalFetch;await sql.end();}
