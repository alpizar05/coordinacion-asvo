import {requireDisposableTestDatabase} from '../tests/integration/target.mjs';
const target=requireDisposableTestDatabase();
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import {fixtureOwn,subjects} from '../tests/fixtures/places/data.mjs';
registerHooks({resolve(s,c,next){if(s==='server-only')return {url:'data:text/javascript,export{}',shortCircuit:true};if(s.startsWith('.')&&c.parentURL&&!/\.[a-z]+$/.test(s)){const path=new URL(s+'.ts',c.parentURL);if(existsSync(path))return next(path.href,c);}return next(s,c);}});
const {createPlace,editPlace,movePlace,setPlaceStatus}=await import('../lib/place-management.ts');
const {getPlace,listPlaces,selectPlaces,previewPlaceStructure,placeHistory}=await import('../lib/place-queries.ts');
const {placeCatalogLock}=await import('../lib/place-hierarchy.ts');
const sql=postgres(target.href,{max:6,onnotice(){}}),user=name=>({subject:subjects[name],grants:[]});
let passed=0,externalCalls=0;
const originalFetch=globalThis.fetch;globalThis.fetch=async()=>{externalCalls++;throw Error('Servicios externos prohibidos en places');};
const ok=(condition,label)=>{assert(condition,label);passed++;};
const detail=async id=>{const r=await getPlace(sql,user('general'),id);assert(r.data,r.error);return r.data;};
const impact=async(id,parent)=>{const r=await previewPlaceStructure(sql,user('general'),id,parent);assert(r.data,r.error);return r.data;};
async function create(name,parentId=null,active=true,intent=randomUUID()){
 const p=parentId?await detail(parentId):null;
 const command={creationIntent:intent,parentId,active,expectedChainVersion:p?.chainVersion??null,values:fixtureOwn(name)};
 const result=await createPlace(sql,user('general'),command);assert.equal(result.saved,true,JSON.stringify(result));return {id:result.id,command};
}
async function status(id,active){const p=await detail(id),i=await impact(id);return setPlaceStatus(sql,user('general'),{id,active,expectedVersion:p.version,expectedChainVersion:i.chainVersion,confirmEligibilityImpact:true});}
async function move(id,parentId){const p=await detail(id),i=await impact(id,parentId);return movePlace(sql,user('general'),{id,parentId,expectedVersion:p.version,expectedChainVersion:i.chainVersion,confirmEligibilityImpact:true});}
try{
 const [destination]=await sql`select current_database() name`;assert.equal(destination.name,target.pathname.slice(1));
 for(const [name,subject]of Object.entries(subjects))await sql`insert into grants(subject,role,unit)values(${subject},${name==='general'?'general':name==='admin'?'admin':'unidad'},${name==='unit'?'UEA':name==='other'?'BRIF':''})`;
 const [r]=await sql`insert into requests(organization,activity)values('Institución ficticia','Prueba ficticia')returning id`;
 const outings=[];for(const unit of ['UEA','BRIF']){const[o]=await sql`insert into outings(request_id,title,location,unit,starts,ends,flexible,capacity,status) values(${r.id},'Salida ficticia','Lugar textual anterior',${unit},'2026-01-01','2026-01-02',false,2,'abierta')returning id`;outings.push(o.id);}
 const base=(await sql`select coalesce(jsonb_agg(to_jsonb(o)order by id),'[]'::jsonb)::text rows from outings o`)[0].rows;
 for(const principal of [null,user('admin'),user('unit'),{subject:'not-in-grants',grants:[{role:'general',unit:''}]}]){
  ok(!(await createPlace(sql,principal,{creationIntent:randomUUID(),parentId:null,active:true,expectedChainVersion:null,values:fixtureOwn()})).saved,'write denied');ok(!!(await listPlaces(sql,principal)).error,'full catalogue denied');
 }
 const root=await create('Área ficticia'),park=await create('Parque ficticio',root.id),leaf=await create('Sector ficticio',park.id),sibling=await create('Reserva ficticia',root.id);
 ok((await detail(leaf.id)).path.map(p=>p.id).join(',')===[root.id,park.id,leaf.id].join(','),'multi-level chain');
 const same=await create('Sector ficticio',sibling.id);ok(same.id!==leaf.id,'homonyms remain separate');
 const counts=async()=>JSON.stringify((await sql`select (select count(*)from places) places,(select count(*)from place_changes)changes,(select count(*)from audit) audit`)[0]);
 const before=await counts();ok((await createPlace(sql,user('general'),leaf.command)).outcome==='replayed','same intention returns receipt');assert.equal(await counts(),before);
 ok(!!(await createPlace(sql,user('general'),{...leaf.command,values:fixtureOwn('Otro payload ficticio')})).error,'different payload conflict');
 const intent={creationIntent:randomUUID(),parentId:null,active:true,expectedChainVersion:null,values:fixtureOwn('Creación simultánea ficticia')};
 const pair=await Promise.all([createPlace(sql,user('general'),intent),createPlace(sql,user('general'),intent)]);ok(pair.every(r=>r.saved)&&pair[0].id===pair[1].id,'concurrent retry one identity');
 const old=await detail(park.id);ok((await editPlace(sql,user('general'),{id:old.id,expectedVersion:old.version,values:{...old.values,name:'Parque renombrado ficticio'}})).saved,'edit');ok(!!(await editPlace(sql,user('general'),{id:old.id,expectedVersion:old.version,values:old.values})).error,'stale version');
 const current=await detail(park.id),noOp=await counts();ok((await editPlace(sql,user('general'),{id:current.id,expectedVersion:current.version,values:current.values})).outcome==='unchanged','no-op');assert.equal(await counts(),noOp);
 ok((await status(root.id,false)).saved,'deactivate root');ok((await detail(leaf.id)).active&&!(await detail(leaf.id)).eligible,'no cascade to child own status');
 ok((await selectPlaces(sql,user('unit'),{kind:'create',unit:'UEA'})).data.every(i=>![root.id,park.id,leaf.id,sibling.id,same.id].includes(i.id)),'inactive ancestor hidden from selector');
 ok(!(await setPlaceStatus(sql,user('general'),{id:leaf.id,active:false,expectedVersion:(await detail(leaf.id)).version,expectedChainVersion:(await impact(leaf.id)).chainVersion,confirmEligibilityImpact:false})).saved,'impact confirmation required');
 ok((await status(leaf.id,false)).saved,'deactivate child');ok(!(await status(leaf.id,true)).saved,'cannot activate below inactive ancestor');ok((await status(root.id,true)).saved,'reactivate root');ok(!(await detail(leaf.id)).active,'does not reactivate own inactive children');ok((await status(leaf.id,true)).saved,'reactivate leaf');
 const frozen=await impact(leaf.id,null),leafOld=await detail(leaf.id);await editPlace(sql,user('general'),{id:root.id,expectedVersion:(await detail(root.id)).version,values:{...(await detail(root.id)).values,name:'Área revisada ficticia'}});
 ok(!!(await movePlace(sql,user('general'),{id:leaf.id,parentId:null,expectedVersion:leafOld.version,expectedChainVersion:frozen.chainVersion,confirmEligibilityImpact:true})).error,'ancestor version conflict');
 ok((await move(leaf.id,null)).saved,'reparent to root');ok((await detail(leaf.id)).path.length===1,'root selection');
 const inactive=await create('Superior inactivo ficticio',null,false);ok((await move(leaf.id,inactive.id)).saved,'explicit move under inactive parent');ok((await detail(leaf.id)).active&&!(await detail(leaf.id)).eligible,'move keeps own active flag and recomputes eligibility');ok((await move(leaf.id,null)).saved,'move back restores eligibility');
 const self=await movePlace(sql,user('general'),{id:root.id,parentId:root.id,expectedVersion:(await detail(root.id)).version,expectedChainVersion:'0'.repeat(64),confirmEligibilityImpact:true});ok(!!self.fieldErrors.parentId,'self rejected');
 const indirect=await movePlace(sql,user('general'),{id:root.id,parentId:park.id,expectedVersion:(await detail(root.id)).version,expectedChainVersion:'0'.repeat(64),confirmEligibilityImpact:true});ok(!!indirect.fieldErrors.parentId,'indirect cycle rejected');
 const upperCycle=await movePlace(sql,user('general'),{id:root.id.toUpperCase(),parentId:park.id.toUpperCase(),expectedVersion:(await detail(root.id)).version,expectedChainVersion:'0'.repeat(64),confirmEligibilityImpact:true});ok(!!upperCycle.fieldErrors.parentId,'uppercase UUID cannot bypass cycle validation');
 const absent=await createPlace(sql,user('general'),{...intent,creationIntent:randomUUID(),parentId:randomUUID(),expectedChainVersion:'0'.repeat(64)});ok(!!absent.fieldErrors.parentId,'missing parent');
 const a=await create('Raíz concurrente A'),b=await create('Raíz concurrente B');
 const ia=await impact(a.id,b.id),ib=await impact(b.id,a.id);const pa=await detail(a.id),pb=await detail(b.id);
 const both=await Promise.all([movePlace(sql,user('general'),{id:a.id,parentId:b.id,expectedVersion:pa.version,expectedChainVersion:ia.chainVersion,confirmEligibilityImpact:true}),movePlace(sql,user('general'),{id:b.id,parentId:a.id,expectedVersion:pb.version,expectedChainVersion:ib.chainVersion,confirmEligibilityImpact:true})]);
 ok(both.filter(r=>r.saved).length===1,'simultaneous opposite moves cannot create cycle');assert((await detail(a.id)).path.length<4);assert((await detail(b.id)).path.length<4);
 const selected=await selectPlaces(sql,user('unit'),{kind:'outing',id:outings[0]});ok(!!selected.data&&selected.data.length>0,'scoped selector');for(const item of selected.data)assert.deepEqual(Object.keys(item).sort(),['id','kind','name','path','selectionVersion']);
 ok(!!(await selectPlaces(sql,user('unit'),{kind:'outing',id:outings[1]})).error,'other-unit destination denied');ok(!!(await selectPlaces(sql,user('unit'),{kind:'request',id:r.id})).error,'mixed series denied');ok(!!(await selectPlaces(sql,user('admin'),{kind:'create',unit:'UEA'})).error,'admin selector denied');
 ok(!!(await selectPlaces(sql,user('general'),{kind:'create',unit:'not-a-unit'})).error,'unknown unit not inferred');ok((await selectPlaces(sql,user('general'),{kind:'request',id:r.id})).data.length>0,'general mixed series selector');
 const spoof={subject:subjects.admin,grants:[{role:'general',unit:''}]};ok(!!(await getPlace(sql,spoof,root.id)).error,'grants reloaded, never trusted from caller');
 await sql`delete from grants where subject=${subjects.general}`;ok(!!(await getPlace(sql,user('general'),root.id)).error,'revocation re-read');ok(!!(await createPlace(sql,user('general'),intent)).error,'write rechecks revoked grant even for replay');await sql`insert into grants(subject,role,unit)values(${subjects.general},'general','')`;
 // A failure after modifying places must roll back both domain changes and audit.
 await sql.unsafe(`create function reject_place_audit()returns trigger language plpgsql as $$begin if new.action='Gestionó lugar' then raise exception 'fixture audit failure';end if;return new;end$$;create trigger reject_place_audit before insert on audit for each row execute function reject_place_audit()`);
 const rollback=await counts(),state=await detail(park.id);ok(!!(await editPlace(sql,user('general'),{id:state.id,expectedVersion:state.version,values:{...state.values,name:'No debe persistir'}})).error,'persistence failure');assert.equal(await counts(),rollback);assert.equal((await detail(park.id)).version,state.version);
 const failedCreate={...intent,creationIntent:randomUUID(),values:fixtureOwn('Alta con rollback ficticia')};ok(!!(await createPlace(sql,user('general'),failedCreate)).error,'creation rollback');assert.equal(await counts(),rollback);
 await sql.unsafe('drop trigger reject_place_audit on audit;drop function reject_place_audit()');ok((await createPlace(sql,user('general'),failedCreate)).saved,'retry after rolled-back creation succeeds');
 const history=await placeHistory(sql,user('general'),park.id);ok(history.data.length>=2,'structured history');
 const catalog=await listPlaces(sql,user('general'),{page:999});ok(catalog.data.page===1&&catalog.data.items.length>0,'page clamp');
 assert.equal((await sql`select coalesce(jsonb_agg(to_jsonb(o)order by id),'[]'::jsonb)::text rows from outings o`)[0].rows,base);
 for(const table of ['registrations','outing_reports','registration_mail_outbox','outing_brief_links','policies','volunteers'])assert.equal((await sql.unsafe('select count(*)::int n from '+table))[0].n,0);
 // Direct, non-cooperating SQL can corrupt a long cycle: reader must diagnose, never loop/repair.
 await sql`update places set parent_id=${park.id} where id=${root.id}`;ok(!!(await getPlace(sql,user('general'),park.id)).error,'corruption diagnostic');await sql`update places set parent_id=null where id=${root.id}`;
 assert.equal(externalCalls,0);console.log(JSON.stringify({suite:'places',checks:passed,disposable:true,externalCalls,existingOutingsUnchanged:true}));
}finally{globalThis.fetch=originalFetch;await sql.end();}
