import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parsePlaceValues,parsePlaceCommand,placeVersion,placeInputFeedback} from '../../lib/place-validation.ts';
import {validPlaceChain,chainVersion,selectionItem} from '../../lib/place-hierarchy.ts';
import {allows} from '../../lib/authorization.ts';
import {fixtureOwn} from '../fixtures/places/data.mjs';
const id='00000000-0000-4000-8000-000000000001',child='00000000-0000-4000-8000-000000000002';
const values=fixtureOwn();
const command=()=>({creationIntent:id,parentId:null,expectedChainVersion:null,active:true,values});
test('places collect independent invalid fields and reject non-object/hidden mutation input',()=>{
 const r=parsePlaceValues({...values,name:'',kind:'unknown',latitude:91,longitude:-181});for(const key of ['name','kind','latitude','longitude'])assert(r.fieldErrors[key]);
 for(const input of [null,[],new FormData(),new Date()])assert(parsePlaceValues(input).fieldErrors.values);
 assert(parsePlaceValues({...values,parentId:id}).fieldErrors.values);assert(parsePlaceCommand({...command(),grants:['general']},'create').fieldErrors.values);
});
test('places preserve explicit unknown, coordinate zero and true calendar dates',()=>{
 const r=parsePlaceValues({...values,latitude:0,longitude:0,verifiedOn:'2024-02-29'});assert.equal(r.data.latitude,0);assert.equal(r.data.shortName,null);
 for(const date of ['2026-02-29','2026-04-31'])assert(parsePlaceValues({...values,verifiedOn:date}).fieldErrors.verifiedOn);
 const partial=parsePlaceValues({...values,latitude:0,longitude:null});assert(partial.fieldErrors.latitude&&partial.fieldErrors.longitude);
 assert(parsePlaceValues({...values,latitude:NaN,longitude:Infinity}).fieldErrors.latitude);
});
test('places enforce limits and full edit replacement, never silently truncate',()=>{
 assert(parsePlaceValues({...values,name:'x'.repeat(240)}).data);assert(parsePlaceValues({...values,name:'x'.repeat(241)}).fieldErrors.name);
 assert(parsePlaceValues({...values,description:'x'.repeat(5001)}).fieldErrors.description);assert(parsePlaceValues({...values,aliases:Array(21).fill('alias')}).fieldErrors.aliases);
 assert(parsePlaceValues({name:'Solo nombre',kind:'sector'},true).fieldErrors.values);
});
test('place commands require explicit booleans, references and valid versions',()=>{
 assert(parsePlaceCommand(command(),'create').data);assert(parsePlaceCommand({...command(),active:undefined},'create').fieldErrors.active);
 assert(parsePlaceCommand({...command(),parentId:undefined},'create').fieldErrors.parentId);
 assert(parsePlaceCommand({...command(),parentId:id},'create').fieldErrors.expectedChainVersion);
 const move={id,expectedVersion:'1',parentId:null,expectedChainVersion:'a'.repeat(64),confirmEligibilityImpact:false};assert(parsePlaceCommand(move,'move').data);
 assert(parsePlaceCommand({...move,expectedVersion:'0'},'move').fieldErrors.expectedVersion);assert(parsePlaceCommand({...move,confirmEligibilityImpact:'on'},'move').fieldErrors.confirmEligibilityImpact);
 assert(!placeVersion('9223372036854775808'));assert(placeVersion('9223372036854775807'));
});
test('place chain detects disconnections/cycles; inactive ancestors suppress new selections',()=>{
 const root={id,name:'Raíz ficticia',kind:'sector',parentId:null,active:true,version:'1'};
 const leaf={...root,id:child,name:'Hijo ficticio',parentId:id};assert(validPlaceChain([root,leaf]));assert(!validPlaceChain([leaf]));assert(!validPlaceChain([root,leaf,root]));
 const dto=selectionItem([root,leaf]);assert.deepEqual(Object.keys(dto).sort(),['id','kind','name','path','selectionVersion']);assert(!('active' in dto));assert.equal(selectionItem([{...root,active:false},leaf]),null);
 assert.notEqual(chainVersion([root,leaf]),chainVersion([{...root,version:'2'},leaf]));assert.notEqual(chainVersion([root,leaf]),chainVersion([{...root,name:'Otro nombre',version:'2'},leaf]));
});
test('new place policies keep admin separate and selector strictly contextual',()=>{
 const principal=role=>({subject:'fictitious',grants:[{role,unit:role==='unidad'?'UEA':''}]});
 for(const op of ['places.read','places.create','places.update','places.move','places.set-status']){
  assert(allows(principal('general'),op));for(const user of [null,principal('admin'),principal('unidad')])assert(!allows(user,op));
 }
 assert(!allows(principal('general'),'places.select'));assert(allows(principal('general'),'places.select',{unit:'UEA'}));assert(allows(principal('unidad'),'places.select',{unit:'UEA'}));assert(!allows(principal('unidad'),'places.select',{unit:'BRIF'}));assert(!allows(principal('admin'),'places.select',{unit:'UEA'}));assert(!allows(principal('general'),'places.delete'));
});

test('place feedback keeps metadata/conflicts general and independent user fields together',()=>{
 const feedback=placeInputFeedback({expectedVersion:'Versión inválida',name:'Nombre requerido',latitude:'Latitud inválida'});assert.equal(feedback.error,'Versión inválida');assert.deepEqual(feedback.fieldErrors,{name:'Nombre requerido',latitude:'Latitud inválida'});
});

test('place command UUIDs are canonical regardless of display case',()=>{
 const upper='ABCDEF01-ABCD-4ABC-8ABC-ABCDEFABCDEF';const r=parsePlaceCommand({creationIntent:upper,parentId:upper,expectedChainVersion:'a'.repeat(64),active:true,values},'create');assert.equal(r.data.creationIntent,upper.toLowerCase());assert.equal(r.data.parentId,upper.toLowerCase());
});
