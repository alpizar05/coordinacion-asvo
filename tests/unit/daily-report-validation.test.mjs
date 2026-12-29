import test from'node:test';import assert from'node:assert/strict';import{validateDailyDeclarations}from'../../lib/outing-report-daily-validation.ts';
const id='22222222-2222-4222-8222-000000000001';const roster=[{id,volunteerId:id,starts:'2030-01-01',ends:'2030-01-02'}],period={starts:'2030-01-01',ends:'2030-01-02'};
const row=extra=>({registrationId:id,date:'2030-01-01',participation:'participo',hours:8,observation:'',...extra});
test('final validation keeps original input indexes after a malformed row',()=>{
 const result=validateDailyDeclarations([null,row({hours:null})],roster,period,true);
 assert.ok(result.fieldErrors['daily.0.registrationId']);assert.ok(result.fieldErrors['daily.1.hours']);assert.equal(result.fieldErrors['daily.0.hours'],undefined);
});
test('calendar end at year 9999 never overflows and a full leap day remains valid',()=>{
 for(const date of ['9999-12-31','2028-02-29']){
 const r=[{id,volunteerId:id,starts:date,ends:date}];assert.deepEqual(validateDailyDeclarations([row({date})],r,{starts:date,ends:date},true).fieldErrors,{});
 }
});
test('daily policies distinguish draft, pending, unknown duration, zero and optional legacy observations',()=>{
 assert.deepEqual(validateDailyDeclarations([],roster,period).fieldErrors,{});
 for(const hours of [-1,0,1.5,'2',25,NaN,Infinity])assert.ok(validateDailyDeclarations([row({hours})],roster,period).fieldErrors['daily.0.hours']);
 assert.deepEqual(validateDailyDeclarations([row({hours:13})],roster,period).fieldErrors,{});
 assert.deepEqual(validateDailyDeclarations([row({hours:24,observation:'Jornada excepcional'})],roster,period).fieldErrors,{});
 assert.ok(validateDailyDeclarations([row({participation:'no_participo',hours:0})],roster,period).fieldErrors['daily.0.hours']);
 const final=validateDailyDeclarations([row({participation:'sin_registrar',hours:null})],roster,period,true);assert.ok(final.fieldErrors['daily.0.participation']);
});
test('unknown individual dates and missing coverage cannot silently finalize, and dates are not clamped to outing',()=>{
 const invalid=validateDailyDeclarations([row()], [{...roster[0],starts:''}],period,true);assert.ok(invalid.fieldErrors.daily);
 assert.ok(validateDailyDeclarations([row()],roster,period,true).fieldErrors.daily);
 assert.deepEqual(validateDailyDeclarations([row(),row({date:'2030-01-02',participation:'no_participo',hours:null})],roster,period,true).fieldErrors,{});
 assert.ok(validateDailyDeclarations([row(),row()],roster,period).fieldErrors['daily.1.date']);
});

import {validateReport}from'../../lib/outing-report-validation.ts';
test('daily attendance uses its own field group while legacy selection still requires participants',()=>{const values={labour:[],location:'',activity:'',starts:'',ends:'',actions:'',host:'',observations:''};assert.ok(validateReport(values,[],false,false).participants);assert.equal(validateReport(values,[],false,false,'daily_v1').participants,undefined);});
