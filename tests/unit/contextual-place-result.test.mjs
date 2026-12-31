import test from 'node:test';import assert from 'node:assert/strict';
import{checkedContextualCreation,checkedContextualReview,checkedContextualOption}from'../../lib/contextual-place-result.ts';import{uuid}from'./helpers.mjs';
const id=uuid(1),token='a'.repeat(64),saved={saved:true,id,version:'1',outcome:'created'},option={id,name:'Lugar ficticio',kind:'other',path:[{id,name:'Lugar ficticio'}],selectionVersion:token};
test('contextual creation requires an unambiguous confirmed identity and durable outcome',()=>{
 for(const value of[undefined,null,'ok',{},true,{saved:true},{...saved,id:3},{...saved,id:undefined},{...saved,version:undefined},{...saved,version:'0'},{...saved,outcome:'updated'},{...saved,error:''},{...saved,fieldErrors:{}},{...saved,saved:1}])assert.notEqual(checkedContextualCreation(value).saved,true);
 assert.deepEqual(checkedContextualCreation(saved),{saved:true,id});assert.equal(checkedContextualCreation({...saved,outcome:'replayed'}).id,id);
 const failure={error:'Permiso',fieldErrors:{name:['Uno','Dos'],kind:'Falta'}};assert.deepEqual(checkedContextualCreation(failure),failure);
});
test('review payload is validated without interpreting messages or manufacturing matches',()=>{
 const review={token,total:1,matches:[{id,name:'Lugar ficticio',path:['Superior','Lugar ficticio']}]};assert.deepEqual(checkedContextualReview(review),review);
 for(const value of[undefined,{}, {...review,token:'z'.repeat(64)},{...review,total:0},{...review,total:1.2},{...review,matches:[{id:5,name:'A',path:['A']}]},{...review,matches:[{id,name:'',path:[]}]},{...review,matches:'none'}])assert.equal(checkedContextualReview(value),null);
});
test('recovered selector payload requires its actual chain version and compatible path',()=>{
 assert.deepEqual(checkedContextualOption(option),option);
 for(const value of[undefined,{...option,id:5},{...option,kind:'unknown'},{...option,selectionVersion:'1'},{...option,path:[]},{...option,path:[{id:uuid(2),name:'Other'}]},{...option,path:[{id,name:'A'},{id,name:'A'}]},{...option,path:[{id:9,name:'A'}]}])assert.equal(checkedContextualOption(value),null);
});
