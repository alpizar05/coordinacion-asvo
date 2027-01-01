import {test}from'node:test';import assert from'node:assert/strict';import{reconciledRecordReady,coordinationRecordMatches}from'../../lib/coordination-records.ts';
const ready={entity:'inscripciones',parentOuting:true,parentCall:true,hasChildOuting:true,hasPerson:true,responsibleRegistration:true,conflict:false,operationalRegistration:false};
test('la integración exige relaciones explícitas, conserva desconocidos y no usa nombres o fechas para vincular',()=>{
 for(const entity of ['convocatorias','salidas','inscripciones','informes'])assert(reconciledRecordReady({...ready,entity}));
 assert(!reconciledRecordReady({...ready,parentOuting:false}));assert(!reconciledRecordReady({...ready,hasPerson:false}));assert(!reconciledRecordReady({...ready,entity:'salidas',parentCall:false}));assert(!reconciledRecordReady({...ready,entity:'convocatorias',hasChildOuting:false}));assert(!reconciledRecordReady({...ready,entity:'informes',responsibleRegistration:false}));assert(!reconciledRecordReady({...ready,entity:'revisiones'}));
});
test('una inscripción enlazada ya tiene una fila operativa y los conflictos no son registros resueltos',()=>{assert(!reconciledRecordReady({...ready,operationalRegistration:true}));assert(!reconciledRecordReady({...ready,conflict:true}));});
test('filtros comunes no convierten desconocidos ni amplían rangos invertidos',()=>{
 const row={title:'Área ficticia',person:'Persona',unit:'BRIF',starts:null,ends:null,status:'Sin estado documentado',category:null};
 assert(coordinationRecordMatches(row,{}));assert(coordinationRecordMatches(row,{search:'area',status:'todos'}));assert(!coordinationRecordMatches(row,{from:'2026-01-01'}));assert(!coordinationRecordMatches({...row,starts:'2026-01-01',ends:'2026-01-03'},{from:'2026-02-01',to:'2026-01-01'}));assert(!coordinationRecordMatches(row,{unit:'UEA'}));assert(!coordinationRecordMatches(row,{status:'confirmada'}));assert(!coordinationRecordMatches(row,{category:'curso'}));assert.equal(row.starts,null);
});

test('ámbito y relación heredados no amplían resultados',()=>{const r={title:'Ficticio',person:null,unit:'',starts:null,ends:null,status:'',category:null,scope:'principal',relations:['source']};assert(coordinationRecordMatches(r,{scope:'principal',relation:'source'}));assert(!coordinationRecordMatches(r,{scope:'reserva'}));assert(!coordinationRecordMatches(r,{relation:'other'}));});
