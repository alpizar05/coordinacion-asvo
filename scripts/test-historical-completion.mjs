import {requireDisposableTestDatabase} from '../tests/integration/target.mjs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
registerHooks({resolve(s,c,next){if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const u=new URL(s+'.ts',c.parentURL);if(existsSync(u))return next(u.href,c);}return next(s,c);}});
const {seedHistoricalReading}=await import('../tests/fixtures/historical-review/reading.mjs');
const {listHistorical,historicalDocument,historicalTrajectory,historicalOverview}=await import('../lib/historical-queries.ts');
const {getHistoricalManagement}=await import('../lib/historical-management.ts');
const db=postgres(requireDisposableTestDatabase().href,{max:4,onnotice(){}});let checks=0;
const data=r=>{assert(r.data,r.error);return r.data;},ok=v=>{assert(v);checks++;};
async function originals(){const tables=await db`select schemaname,tablename from pg_tables where schemaname='asvo_history' and tablename not in('operational_links','operational_runs') or schemaname='public' and tablename in('volunteers','policies','places','grants','registration_mail_outbox','volunteer_attendance_evidence','outing_reports') order by schemaname,tablename`;const out={};for(const t of tables){const[r]=await db`select count(*)::int n,md5(coalesce(string_agg(to_jsonb(v)::text,E'\n' order by to_jsonb(v)::text collate "C"),'')) digest from ${db(t.schemaname+'.'+t.tablename)} v`;out[t.schemaname+'.'+t.tablename]=r;}return out;}
try{
 const f=await seedHistoricalReading(db,x=>{
  const completed={...x.reserve.inscripciones[0],llegada:'2026-01-01',regreso:'2026-01-02',estado:'confirmada',estado_original:'completada'};
  Object.assign(x.reserve.inscripciones[0],completed);
  Object.assign(x.reserve.inscripciones[1],{...completed,inscripcion_ref:'I-UNKNOWN',estado:'cancelada por voluntariado',estado_original:'Cancelada por voluntariado'});
  for(let i=0;i<26;i++)x.reserve.inscripciones.push({...completed,inscripcion_ref:'I-COMP-'+i});
  x.reserve.inscripciones.push({...completed,inscripcion_ref:'I-CONFIRMED',llegada:'2000-01-01',regreso:'2000-01-02',estado_original:'Confirmada'});
  x.reserve.inscripciones.push({...completed,inscripcion_ref:'I-EMPTY',estado:'',estado_original:'',participacion_historica:'Participación ficticia documentada, sin estado'});
  x.evidence.reservation.inscripciones_reserva=x.reserve.inscripciones.map(r=>r.inscripcion_ref);
 });
 const before=await originals(),criteria={tipo:'inscripciones',ambito:'reserva'};
 const list=data(await listHistorical(db,f.user,criteria,'management'));ok(list.total===30&&list.completedHistorical===27&&list.items.length===25);
 const second=data(await listHistorical(db,f.user,{...criteria,pagina:2},'management'));ok(second.completedHistorical===27&&second.total===30&&second.items.length===5);
 const item=data(await historicalDocument(db,f.user,f.ids['I-RES'],'management'));ok(item.record.historicalCompleted&&item.record.status==='completada');
 ok(item.originals.find(v=>v.key==='estado').value==='confirmada'&&item.originals.find(v=>v.key==='estado_original').value==='completada');
 const view=data(await getHistoricalManagement(db,f.user,f.ids['I-RES']));ok(view.historicalCompleted&&view.current.estado==='confirmada'&&view.original.estado==='confirmada');
 ok(!data(await historicalDocument(db,f.user,f.ids['I-2'],'management')).record.historicalCompleted);
 const cancelled=data(await historicalDocument(db,f.user,f.ids['I-UNKNOWN'],'management')).record;ok(!cancelled.historicalCompleted&&cancelled.status==='cancelada por voluntariado');
 ok(!data(await historicalDocument(db,f.user,f.ids['I-CONFIRMED'],'management')).record.historicalCompleted);
 const unknown=data(await historicalDocument(db,f.user,f.ids['I-EMPTY'],'management')).record;ok(!unknown.historicalCompleted&&unknown.status==='Sin estado documentado');
 ok(data(await listHistorical(db,f.user,{...criteria,buscar:'I-RES'},'management')).completedHistorical===1);
 ok(data(await listHistorical(db,f.user,{...criteria,desde:'2026-02-01'},'management')).completedHistorical===0);
 ok(data(await historicalOverview(db,f.user)).find(r=>r.entity==='inscripciones').completedHistorical===27);
 const admin={subject:'local-admin',grants:[]};ok(!!(await historicalOverview(db,admin)).error);
 ok(data(await historicalTrajectory(db,admin,f.people[2],2)).completedHistorical===27);
 assert.deepEqual(await originals(),before);checks++;
 // A future explicit operational link must remove the archival participation from aggregates.
 const request=randomUUID(),outing=randomUUID(),registration=randomUUID();
 await db`insert into requests(id,organization,activity)values(${request},'ASVO ficticia','Solo prueba')`;
 await db`insert into outings(id,request_id,title,location,unit,starts,ends,flexible,capacity,status)values(${outing},${request},'Salida ficticia','Local','Voluntariado General','2026-01-01','2026-01-02',false,1,'completada')`;
 await db`insert into registrations(id,outing_id,volunteer_id,identification,starts,ends,status,details)values(${registration},${outing},${f.people[2]},'900000009','2026-01-01','2026-01-02','confirmada','{}'::jsonb)`;
 await db`insert into asvo_history.operational_runs(key,plan_hash,actor,reason,receipt)values('completion-link-fiction',${'a'.repeat(64)},'local-coordination','Prueba de no duplicación','{}'::jsonb)`;
 const [source]=await db`select revision_id from asvo_history.reserve_members where record_id=${f.ids['I-RES']}`;
 await db`insert into asvo_history.operational_links(record_id,revision_id,run_key,registration_id)values(${f.ids['I-RES']},${source.revision_id},'completion-link-fiction',${registration})`;
 const linked=data(await historicalDocument(db,f.user,f.ids['I-RES'],'management'));ok(!linked.record.historicalCompleted&&linked.record.operationalRegistrationId===registration);
 const after=data(await listHistorical(db,f.user,criteria,'management'));ok(after.total===30&&after.completedHistorical===26);
 const profile=data(await historicalTrajectory(db,f.user,f.people[2]));ok(profile.completedHistorical===26&&profile.total===29&&!profile.items.some(r=>r.id===f.ids['I-RES']));
 const balance=data(await historicalOverview(db,f.user)).find(r=>r.entity==='inscripciones');ok(balance.completedHistorical===26&&balance.total===32&&balance.reserve===30);
 assert.deepEqual(await originals(),before);checks++;
 console.log(JSON.stringify({checks,completedAcrossPages:27,afterOperationalLink:26,originals:'unchanged',attendanceReportsMail:'unchanged',source:'fictitious only'}));
}finally{await db.end();}
