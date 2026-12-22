import {test} from 'node:test';import assert from 'node:assert/strict';
import {parseRegistryCsv,normalizeImportPhone} from '../../lib/registry-csv.ts';
const headers='identificacion,nombre,primer_apellido,segundo_apellido,correo,telefono,telefonos_adicionales,fecha_nacimiento,fecha_nacimiento_original,numero_poliza,situacion_poliza,fuentes,estado_migracion';
const context={reviewCsv:'identificacion,campo,detalle\n800000002,inclusion,Inclusión por decidir\n800000003,fecha_nacimiento,Fecha original no confirmada\n',excludedCsv:'identificacion,motivo\n800000004,Baja confirmada\n'};
test('extended CSV keeps separate surnames/international phones and policies unverified',()=>{
 const {rows}=parseRegistryCsv(headers+'\n800-000-001,Persona,Ficticia,Local,,+506 80000001,+1 (202) 555-0101|12025550101,2000-02-29,29/02/2000,000POL,Número registrado; vigencia no verificada,Fuente ficticia,lista_para_revision','volunteers',context);
 assert.equal(rows[0].valid,true);assert.equal(rows[0].values.second_surname,'Local');assert.equal(rows[0].id,'800000001');assert.equal(rows[0].values.whatsapp,'+50680000001');assert.deepEqual(rows[0].values.additional_phones,['+12025550101']);assert.equal(rows[0].values.policies[0].number,'000POL');assert.equal(rows[0].values.birth,'2000-02-29');assert.equal(rows[0].values.import_metadata.fecha_nacimiento_original,'29/02/2000');
});
test('review and exclusion companions protect reserved identities and uncertain dates',()=>{
 const body=['800000002,Reservada,Ficticia,Local,,,,,,,,Fuente,revisar_exclusion_contactos','800000003,Fecha,Ficticia,Local,,,,2021-08-11,11/08/2021,,,Fuente,lista_para_revision','800000004,Excluida,Ficticia,Local,,,,,,,,Fuente,lista_para_revision'].join('\n');
 assert.ok(parseRegistryCsv(headers+'\n'+body,'volunteers').message);
 const {rows}=parseRegistryCsv(headers+'\n'+body,'volunteers',context);assert.ok(rows[0].review.length);assert.equal(rows[0].checked,false);assert.equal('birth'in rows[1].values,false);assert.equal(rows[1].values.import_metadata.fecha_nacimiento_original,'11/08/2021');assert.equal(rows[2].valid,false);assert.equal(rows[2].excluded,true);
});
test('duplicates block all affected rows; impossible dates and policy contradictions are errors',()=>{
 const csv=headers+'\n800000001,Una,Ficticia,Local,,,,2023-02-29,,0001,No cuenta con póliza,Fuente,lista_para_revision\n800-000-001,Otra,Ficticia,Local,,,,,,,,Fuente,lista_para_revision';
 const {rows}=parseRegistryCsv(csv,'volunteers',context);assert.ok(rows.every(r=>!r.valid));assert.ok(rows[0].issues.some(i=>i.column==='fecha_nacimiento'));assert.ok(rows[0].issues.some(i=>i.column==='situacion_poliza'));
 assert.equal(normalizeImportPhone('+34 612 345 678'),'+34612345678');assert.equal(normalizeImportPhone('abc'),null);
});
test('confirmed absence of policy stays a declaration without fabricated policy or dates',()=>{
 const {rows}=parseRegistryCsv(headers+'\n800000005,Sin,Ficticia,Local,,,,,, ,No cuenta con póliza: confirmado por usuario,Fuente,lista_para_revision','volunteers',context);
 assert.equal(rows[0].valid,true);assert.equal(rows[0].values.policies,undefined);assert.match(rows[0].values.policy_declaration,/No cuenta/);
});
