import {reviewAllHistory,assignmentInventory,inventoryHeaders} from '../lib/historical-review/all-history.mjs';
import {requireDisposableTestDatabase}from'../tests/integration/target.mjs';const target=requireDisposableTestDatabase();
import assert from'node:assert/strict';import{registerHooks}from'node:module';import{existsSync}from'node:fs';import postgres from'postgres';
import{fixture}from'../tests/fixtures/historical-review/package.mjs';import{fixtureOwn}from'../tests/fixtures/places/data.mjs';import{planReview,sha256}from'../lib/historical-review/plan.mjs';import{extendReview}from'../lib/historical-review/archive-review.mjs';import{unitLiteral}from'../lib/historical-review/contract.mjs';
registerHooks({resolve(s,c,next){if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const u=new URL(s+'.ts',c.parentURL);if(existsSync(u))return next(u.href,c);}return next(s,c);}});
const{reviewLocalArchive,applyLocalArchive,reviewLocalReserveArchive,applyLocalReserveArchive}=await import('../lib/historical-archive.ts');
const db=postgres(target.href,{max:6,onnotice(){}}),general={subject:'archive-general-fixture',grants:[]},admin={subject:'archive-admin-fixture',grants:[]},unit={subject:'archive-unit-fixture',grants:[]};let checks=0;const ok=(v,label)=>{assert(v,label);checks++;};
const f=fixture();f.data.convocatorias[0].unidad=unitLiteral;f.data.salidas[0].unidad=unitLiteral;f.evidence.units={valor_confirmado:unitLiteral,registros:{'convocatorias.csv':['C-1'],'salidas.csv':['S-1']}};f.data.inscripciones[0].observaciones='Relato ficticio\n'+'x'.repeat(700);const extended=()=>extendReview(planReview(f.build())).extended;
const confirm=r=>({confirmed:true,reviewHash:r.reviewHash,expectedNamespaceVersion:r.namespaceVersion,placeSelections:r.selections});
async function prepare(ext=extended(),places){const r=await reviewLocalArchive(db,general,ext,places);assert(r.data,r.error);return r.data;}
async function publicSnapshot(){const rows=await db`select tablename from pg_tables where schemaname='public' and tablename<>'asvo_schema_migrations' order by tablename`;const out={};for(const{tablename}of rows)out[tablename]=JSON.parse(JSON.stringify(await db`select * from ${db('public.'+tablename)} t order by to_jsonb(t)::text`));return out;}
async function archiveCounts(){const out={};for(const t of ['namespaces','batches','records','revisions','members','convocatorias','salidas','inscripciones','informes','revisiones','person_matches','place_matches','events'])out[t]=(await db`select count(*)::int n from ${db('asvo_history.'+t)}`)[0].n;return out;}
try{
 await db`insert into grants(subject,role,unit)values(${general.subject},'general',''),(${admin.subject},'admin',''),(${unit.subject},'unidad','UEA')`;
 const people=[];for(const identification of ['001234567','001234567890','900000009']){const[p]=await db`insert into volunteers(identification,name,surname,email)values(${identification},'Persona','Ficticia','fixture@example.test')returning id`;people.push(p.id);}
 const{createPlace}=await import('../lib/place-management.ts');const{getPlace}=await import('../lib/place-queries.ts');
 async function makePlace(name,parentId=null,active=true){const p=parentId?(await getPlace(db,general,parentId)).data:null;const result=await createPlace(db,general,{creationIntent:crypto.randomUUID(),parentId,active,expectedChainVersion:p?.chainVersion??null,values:fixtureOwn(name)});assert(result.saved);return result;}
 const rootPlace=await makePlace('Área histórica ficticia'),parkPlace=await makePlace('Parque histórico ficticio',rootPlace.id),place=await makePlace('Sector histórico ficticio inactivo',parkPlace.id,false);
 const additional=[];for(let i=1;i<=3;i++)additional.push((await makePlace(`Escuela histórica ficticia ${i}`,parkPlace.id)).id);
 // Preexisting operational rows and queued mail make the absence-of-effects snapshot nonempty.
 const[request]=await db`insert into requests(organization,activity)values('Institución ficticia previa','Actividad ficticia previa')returning id`;
 const[outing]=await db`insert into outings(request_id,title,location,unit,starts,ends,flexible,capacity,status)values(${request.id},'Salida operativa ficticia previa','Lugar previo','Voluntariado General','2035-01-01','2035-01-03',false,2,'abierta')returning id`;
 const[registration]=await db`insert into registrations(outing_id,volunteer_id,identification,starts,ends,status,details)values(${outing.id},${people[0]},'001234567','2035-01-01','2035-01-03','confirmada','{"assigned70":true}')returning id`;
 await db`insert into policies(volunteer_id,kind,number,source)values(${people[0]},'DEMO','FIXTURE-ONLY','Fuente ficticia')`;
 await db`insert into registration_mail_outbox(registration_id,recipient,url,subject,body)values(${registration.id},'fixture@example.test','/fictitious-local-link','Asunto ficticio','Cuerpo ficticio')`;
 const before=await publicSnapshot(),empty=await archiveCounts();const ext=extended();
 ok(before.registrations.length===1&&before.registration_mail_outbox.length===1&&before.policies.length===1,'nonempty baseline of live operations, policy and queue');
 const review=await prepare(ext);ok((await archiveCounts()).batches===0,'review writes nothing');ok(review.personMatches.length===2&&review.changes.length===ext.archive.records.length,'exact local correspondence and proposed differences');
 for(const u of [null,admin,unit,{subject:'not-in-db',grants:[{role:'general',unit:''}]}]){ok(!!(await reviewLocalArchive(db,u,ext)).error,'denied review');ok(!!(await applyLocalArchive(db,u,ext,confirm(review))).error,'denied direct writer');}
 ok(!!(await applyLocalArchive(db,general,ext,{...confirm(review),confirmed:false})).error,'explicit confirmation required');ok(!!(await applyLocalArchive(db,general,ext,{...confirm(review),reviewHash:'0'.repeat(64)})).error,'wrong review rejected');assert.deepEqual(await archiveCounts(),empty);
 const remote=Object.create(db);remote.options={...db.options,host:['not-local.neon.tech']};ok(!!(await applyLocalArchive(remote,general,ext,confirm(review))).error,'remote rejected before query');
 const selections=[{correspondenceRef:ext.places.correspondences[0].reference,placeId:place.id}];const selected=await prepare(ext,selections);ok(selected.placeMatches[0].snapshot.path.at(-1).active===false&&selected.placeMatches[0].snapshot.path.length===3,'inactive place can be explicit historic reference');
 const applied=await applyLocalArchive(db,general,ext,confirm(selected));ok(applied.saved===true&&applied.replayed===false,'local archive committed');const once=await archiveCounts();ok(once.batches===1&&once.events===1&&once.person_matches===2&&once.place_matches===1,'counts and exact associations');
 const[versions]=await db`select b.contract_version,b.profile_version,v.transformer_version from asvo_history.batches b cross join asvo_history.revisions v limit 1`;ok(versions.contract_version==='asvo-archive-review-v1'&&versions.profile_version==='asvo-historico-2026-v1'&&versions.transformer_version==='asvo-archive-projection-v1','explicit contract/profile/transformer metadata');
 const [classification]=await db`select raw->>'unidad' literal from asvo_history.revisions v join asvo_history.records r on r.id=v.record_id where r.source_ref='S-1'`;ok(classification.literal===unitLiteral&&!(await db`select 1 from units where name=${unitLiteral}`).length,'literal unit preserved without alias or new operational unit');
 const [frozenPlace]=await db`select snapshot from asvo_history.place_matches`;ok(frozenPlace.snapshot.path.length===3&&frozenPlace.snapshot.placeId===place.id,'terminal place and chain frozen');
 const[reviewEvidence]=await db`select source_review from asvo_history.batches`;ok(reviewEvidence.source_review.decisions.length===ext.archive.decisions.length,'source decisions and findings preserved');
 const[classificationEvidence]=await db`select classification from asvo_history.revisiones q join asvo_history.records r on r.id=q.record_id where r.source_ref='R-6'`;ok(classificationEvidence.classification==='decision_cerrada','documentary review classification preserved');
 const[out]=await db`select * from asvo_history.salidas`;ok(out.capacity===null&&out.status===null&&out.flexible===null&&out.visibility===null,'unknown output attributes remain null');const[lead]=await db`select * from asvo_history.inscripciones where identification='001234567'`;ok(lead.status===null&&lead.received_at===null,'lead unknown state and reception preserved');ok((await db`select * from asvo_history.informes`).length===2,'multiple reports without finalization');ok((await db`select count(*)::int n from asvo_history.records where source_ref='I-RES'`)[0].n===0,'reserve not applied');
 const[raw]=await db`select raw,fields from asvo_history.revisions v join asvo_history.records r on r.id=v.record_id where r.source_ref='I-1'`;ok(raw.raw.observaciones===f.data.inscripciones[0].observaciones&&raw.fields.recibida_en.value===null,'long text and precision preserved');
 for(let i=0;i<3;i++)ok((await applyLocalArchive(db,general,ext,confirm(selected))).replayed===true,'repeated authorization replays without effects');const freshSame=await prepare(ext,selections);ok((await applyLocalArchive(db,general,ext,confirm(freshSame))).replayed===true,'fresh preview of identical packet does not duplicate batch or event');assert.deepEqual(await archiveCounts(),once);assert.deepEqual(await publicSnapshot(),before);checks++;
 ok(!!(await applyLocalArchive(db,general,ext,{...confirm(selected),placeSelections:[]})).error,'replay cannot silently change selected places');
 // Direct SQL attempts run against actual constraints, never replacement business logic.
 let tamper=0;
 async function invalidCopy(change,expectedCode){const original=applied.batchId,probe=sha256('synthetic-invalid-'+(++tamper));const saved=await archiveCounts();
  await assert.rejects(()=>db.begin(async tx=>{
   await tx`insert into asvo_history.batches(id,review_hash,namespace,namespace_version,content_hash,package_hash,contract_version,profile_version,actor,reserve_summary,source_review,place_annex,review_snapshot)
    select ${probe},${probe},namespace,${1000+tamper},content_hash,package_hash,contract_version,profile_version,actor,reserve_summary,source_review,place_annex,review_snapshot from asvo_history.batches where id=${original}`;
   for(const table of ['members','convocatorias','salidas','inscripciones','informes','revisiones','person_matches','place_matches','events']){
    const rows=await tx`select * from ${tx('asvo_history.'+table)} where batch_id=${original}`;
    for(const row of rows){const data=change(table,{...row,batch_id:probe});if(data)await tx`insert into ${tx('asvo_history.'+table)} ${tx(data)}`;}
   }
  }),e=>e.code===expectedCode);assert.deepEqual(await archiveCounts(),saved);checks++;
 }
 await invalidCopy((t,r)=>t==='salidas'?{...r,starts:'2035-01-01'}:r,'23514');
 await invalidCopy((t,r)=>t==='inscripciones'?{...r,identification:'009999999'}:r,'23514');
 await invalidCopy((t,r)=>t==='informes'?{...r,lead_registration_id:ext.archive.records.find(v=>v.reference==='C-1').originId}:r,'23514');
 await invalidCopy((t,r)=>t==='revisiones'?{...r,subject_entity:'salidas'}:r,'23514');
 await invalidCopy((t,r)=>t==='person_matches'?{...r,volunteer_id:people[1],identification:'001234567'}:r,'23514');
 await invalidCopy((t,r)=>t==='person_matches'?null:r,'23514');
 await invalidCopy((t,r)=>t==='informes'?null:r,'23514');
 await invalidCopy((t,r)=>t==='place_matches'?{...r,snapshot:{}}:r,'23514');
 await invalidCopy((t,r)=>t==='members'?{...r,scope:'reserva'}:r,'23514');
 await invalidCopy((t,r)=>t==='members'?{...r,namespace:'missing-namespace'}:r,'23503');
 // Same source parent ID in a batch without that parent cannot resolve to another batch.
 await invalidCopy((t,r)=>['members','convocatorias'].includes(t)&&r.record_id===ext.archive.records.find(v=>v.reference==='C-1').originId?null:r,'23503');
 await assert.rejects(()=>db`update asvo_history.revisions set raw='{}'`,e=>e.code==='23514');checks++;
 await assert.rejects(()=>db`delete from asvo_history.batches`,e=>e.code==='23514');checks++;
 // A new approved version preserves prior revisions and serializes two writers.
 f.data.convocatorias[0].titulo='Título histórico corregido ficticio';const second=extended(),secondReview=await prepare(second);
 ok(secondReview.changes.length===1&&secondReview.changes[0].before!==null,'explicit change set');
 const pair=await Promise.all([applyLocalArchive(db,general,second,confirm(secondReview)),applyLocalArchive(db,general,second,confirm(secondReview))]);ok(pair.every(r=>r.saved)&&pair.filter(r=>r.replayed===false).length===1,'two workers one commit one replay');const twice=await archiveCounts();ok(twice.batches===2&&twice.records===once.records&&twice.revisions===once.revisions+1,'identity stable, old revision retained');
 // Database error before commit rolls back every archive row, version and audit event.
 f.data.convocatorias[0].titulo='Tercera versión ficticia';const third=extended(),thirdReview=await prepare(third);
 await db.unsafe("create function asvo_history.fail_test_event() returns trigger language plpgsql as $$begin raise exception 'fictitious persistence failure';end$$;create trigger fail_test before insert on asvo_history.events for each row execute function asvo_history.fail_test_event()");
 ok(!!(await applyLocalArchive(db,general,third,confirm(thirdReview))).error,'persistence failure returned, not success');assert.deepEqual(await archiveCounts(),twice);checks++;
 await db.unsafe('drop trigger fail_test on asvo_history.events;drop function asvo_history.fail_test_event()');ok((await applyLocalArchive(db,general,third,confirm(thirdReview))).saved,'same authorization retries after rollback');
 const stale=await prepare(third);f.data.convocatorias[0].titulo='Otra versión concurrente';const fourth=extended(),fourthReview=await prepare(fourth);ok((await applyLocalArchive(db,general,fourth,confirm(fourthReview))).saved,'next version');ok(!!(await applyLocalArchive(db,general,third,confirm(stale))).error,'stale namespace review rejected');
 f.data.inscripciones[0].identificacion='009999999';f.data.informes[0].responsable_identificacion='009999999';ok(!!(await reviewLocalArchive(db,general,extended())).error,'missing person blocks, no created person');f.data.inscripciones[0].identificacion='001234567';f.data.informes[0].responsable_identificacion='001234567';
 const latest=extended(),placeReview=await prepare(latest,selections);await db`update places set version=version+1 where id=${place.id}`;ok(!!(await applyLocalArchive(db,general,latest,confirm(placeReview))).error,'changed place version invalidates authorization');await db`update places set version=version-1 where id=${place.id}`;
 const revoked=await prepare(latest);await db`delete from grants where subject=${general.subject}`;ok(!!(await applyLocalArchive(db,general,latest,confirm(revoked))).error,'permission revoked after preview');await db`insert into grants(subject,role,unit)values(${general.subject},'general','')`;
 assert.deepEqual(await publicSnapshot(),before);checks++;
 const multiple=extendReview(planReview({...f.build(),namespace:'asvo-multiple-places-fixture'})).extended;
 const correspondence=multiple.places.correspondences.find(c=>c.entity==='salidas');const targets=[place.id,...additional].map(placeId=>({correspondenceRef:correspondence.reference,placeId}));
 const multipleReview=await prepare(multiple,targets);ok(multipleReview.placeMatches.length===4,'one historic field accepts four explicit destinations');
 ok(!!(await reviewLocalArchive(db,general,multiple,[targets[0],targets[0]])).error,'duplicate exact historic destination rejected');
 const permuted=await prepare(multiple,[...targets].reverse());ok(permuted.reviewHash===multipleReview.reviewHash,'selection permutation has stable identity');
 const multipleSaved=await applyLocalArchive(db,general,multiple,confirm(multipleReview));ok(multipleSaved.saved,'multi-destination archive committed');
 ok((await db`select * from asvo_history.place_matches where batch_id=${multipleSaved.batchId}`).length===4,'multiple terminal matches persisted without replacing originals');
 ok((await db`select * from asvo_history.salidas where batch_id=${multipleSaved.batchId}`).length===f.data.salidas.length,'multiple places never split historic outing');
 ok((await applyLocalArchive(db,general,multiple,confirm(permuted))).replayed,'multi-destination retry idempotent');assert.deepEqual(await publicSnapshot(),before);checks++;

 // Full history reserve is persisted independently; all inputs are synthetic.
 const rf=fixture();rf.reserve.inscripciones[0].llegada='2026-02-01';rf.reserve.inscripciones[0].regreso='2026-02-03';rf.reserve.inscripciones[0].estado_original='completada';rf.reserve.inscripciones[0].observaciones='Documento ficticio sin salida respaldada';
 function fullReserve(){const p=rf.build(),row={inscripcion_ref:'I-RES',identificacion:rf.reserve.inscripciones[0].identificacion,llegada:'2026-02-01',regreso:'2026-02-03',lugar:'Gira ficticia de cuatro centros',otro:'Texto original ficticio',fuente_archivo:'fuente-ficticia.csv',fuente_registro:'fila-reserva-ficticia'},quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';p.files[assignmentInventory]=Buffer.from('\uFEFF'+[inventoryHeaders,inventoryHeaders.map(k=>row[k]??'')].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n');const plan=planReview(p).plan;return reviewAllHistory(plan,p.files,{version:'asvo-place-decisions-v1',sourceFingerprint:plan.packageFingerprint,rules:[{id:'FOUR-FICTITIOUS',literal:row.lugar,destinations:['A','B','C','D'].map(n=>['Zona ficticia','Centro ficticio '+n])}]});}
 const reserveConfirm=r=>({confirmed:true,reviewHash:r.reviewHash,expectedNamespaceVersion:r.namespaceVersion});
 const prepareReserve=async value=>{const r=await reviewLocalReserveArchive(db,general,value);assert(r.data,r.error);return r.data;};
 const reserveCounts=async()=>{const out={};for(const t of ['reserve_batches','reserve_members','reserve_inscripciones','reserve_revisiones','reserve_events'])out[t]=(await db`select count(*)::int n from ${db('asvo_history.'+t)}`)[0].n;return out;};
 const full=fullReserve(),reserveEmpty=await reserveCounts(),reserveReview=await prepareReserve(full),archiveBefore=await archiveCounts();assert.deepEqual(await reserveCounts(),reserveEmpty);ok(reserveReview.personMatches[0].status==='exacta','reserve review matches exact identification without writes');
 for(const u of [null,admin,unit,{subject:'not-in-db',grants:[{role:'general',unit:''}]}]){ok(!!(await reviewLocalReserveArchive(db,u,full)).error,'reserve review permission enforced');ok(!!(await applyLocalReserveArchive(db,u,full,reserveConfirm(reserveReview))).error,'reserve apply permission enforced');}
 ok(!!(await reviewLocalReserveArchive(remote,general,full)).error,'reserve remote review rejected before SQL');ok(!!(await applyLocalReserveArchive(remote,general,full,reserveConfirm(reserveReview))).error,'reserve remote apply rejected');
 ok(!!(await applyLocalReserveArchive(db,general,full,{...reserveConfirm(reserveReview),confirmed:false})).error,'reserve explicit confirmation required');
 const reserveSaved=await applyLocalReserveArchive(db,general,full,reserveConfirm(reserveReview));ok(reserveSaved.saved&&!reserveSaved.replayed,'reserve local commit confirmed: '+reserveSaved.error);const reserveOnce=await reserveCounts();ok(reserveOnce.reserve_members===2&&reserveOnce.reserve_inscripciones===1&&reserveOnce.reserve_revisiones===1&&reserveOnce.reserve_events===1,'reserve exact counts');
 const[storedReserve]=await db`select * from asvo_history.reserve_inscripciones where batch_id=${reserveSaved.batchId}`;ok(storedReserve.source_outing_ref===null&&storedReserve.status===null&&storedReserve.received_at===null&&storedReserve.volunteer_id===people[2],'reserve unknowns remain null; no fabricated reception or state');ok(storedReserve.assignment.targets.length===4&&storedReserve.assignment.targets.every(t=>t.placeId===null),'four documentary targets stored without creating places');
 const[rawReserve]=await db`select v.raw from asvo_history.reserve_members m join asvo_history.revisions v on v.id=m.revision_id where m.batch_id=${reserveSaved.batchId} and m.entity='inscripciones'`;assert.deepEqual(rawReserve.raw,full.records.find(r=>r.scope==='reserva'&&r.entity==='inscripciones').raw);checks++;
 assert.deepEqual(await publicSnapshot(),before);ok((await archiveCounts()).salidas===archiveBefore.salidas,'no principal outings or public effects');
 for(let i=0;i<3;i++)ok((await applyLocalReserveArchive(db,general,full,reserveConfirm(reserveReview))).replayed,'reserve replay idempotent');
 const freshReserve=await prepareReserve(full);ok((await applyLocalReserveArchive(db,general,full,reserveConfirm(freshReserve))).replayed,'fresh review of unchanged reserve has no duplicate batch');assert.deepEqual(await reserveCounts(),reserveOnce);
 const reserveId=storedReserve.record_id;await assert.rejects(()=>db`update asvo_history.reserve_inscripciones set source_outing_ref='inventada' where record_id=${reserveId}`,e=>e.code==='23514');checks++;await assert.rejects(()=>db`delete from asvo_history.reserve_batches`,e=>e.code==='23514');checks++;
 await assert.rejects(()=>db`insert into asvo_history.members(batch_id,namespace,record_id,revision_id,entity) select ${applied.batchId},namespace,record_id,revision_id,entity from asvo_history.reserve_members where batch_id=${reserveSaved.batchId} and record_id=${reserveId}`,e=>e.code==='23514');checks++;
 const principalMember=(await db`select * from asvo_history.members where batch_id=${applied.batchId} and entity='inscripciones' limit 1`)[0];await assert.rejects(()=>db`insert into asvo_history.reserve_members(batch_id,namespace,record_id,revision_id,entity,scope) values(${reserveSaved.batchId},${principalMember.namespace},${principalMember.record_id},${principalMember.revision_id},'inscripciones','reserva')`,e=>e.code==='23514');checks++;
 const badFull=structuredClone(full);badFull.records.find(r=>r.scope==='reserva'&&r.entity==='inscripciones').raw.llegada='2026-02-30';ok(!!(await reviewLocalReserveArchive(db,general,badFull)).error,'invalid reserve date rejected');
 const forged=structuredClone(full);forged.assignments.find(a=>a.scope==='reserva').originId='wrong';ok(!!(await reviewLocalReserveArchive(db,general,forged)).error,'assignment cannot belong to another document');
 const oldReview=await prepareReserve(full);rf.reserve.inscripciones[0].observaciones='Segunda versión ficticia';const secondReserve=fullReserve(),secondReserveReview=await prepareReserve(secondReserve);const reservePair=await Promise.all([applyLocalReserveArchive(db,general,secondReserve,reserveConfirm(secondReserveReview)),applyLocalReserveArchive(db,general,secondReserve,reserveConfirm(secondReserveReview))]);ok(reservePair.every(r=>r.saved)&&reservePair.filter(r=>r.replayed===false).length===1,'concurrent reserve commits serialize one batch');
 ok(!!(await applyLocalReserveArchive(db,general,secondReserve,reserveConfirm(oldReview))).error,'old confirmation cannot approve changed content');
 rf.reserve.inscripciones[0].identificacion='900000008';const unknownPerson=fullReserve(),unknownReview=await prepareReserve(unknownPerson);ok(unknownReview.personMatches[0].status==='sin_correspondencia','missing person remains documentary and is not created');
 const noPerson=await applyLocalReserveArchive(db,general,unknownPerson,reserveConfirm(unknownReview));ok(noPerson.saved,'unmatched historical identification preserved');ok(!(await db`select 1 from volunteers where identification='900000008'`).length,'no volunteer creation');
 rf.reserve.inscripciones[0].observaciones='Fallo transaccional ficticio';const rollbackValue=fullReserve(),rollbackReview=await prepareReserve(rollbackValue),beforeRollback=await reserveCounts();
 await db.unsafe("create function asvo_history.fail_reserve_event() returns trigger language plpgsql as $$begin raise exception 'fictitious reserve failure';end$$;create trigger fail_reserve_event before insert on asvo_history.reserve_events for each row execute function asvo_history.fail_reserve_event()");
 ok(!!(await applyLocalReserveArchive(db,general,rollbackValue,reserveConfirm(rollbackReview))).error,'reserve persistence error never reports success');assert.deepEqual(await reserveCounts(),beforeRollback);checks++;
 await db.unsafe('drop trigger fail_reserve_event on asvo_history.reserve_events;drop function asvo_history.fail_reserve_event()');ok((await applyLocalReserveArchive(db,general,rollbackValue,reserveConfirm(rollbackReview))).saved,'reserve retries after rollback');
 // Actual reserve constraints reject altered projections, mismatched review subjects and incomplete batches.
 let reserveTamper=0;
 async function invalidReserve(change,code='23514'){
  const probe=sha256('reserve-invalid-fixture-'+(++reserveTamper)),savedCounts=await reserveCounts();
  await assert.rejects(()=>db.begin(async tx=>{
   await tx`insert into asvo_history.reserve_batches(id,review_hash,namespace,namespace_version,content_hash,source_fingerprint,input_hash,contract_version,actor,summary,review_snapshot) select ${probe},${probe},namespace,${9000+reserveTamper},content_hash,source_fingerprint,input_hash,contract_version,actor,summary,review_snapshot from asvo_history.reserve_batches where id=${reserveSaved.batchId}`;
   for(const table of ['reserve_members','reserve_inscripciones','reserve_revisiones','reserve_events'])for(const row of await tx`select * from ${tx('asvo_history.'+table)} where batch_id=${reserveSaved.batchId}`){const changed=change(table,{...row,batch_id:probe});if(changed)await tx`insert into ${tx('asvo_history.'+table)} ${tx(changed)}`;}
  }),e=>e.code===code);assert.deepEqual(await reserveCounts(),savedCounts);checks++;
 }
 await invalidReserve((t,r)=>t==='reserve_inscripciones'?{...r,starts:'2026-01-01'}:r);
 await invalidReserve((t,r)=>t==='reserve_inscripciones'?{...r,received_at:new Date('2035-01-01T00:00:00Z')}:r);
 await invalidReserve((t,r)=>t==='reserve_inscripciones'?{...r,volunteer_id:people[0]}:r);
 await invalidReserve((t,r)=>t==='reserve_inscripciones'?{...r,assignment:{...r.assignment,scope:'principal'}}:r);
 await invalidReserve((t,r)=>t==='reserve_revisiones'?{...r,subject_id:principalMember.record_id}:r);
 await invalidReserve((t,r)=>t==='reserve_events'?null:r);
 await invalidReserve((t,r)=>t==='reserve_revisiones'?null:r);
 const revocationReview=await prepareReserve(rollbackValue);await db`delete from grants where subject=${general.subject}`;ok(!!(await applyLocalReserveArchive(db,general,rollbackValue,reserveConfirm(revocationReview))).error,'revocation checked even before replay');await db`insert into grants(subject,role,unit)values(${general.subject},'general','')`;
 assert.deepEqual(await publicSnapshot(),before);checks++;
 console.log(JSON.stringify({suite:'historical-archive',checks,disposable:true,publicTablesUnchanged:true,providers:'blocked',historicalData:'synthetic only'}));
}finally{await db.end();}
