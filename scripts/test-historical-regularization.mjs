import {requireDisposableTestDatabase} from '../tests/integration/target.mjs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import postgres from 'postgres';
import {prepareDatabase} from '../lib/database-setup.mjs';
registerHooks({resolve(s,c,next){if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const u=new URL(s+'.ts',c.parentURL);if(existsSync(u))return next(u.href,c);}return next(s,c);}});
const {seedHistoricalReading}=await import('../tests/fixtures/historical-review/reading.mjs');
const {regularizeHistorical,validateRegularization}=await import('../lib/historical-regularization.ts');
const {getHistoricalManagement,manageHistorical}=await import('../lib/historical-management.ts');
const {historicalDocumentsQuery,historicalTrajectory,historicalDocument}=await import('../lib/historical-queries.ts');
const db=postgres(requireDisposableTestDatabase().href,{max:4,onnotice(){}});let checks=0;
function ok(v){assert(v);checks++;}
async function fingerprints(){const tables=await db`select schemaname,tablename from pg_tables where schemaname='asvo_history' and tablename not in('operational_links','operational_runs') or schemaname='public' and tablename in('volunteers','policies','places','grants','registration_mail_outbox','outing_reports','attendance_evidence') order by schemaname,tablename`;const result={};for(const t of tables){const[r]=await db`select count(*)::int n,md5(coalesce(string_agg(to_jsonb(x)::text,E'\n' order by to_jsonb(x)::text collate "C"),'')) digest from ${db(t.schemaname+'.'+t.tablename)} x`;result[t.schemaname+'.'+t.tablename]=r;}return result;}
try{
 await prepareDatabase(db);
 const f=await seedHistoricalReading(db,x=>{for(const[i,r]of x.reserve.inscripciones.entries())Object.assign(r,{llegada:'2026-12-26',regreso:'2026-12-27',estado:'confirmada',estado_original:'Confirmada',recibida_en:'2026-10-28T19:17:54-06:00',...(i===1?{identificacion:'001234567'}:{})});});
 const source=await db.begin(tx=>tx`${historicalDocumentsQuery(tx,'management')} select * from visible where scope='reserva' and entity='inscripciones' order by id`);
 const plan={key:'regularizacion-ficticia',reason:'Confirmación ficticia de salidas reales, cupo igual a participantes',groups:[{key:'sede-ficticia',title:'Salida ficticia de regularización',location:'Cuatro destinos ficticios',unit:'Voluntariado General',starts:'2026-12-26',ends:'2026-12-27',capacity:2,flexible:false,status:'completada',sources:source.map(r=>({id:r.id,revision:r.revision_id,version:r.management_version,starts:'2026-12-26',ends:'2026-12-27'}))}]};
 const now=new Date('2026-12-28T18:00:00Z'),approval={confirmed:true,planHash:validateRegularization(plan)};
 const before=await fingerprints();
 ok(!(await regularizeHistorical(db,{subject:'local-admin',grants:[{role:'general',unit:''}]},plan,approval,now)).saved);
 ok(!(await regularizeHistorical(db,f.user,plan,{...approval,planHash:'x'},now)).saved);
 assert.throws(()=>validateRegularization({...plan,groups:[{...plan.groups[0],capacity:1}]}));checks++;
 assert.throws(()=>validateRegularization({...plan,groups:[{...plan.groups[0],sources:[plan.groups[0].sources[0],plan.groups[0].sources[0]]}]}));checks++;
 const stale=structuredClone(plan);stale.groups=plan.groups[0].sources.map((s,i)=>({...plan.groups[0],key:'rollback-'+i,capacity:1,sources:[{...s,...(i===1?{version:'99'}:{})}]}));ok(!(await regularizeHistorical(db,f.user,stale,{confirmed:true,planHash:validateRegularization(stale)},now)).saved);
 ok(Number((await db`select count(*) n from outings`)[0].n)===0);
 const first=await Promise.all([regularizeHistorical(db,f.user,plan,approval,now),regularizeHistorical(db,f.user,plan,approval,now)]);ok(first.filter(r=>r.saved&&!r.replayed).length===1);const result=first.find(r=>r.saved&&!r.replayed);assert(result?.saved,JSON.stringify(first));ok(result.receipt.registrations===2&&result.receipt.outings.length===1);
 ok((await regularizeHistorical(db,f.user,plan,approval,now)).replayed===true);
 const concurrent=await Promise.all([regularizeHistorical(db,f.user,plan,approval,now),regularizeHistorical(db,f.user,plan,approval,now)]);ok(concurrent.every(r=>r.saved&&r.replayed));
 const [counts]=await db`select (select count(*)::int from requests) requests,(select count(*)::int from outings) outings,(select count(*)::int from registrations) registrations,(select count(*)::int from asvo_history.operational_links) links,(select count(*)::int from audit where action in ('Regularización de inscripción confirmada','Creación de salida por regularización')) audits`;
 ok(counts.requests===1&&counts.outings===1&&counts.registrations===2&&counts.links===2&&counts.audits===3);
 const [outing]=await db`select status,capacity,listed,place_snapshot from outings`;ok(outing.status==='completada'&&outing.capacity===2&&outing.listed===false);
 const registrations=await db`select status,policy_id,validated_at,details from registrations`;ok(registrations.every(r=>r.status==='confirmada'&&r.policy_id===null&&r.validated_at===null&&r.details.assigned70!==true));
 const [person]=await db`select volunteer_id from registrations limit 1`;const trajectory=await historicalTrajectory(db,f.user,person.volunteer_id);assert(trajectory.data,trajectory.error);ok(!trajectory.data.items.some(i=>source.some(r=>r.id===i.id)));
 const original=await historicalDocument(db,f.user,source[0].id);const managed=await historicalDocument(db,f.user,source[0].id,'management');ok(original.data.record.operationalOutingId===null&&managed.data.record.operationalOutingId===result.receipt.outings[0].id);
 ok(!!(await getHistoricalManagement(db,f.user,source[0].id)).error);
 const form=new FormData();for(const[k,v]of Object.entries({id:source[0].id,expectedVersion:'0',sourceRevision:source[0].revision_id,operation:'editar',reason:'No editar copia',intentId:'11111111-1111-4111-8111-111111111111',observaciones:'No'}))form.set(k,v);ok(!(await manageHistorical(db,f.user,form)).saved);
 assert.deepEqual(await fingerprints(),before);checks++;
 console.log(JSON.stringify({checks,source:'fictitious only',originals:'unchanged',mail:'unchanged',reports:'not fabricated',retries:'deduplicated',trajectory:'not duplicated',postgres:'18.7'}));
}finally{await db.end();}
