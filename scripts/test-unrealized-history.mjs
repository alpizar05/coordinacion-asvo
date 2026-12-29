import {requireDisposableTestDatabase} from '../tests/integration/target.mjs';
import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {existsSync} from 'node:fs';import postgres from 'postgres';
registerHooks({resolve(s,c,next){if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const u=new URL(s+'.ts',c.parentURL);if(existsSync(u))return next(u.href,c);}return next(s,c);}});
const {seedHistoricalReading}=await import('../tests/fixtures/historical-review/reading.mjs');
const {groupUnrealizedHistory}=await import('../lib/unrealized-history-plan.mjs');
const {createUnrealizedHistory,validateUnrealizedPlan}=await import('../lib/unrealized-history.ts');
const {historicalDocumentsQuery,cancelledHistoricalForOuting,historicalTrajectory}=await import('../lib/historical-queries.ts');
const {outingIsOpen,outingIsEditable}=await import('../lib/workflow-transitions.ts');
const db=postgres(requireDisposableTestDatabase().href,{max:4,onnotice(){}});let checks=0;
const ok=(v,label)=>{assert(v,label);checks++;};
async function snapshot(){const tables=await db`select schemaname,tablename from pg_tables where schemaname in('public','asvo_history') and not(schemaname='public' and tablename in('outings','requests','outings_place_destinations','requests_place_destinations','audit')) and not(schemaname='asvo_history' and tablename in('cancelled_associations','unrealized_runs')) order by schemaname,tablename`;const out={};for(const t of tables){const[r]=await db`select count(*)::int n,md5(coalesce(string_agg(to_jsonb(v)::text,E'\n' order by to_jsonb(v)::text collate "C"),'')) digest from ${db(t.schemaname+'.'+t.tablename)} v`;out[t.schemaname+'.'+t.tablename]={...r};}return out;}
try{
 const f=await seedHistoricalReading(db,x=>{
  for(const r of x.reserve.inscripciones)Object.assign(r,{identificacion:'900000009',llegada:'2026-02-01',regreso:'2026-02-02',estado:'cancelada por voluntariado',estado_original:'Cancelada por voluntariado'});
  Object.assign(x.reserve.inscripciones[1],{llegada:'2026-02-02',regreso:'2026-02-03',estado:'cancelada por coordinación',estado_original:'Cancelada por Coordinación'});
  x.reserve.inscripciones.push({...x.reserve.inscripciones[0],inscripcion_ref:'I-NO-PLACE'});x.evidence.reservation.inscripciones_reserva.push('I-NO-PLACE');
  return {'I-UNKNOWN':'Cuatro destinos ficticios'};
 });
 const rows=await db.begin(tx=>tx`${historicalDocumentsQuery(tx,'management')} select * from visible where entity='inscripciones' and scope='reserva'`),sources=[];
 for(const r of rows){const p=await db`select distinct l.place_id,l.snapshot from asvo_history.catalogue_history_documents d join asvo_history.catalogue_history_place_links l on l.run_id=d.run_id and l.reference=d.reference where d.record_id=${r.id} order by l.place_id`;sources.push({id:r.id,revisionId:r.revision_id,managementVersion:r.management_version,starts:r.raw.llegada,ends:r.raw.regreso,status:r.raw.estado,unit:r.raw.unidad||null,placeIds:p.map(p=>p.place_id),location:p.map(p=>p.snapshot.path.map(n=>n.name).join(' → ')).join(' + ')});}
 const plan={key:'fictitious-unrealized',reason:'Autorización ficticia de agrupación por periodos superpuestos',...groupUnrealizedHistory(sources)};
 ok(plan.groups.length===1&&plan.groups[0].sources.length===2&&plan.blocked.length===1,'group overlapping periods, leave unknown place out');
 const apply=(p=plan,user=f.user,confirmed=true)=>createUnrealizedHistory(db,user,p,{confirmed,planHash:validateUnrealizedPlan(p)});
 const before=await snapshot();ok(!!(await apply(plan,{subject:'local-admin',grants:[{role:'general',unit:''}]})).error,'fresh authorization');ok(!!(await apply(plan,f.user,false)).error,'explicit approval');
 const stale=structuredClone(plan);stale.groups[0].sources[0].managementVersion='9';ok(!!(await apply(stale)).error,'stale source rollback');ok((await db`select * from outings`).length===0,'failure did not create outing');
 const concurrent=await Promise.all([apply(),apply()]);ok(concurrent.every(r=>r.saved)&&concurrent.filter(r=>r.replayed).length===1,'concurrent calls create once: '+JSON.stringify(concurrent));
 const receipt=concurrent.find(r=>r.saved&&!r.replayed).receipt,id=receipt.outings[0].id;
 const[o]=await db`select * from outings where id=${id}`;ok(o.status==='no concretada'&&o.capacity===null&&o.unit===null&&o.flexible===null&&!o.listed,'closed state preserves unknowns and private visibility');ok(o.starts.toISOString().startsWith('2026-02-01')&&o.ends.toISOString().startsWith('2026-02-03'),'union period');
 ok(!outingIsOpen(o.status)&&!outingIsEditable(o.status),'cannot confirm, assign capacity or reopen');
 const linked=await cancelledHistoricalForOuting(db,f.user,id);ok(linked.data?.length===2&&new Set(linked.data.map(r=>r.status)).size===2,'cancellation states preserved');
 const profile=await historicalTrajectory(db,f.user,f.people[2]);ok(profile.data?.total===3,'no duplicated trajectory and unknown remains');
 ok((await db`select * from asvo_history.cancelled_associations where record_id=${f.ids['I-NO-PLACE']}`).length===0,'unknown untouched');
 ok((await apply()).replayed,'durable replay');ok((await db`select * from audit where action='Creó salida histórica no concretada'`).length===1,'no duplicate audit');
 await assert.rejects(()=>db`update outings set status='abierta' where id=${id}`);checks++;
 await assert.rejects(()=>db`update outings set capacity=0 where id=${id}`);checks++;
 await assert.rejects(()=>db`delete from asvo_history.unrealized_runs`);checks++;
 assert.deepEqual(await snapshot(),before);checks++;
 console.log(JSON.stringify({checks,newOutings:1,linked:2,unknownUnlinked:1,source:'fictitious',originalsPeopleMailReportsAttendance:'unchanged'}));
}finally{await db.end();}
