import {historyDestination,assertProductionHistoryScope} from './historical-production-permit';
import 'server-only';
import type postgres from 'postgres';
import {isDeepStrictEqual} from 'node:util';
import type {StaffPrincipal} from './authorization';
import type {FormResult} from './form-result';
import {preparePlaceCreation,bindPlaceCorrespondences} from './historical-review/place-creation-plan.mjs';
import {sha256} from './historical-review/plan.mjs';
import {createPlaceInTransaction} from './place-management';
import {placeLock,requirePlaceOperation,placeDetail} from './place-store';
import {placeTextFields} from './place-types';
type Db=postgres.Sql;type Tx=postgres.TransactionSql;
type Plan=ReturnType<typeof preparePlaceCreation>;
type Batch={namespace:string;plan_hash:string;catalogue_hash:string;completed:boolean};
type Member={candidate_ref:string;place_id:string;version:string};
class LocalFailure extends Error{}
function fail(message:string):never{throw new LocalFailure(message);}
function isJson(v:unknown):v is postgres.JSONValue{return v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||Array.isArray(v)&&v.every(isJson)||typeof v==='object'&&v!==null&&!Array.isArray(v)&&Object.values(v).every(isJson);}
function json(v:unknown):postgres.JSONValue{if(!isJson(v))fail('El documento del lote no es JSON válido.');return v;}
const destination=historyDestination;
function checked(annex:unknown):Plan{try{return preparePlaceCreation(annex);}catch{return fail('El anexo aprobado no es válido.');}}
async function catalogue(tx:Tx){return sha256(JSON.stringify(await tx`select id,name,kind,parent_id,active,version::text,fields from places order by id`));}
async function members(tx:Tx,namespace:string){return tx<Member[]>`select candidate_ref,place_id,version::text from asvo_history.place_catalogue_members where namespace=${namespace} order by candidate_ref`;}
async function state(tx:Tx,plan:Plan,target:string){
 const [batch]=await tx<Batch[]>`select namespace,plan_hash,catalogue_hash,completed from asvo_history.place_catalogue_batches where namespace=${plan.namespace}`;
 if(batch&&batch.plan_hash!==plan.planFingerprint)fail('El lote ya fue iniciado con otro plan. Revisá sus correspondencias.');
 const hash=await catalogue(tx);if(batch&&batch.catalogue_hash!==hash)fail('El catálogo cambió después del último commit; revisá los cambios antes de continuar.');
 if(!batch&&(await tx`select id from places limit 1`).length)fail('El catálogo no está vacío; se requiere un plan explícito de vinculación.');
 const rows=await members(tx,plan.namespace);
 return {batch,hash,rows,reviewHash:sha256(JSON.stringify([target,plan.planFingerprint,hash,rows,batch?.completed??null]))};
}
export async function reviewLocalPlaceCatalogue(db:Db,user:StaffPrincipal,annex:unknown){
 try{const target=await destination(db),plan=checked(annex);assertProductionHistoryScope(db,'places',plan.planFingerprint,user?.subject);return await db.begin(async tx=>{await requirePlaceOperation(tx,user,'places.create');await placeLock(tx,false);await tx`lock table places in share mode`;const s=await state(tx,plan,target);return {data:{reviewHash:s.reviewHash,planFingerprint:plan.planFingerprint,created:s.rows.length,total:plan.nodes.length,completed:s.batch?.completed??false,bindings:s.rows.map(r=>({candidateRef:r.candidate_ref,id:r.place_id,version:r.version}))}};});}catch(e){return {error:e instanceof LocalFailure?e.message:'No se pudo revisar el lote local.'};}
}
export async function applyLocalPlaceCatalogue(db:Db,user:StaffPrincipal,annex:unknown,confirmation:{confirmed:boolean;reviewHash:string},stepLimit=100):Promise<FormResult<string,{completed:boolean;created:number;total:number}>>{
 try{const target=await destination(db),plan=checked(annex);assertProductionHistoryScope(db,'places',plan.planFingerprint,user?.subject);if(confirmation?.confirmed!==true||typeof confirmation.reviewHash!=='string'||!Number.isSafeInteger(stepLimit)||stepLimit<1||stepLimit>500)fail('Confirmá una revisión válida antes de aplicar.');
 await db.begin(async tx=>{const actor=await requirePlaceOperation(tx,user,'places.create',true);assertProductionHistoryScope(db,'places',plan.planFingerprint,actor.subject);await placeLock(tx,true);await tx`lock table places in share row exclusive mode`;const s=await state(tx,plan,target);if(s.reviewHash!==confirmation.reviewHash)fail('La revisión quedó desactualizada; revisá nuevamente.');if(!s.batch){await tx`insert into asvo_history.place_catalogue_batches(namespace,plan_hash,plan,catalogue_hash,initial_actor)values(${plan.namespace},${plan.planFingerprint},${tx.json(json(plan))},${s.hash},${actor.subject})`;await tx`insert into asvo_history.place_catalogue_events(namespace,actor,operation)values(${plan.namespace},${actor.subject},'started')`;}});
 for(let i=0;i<stepLimit;i++){
 const progress=await db.begin(async tx=>{const actor=await requirePlaceOperation(tx,user,'places.create',true);assertProductionHistoryScope(db,'places',plan.planFingerprint,actor.subject);await placeLock(tx,true);await tx`lock table places in share row exclusive mode`;const s=await state(tx,plan,target);if(!s.batch)fail('El lote local ya no está disponible.');if(s.batch.completed)return {completed:true,created:s.rows.length};
 const done=new Map(s.rows.map(r=>[r.candidate_ref,r]));const n=plan.nodes.find(n=>!done.has(n.candidateRef));if(!n)fail('El lote tiene un progreso inconsistente.');const parent=n.parentCandidateRef?done.get(n.parentCandidateRef):null;if(n.parentCandidateRef&&!parent)fail('Falta crear el padre del lugar.');const parentDetail=parent?await placeDetail(tx,parent.place_id):null;
 const text=Object.fromEntries(placeTextFields.map(k=>[k,null]));const created=await createPlaceInTransaction(tx,actor,{creationIntent:n.creationIntent,parentId:parent?.place_id??null,active:n.active,expectedChainVersion:parentDetail?.chainVersion??null,values:{...text,name:n.name,kind:n.kind,aliases:n.aliases,latitude:null,longitude:null}});
 if(created.saved!==true)throw new LocalFailure('No se confirmó la creación del lugar; el paso fue revertido.');
 const actual=await placeDetail(tx,created.id);if(!actual||actual.name!==n.name||actual.kind!==n.kind||actual.active!==n.active||actual.parentId!==(parent?.place_id??null)||!isDeepStrictEqual(actual.values.aliases,n.aliases))fail('La ficha no coincide con el plan aprobado.');
 await tx`insert into asvo_history.place_catalogue_members(namespace,candidate_ref,place_id,version,actor)values(${plan.namespace},${n.candidateRef},${created.id},${created.version},${actor.subject})`;
 await tx`insert into asvo_history.place_catalogue_events(namespace,candidate_ref,actor,operation)values(${plan.namespace},${n.candidateRef},${actor.subject},'created')`;
 const all=await members(tx,plan.namespace),completed=all.length===plan.nodes.length;
 if(completed){const bound=bindPlaceCorrespondences(plan,all.map(r=>({candidateRef:r.candidate_ref,id:r.place_id,version:r.version})));await tx`insert into asvo_history.place_catalogue_correspondences(namespace,reference,document) select ${plan.namespace},reference,document from jsonb_to_recordset(${tx.json(json(bound.map(c=>({reference:c.reference,document:c}))))}::jsonb) as x(reference text,document jsonb)`;await tx`insert into asvo_history.place_catalogue_events(namespace,actor,operation)values(${plan.namespace},${actor.subject},'completed')`;}
 assertProductionHistoryScope(db,'places',plan.planFingerprint,user?.subject);
 await tx`update asvo_history.place_catalogue_batches set catalogue_hash=${await catalogue(tx)},completed=${completed} where namespace=${plan.namespace}`;
 return {completed,created:all.length};});
 if(progress.completed)return {saved:true,...progress,total:plan.nodes.length};
 }
 const rows=await db.begin(tx=>members(tx,plan.namespace));return {saved:true,completed:false,created:rows.length,total:plan.nodes.length};
 }catch(e){return {error:e instanceof LocalFailure?e.message:'No se pudo confirmar el paso del lote local. Los commits anteriores se conservan; revisá el progreso antes de reintentar.'};}
}
