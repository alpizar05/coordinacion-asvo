import 'server-only';
import type postgres from 'postgres';
import type {Transaction} from './registration';
import type {StaffPrincipal,StaffOperation} from './authorization';
import {allows} from './authorization';
import type {FieldErrors} from './form-result';
import type {PlaceField,PlaceNode,PlaceDetail,PlaceImpact,PlaceOwnFields} from './place-types';
import {parsePlaceValues} from './place-validation';
import {chainVersion,validPlaceChain,placeFingerprint,placeCatalogLock} from './place-hierarchy';
export type PlaceDb=postgres.Sql;
export class PlaceFailure extends Error{
 feedback:{error?:string;fieldErrors?:FieldErrors<PlaceField>};
 constructor(feedback:{error?:string;fieldErrors?:FieldErrors<PlaceField>}){super('Place operation rejected');this.feedback=feedback;}
}
export function placeFail(message:string):never{throw new PlaceFailure({error:message});}
export function placeField(field:PlaceField,message:string):never{throw new PlaceFailure({fieldErrors:{[field]:message}});}
export async function placePrincipal(tx:Transaction,principal:StaffPrincipal,write=false){
 if(typeof principal?.subject!=='string'||!principal.subject)placeFail('No tenés permiso para esta operación de Lugares.');
 const grants=write?await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${principal.subject} order by role,unit for share`:await tx<{role:string;unit:string}[]>`select role,unit from grants where subject=${principal.subject} order by role,unit`;
 return {subject:principal.subject,grants};
}
export async function placeLock(tx:Transaction,write:boolean){
 const {namespace,resource}=placeCatalogLock;
 if(write)await tx`select pg_advisory_xact_lock(${namespace}::int,${resource}::int)`;
 else await tx`select pg_advisory_xact_lock_shared(${namespace}::int,${resource}::int)`;
}
export async function requirePlaceOperation(tx:Transaction,principal:StaffPrincipal,operation:StaffOperation,write=false){
 const user=await placePrincipal(tx,principal,write);
 if(!allows(user,operation))placeFail('No tenés permiso para esta operación de Lugares.');
 return user;
}
export async function placeChain(tx:Transaction,id:string):Promise<PlaceNode[]>{
 const rows=await tx<(PlaceNode&{cycle:boolean;depth:number})[]>`with recursive ancestors as (
  select id,name,kind,parent_id,active,version,array[id] visited,false cycle,0 depth from places where id=${id}
  union all select p.id,p.name,p.kind,p.parent_id,p.active,p.version,a.visited||p.id,p.id=any(a.visited),a.depth+1
  from places p join ancestors a on p.id=a.parent_id where not a.cycle
 ) select id,name,kind,parent_id as "parentId",active,version::text,cycle,depth from ancestors order by depth desc`;
 if(!rows.length)return [];
 const chain=rows.map(({id,name,kind,parentId,active,version})=>({id,name,kind,parentId,active,version}));
 if(rows.some(row=>row.cycle)||!validPlaceChain(chain))placeFail('La jerarquía del lugar requiere revisión; no se modificaron sus datos.');
 return chain;
}
export async function placeDetail(tx:Transaction,id:string):Promise<PlaceDetail|null>{
 const [row]=await tx<{id:string;name:string;kind:string;fields:unknown}[]>`select id,name,kind,fields from places where id=${id}`;
 if(!row)return null;
 if(!row.fields||typeof row.fields!=='object'||Array.isArray(row.fields))placeFail('La ficha requiere revisión.');
 const parsed=parsePlaceValues({...row.fields,name:row.name,kind:row.kind},true);
 if(!parsed.data)placeFail('La ficha requiere revisión; sus datos no se modificaron.');
 const path=await placeChain(tx,id);if(!path.length)placeFail('El lugar ya no está disponible.');
 return {...path[path.length-1],values:parsed.data,path,eligible:path.every(n=>n.active),chainVersion:chainVersion(path)};
}
export async function requirePlaceDetail(tx:Transaction,id:string,version?:string){
 const p=await placeDetail(tx,id);if(!p)placeFail('El lugar ya no está disponible.');
 if(version!==undefined&&version!==p.version)placeFail('La ficha cambió desde que la abriste. Revisá los datos antes de guardar.');
 return p;
}
/** Token binds both chains and the actual descendant inventory/versions reviewed. */
export async function placeImpact(tx:Transaction,id:string,parentId:string|null):Promise<PlaceImpact>{
 const p=await requirePlaceDetail(tx,id),parent=parentId?await placeChain(tx,parentId):[];
 if(parentId&&!parent.length)placeField('parentId','El lugar superior ya no está disponible.');
 if(parent.some(n=>n.id===p.id))placeField('parentId','Un lugar no puede depender de sí mismo ni de sus descendientes.');
 const descendants=await tx<{id:string;version:string;active:boolean;relativeEligible:boolean}[]>`with recursive descendants as (
  select id,version,active,active as eligible,array[id] visited from places where parent_id=${id}
  union all select p.id,p.version,p.active,d.eligible and p.active,d.visited||p.id from places p join descendants d on p.parent_id=d.id where not p.id=any(d.visited)
 ) select id,version::text,active,eligible as "relativeEligible" from descendants order by id`;
 const parentEligible=parent.every(n=>n.active);
 const token=placeFingerprint({current:p.path.map(n=>[n.id,n.parentId,n.active,n.version]),proposed:parent.map(n=>[n.id,n.parentId,n.active,n.version]),descendants:descendants.map(n=>[n.id,n.version,n.active,n.relativeEligible])});
 return {id,version:p.version,parentId,chainVersion:token,descendants:descendants.length,affectedEligible:descendants.filter(d=>d.relativeEligible).length,parentEligible,eligible:p.eligible};
}
export function ownStorage(values:PlaceOwnFields){const {name,kind,...fields}=values;return {name,kind,fields};}
