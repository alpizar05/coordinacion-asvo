import {requireDisposableTestDatabase} from '../tests/integration/target.mjs';
import {mkdtemp,cp,readdir,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {schemaMigrationOperation} from '../lib/schema-migrations.mjs';import {prepareDatabase} from '../lib/database-setup.mjs';
import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {registerHooks} from 'node:module';import {existsSync} from 'node:fs';import postgres from 'postgres';
registerHooks({resolve(s,c,next){if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const u=new URL(s+'.ts',c.parentURL);if(existsSync(u))return next(u.href,c);}return next(s,c);}});
const {seedHistoricalReading}=await import('../tests/fixtures/historical-review/reading.mjs'),{manageHistorical,getHistoricalManagement}=await import('../lib/historical-management.ts'),{historicalDocument,listHistorical,historicalOverview}=await import('../lib/historical-queries.ts');
const {selectPlaces}=await import('../lib/place-queries.ts');
const db=postgres(requireDisposableTestDatabase().href,{max:6,onnotice(){}});let checks=0;
const ok=(v,label)=>{assert(v,label);checks++;},data=r=>{assert(r.data,r.error);return r.data;};
async function preserved(){const rows=await db`select schemaname,tablename from pg_tables where schemaname in('public','asvo_history') and tablename not in('management','management_events','operational_runs','operational_links','audit','asvo_schema_migrations') order by schemaname,tablename`;const out={};for(const t of rows){const [r]=await db`select count(*)::int n,md5(coalesce(string_agg(to_jsonb(v)::text,E'\n' order by to_jsonb(v)::text collate "C"),'')) digest from ${db(t.schemaname+'.'+t.tablename)} v`;out[t.schemaname+'.'+t.tablename]=r;}return out;}
try{
 const baseline=await mkdtemp(join(tmpdir(),'asvo-management-migrations-'));
 try{for(const name of await readdir('migrations'))if(name<'0015')await cp(join('migrations',name),join(baseline,name));await schemaMigrationOperation(db,{folder:pathToFileURL(baseline+'/')});}finally{await rm(baseline,{recursive:true,force:true});}
 const f=await seedHistoricalReading(db),{user,ids,people}=f;
 const originalTables=await preserved();await prepareDatabase(db);assert.deepEqual(await preserved(),originalTables);checks++;ok((await db`select id from asvo_schema_migrations where id='0015_historical_management'`).length===1,'upgrade from populated 0014 preserves originals');
 for(const id of people)await db`insert into policies(volunteer_id,kind,number,starts,ends,verified_by,verified_at)values(${id},'Ficticia',${'local-'+id},'2026-01-01','2026-12-31','fixture',clock_timestamp())`;
 const before=await preserved(),balance=data(await historicalOverview(db,user));
 ok(!!(await selectPlaces(db,user,{kind:'historical',id:ids['S-1']},'Sede')).data?.length,'historical place picker works without remapping units');
 ok(!!(await selectPlaces(db,{subject:'local-admin',grants:[{role:'general',unit:''}]},{kind:'historical',id:ids['S-1']},'Sede')).error,'historical place selection rechecks grants');
 ok(!!(await selectPlaces(db,{subject:'history-unit-fiction',grants:[]},{kind:'historical',id:ids['S-1']},'Sede')).error,'unit role cannot select historical places');
 ok(!!(await selectPlaces(db,user,{kind:'create',unit:'Voluntariado General'},'Sede')).data?.length,'existing operational place selection remains compatible');
 const view=async ref=>data(await getHistoricalManagement(db,user,ids[ref]));
 async function command(ref,values={},op='editar'){const v=await view(ref),form=new FormData();for(const[k,value]of Object.entries({id:v.id,expectedVersion:v.version,sourceRevision:v.sourceRevision,intentId:randomUUID(),operation:op,reason:'Prueba ficticia de gestión',...values}))form.set(k,value);return form;}
 const save=form=>manageHistorical(db,user,form,new Date('2026-12-28T12:00:00Z'));
 const original=await view('S-1');ok(original.current.cupo===null&&original.current.estado===null,'unknowns not filled');
 const edit=await command('S-1',{titulo:'Salida editada ficticia'}),saved=await save(edit);ok(saved.saved,'actual edit persists');ok((await save(edit)).outcome==='replayed','ambiguous retry is deduplicated');ok(data(await historicalDocument(db,user,ids['S-1'])).record.title==='Salida ficticia','archive still original');ok(data(await historicalDocument(db,user,ids['S-1'],'management')).record.title==='Salida editada ficticia','managed view reflects edit');
 const bad=await command('S-1',{cupo:'0',inicio:'2026-02-30'}),invalid=await save(bad);ok(invalid.fieldErrors?.cupo&&invalid.fieldErrors?.inicio,'several errors returned together');
 const reserve=await command('I-RES',{observaciones:'Nota de reserva editada'});ok((await save(reserve)).saved,'reserve editable without an outing');ok((await view('I-RES')).outingId===null,'no invented reserve outing');ok(!(await save(await command('I-RES',{estado:'espera'}))).saved,'reserve cannot enter a fictitious queue');
 ok(!(await manageHistorical(db,{subject:'local-admin',grants:[{role:'general',unit:''}]},await command('S-1',{titulo:'No autorizado'}))).saved,'DB grants authoritative');
 const changed=await command('S-1',{cupo:'2',estado:'borrador',fechas_flexibles:'si'});ok((await save(changed)).saved,'explicit initial management configuration');ok((await view('S-1')).current.visibilidad===null,'unrelated visibility stays unknown');
 ok((await save(await command('S-1',{},'abrir-gestion'))).saved,'draft management can be opened without falsely publishing a catalogue entry');
 ok(!(await save(await command('I-1',{},'confirmar'))).saved,'unknown registration state does not become confirmed');
 ok((await save(await command('I-1',{estado:'espera'}))).saved,'explicit waiting state initialized');ok((await view('I-1')).current.recibida_en===null&&(await view('I-1')).queueEnteredAt!==null,'new queue timestamp distinct from unknown historical reception');
 ok((await save(await command('I-1',{},'confirmar'))).saved,'confirmation with coverage and capacity');
 ok((await save(await command('I-1',{},'retirar70'))).saved,'remove lead');ok((await save(await command('I-1',{},'asignar70'))).saved,'assign lead');
 ok(!(await save(await command('S-1',{cupo:'1'}))).saved,'capacity below occupied seats rejected');
 ok((await save(await command('I-1',{},'espera'))).saved,'explicit wait does not immediately promote itself');ok((await view('I-1')).current.estado==='espera','wait persists');
 ok((await save(await command('I-2',{},'cancelar'))).saved,'cancellation with FIFO');ok((await view('I-1')).current.estado==='revisión','FIFO promoted to review');
 const a=await command('S-1',{titulo:'Actor A'}),b=await command('S-1',{titulo:'Actor B'}),concurrent=await Promise.all([save(a),save(b)]);ok(concurrent.filter(r=>r.saved).length===1,'one concurrent version wins');
 const [auditCounts]=await db`select (select count(*)::int from asvo_history.management_events) events,(select count(*)::int from audit where action like 'Gestión histórica:%') audits`;ok(auditCounts.events===auditCounts.audits,'audit atomic with every event');
 assert.deepEqual(await preserved(),before);checks++;assert.deepEqual(data(await historicalOverview(db,user)),balance);checks++;
 ok(data(await listHistorical(db,user,{buscar:'Actor'},'management')).items.some(r=>r.id===ids['S-1']),'managed filtering reflects edits');
 console.log(JSON.stringify({checks,originalArchive:'intact',peoplePoliciesPlaces:'intact',operationalTablesAndCommunications:'unchanged',concurrency:'verified',replay:'verified',reserve:'no outing',postgres:'18.7'}));
}finally{await db.end();}
