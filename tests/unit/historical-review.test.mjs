import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,csvPresentation} from '../../lib/historical-review/csv.mjs';
import {planReview,identity,realDate,realTimestamp} from '../../lib/historical-review/plan.mjs';
import {unitLiteral} from '../../lib/historical-review/contract.mjs';
import {fixture} from '../fixtures/historical-review/package.mjs';
const codes=result=>result.validation.findings.map(f=>f.code);
test('CSV BOM, multiline, comma, escaped quotes, trailing empty and exact literal',()=>{
 const result=parseCsv(Buffer.from('\uFEFFa,b,c\r\n"uno, dos","comillas ""sí""\r\nsegunda línea",\r\n'),['a','b','c']);
 assert.deepEqual(result.rows[0].raw,{a:'uno, dos',b:'comillas "sí"\r\nsegunda línea',c:''});assert.equal(result.rows.length,1);
});
test('reject malformed headers, columns, UTF8, BOM, quoting and configured limits',()=>{
 for(const [text,code]of [['\uFEFFa,a\n','ENCABEZADO_DUPLICADO'],['\uFEFFb,a\n','ENCABEZADO_INCORRECTO'],['\uFEFFa,b\n1\n','COLUMNAS_INCORRECTAS'],['a,b\n','BOM_UTF8_REQUERIDO'],['\uFEFFa,b\n"x','COMILLAS_SIN_CERRAR'],['\uFEFFa,b\n"x"z,y','TEXTO_TRAS_COMILLAS'],['\uFEFFa,b\nx"y,z','COMILLAS_NO_ESCAPADAS']])assert.throws(()=>parseCsv(Buffer.from(text),['a','b']),e=>e.code===code);
 assert.throws(()=>parseCsv(Buffer.from([239,187,191,255]),['a']),e=>e.code==='UTF8_INVALIDO');
 assert.throws(()=>parseCsv(Buffer.from('\uFEFFa\nabc'),['a'],{maxCell:2}),e=>e.code==='CELDA_DEMASIADO_GRANDE');
 assert.throws(()=>parseCsv(Buffer.from('\uFEFFa\nx\ny'),['a'],{maxRecords:1}),e=>e.code==='DEMASIADOS_REGISTROS');
});
test('text IDs retain leading zeros and twelve digits; unknowns reversible and no implicit effects',()=>{
 const r=planReview(fixture().build());assert.equal(r.validation.structurallyValid,true);assert.equal(r.plan.aplicable,false);assert.equal(r.plan.target.comparisonPerformed,false);
 const lead=r.plan.records.find(v=>v.entity==='inscripciones'&&v.reference==='I-1');assert.equal(lead.values.identificacion,'001234567');assert.equal(lead.values.estado,null);assert.equal(lead.raw.estado,'');assert.equal(lead.values.recibida_en,null);
 assert(r.plan.records.some(v=>v.values.identificacion==='001234567890'));assert(r.plan.records.every(v=>v.operationalEffects===false));assert.equal(r.plan.summary.responsibleLinksValid,2);assert.equal(r.plan.summary.unknownLeadControls,1);
 assert(codes(r).includes('COMPLETADA_EQUIVALENCIA_SIN_EFECTOS'));assert(!codes(r).includes('DESCONOCIDO_SIN_RESPALDO'));
});
test('real calendars and zoned timestamps; no overflow or date-only timestamp',()=>{
 assert(realDate('2024-02-29'));for(const d of ['2026-02-29','2026-04-31','2026-13-01','0000-01-01'])assert(!realDate(d));
 assert(realTimestamp('2026-01-01T08:30:00-06:00'));for(const d of ['2026-02-30T00:00:00Z','2026-01-01','2026-01-01T24:00:00Z','2026-01-01T00:00:00+14:30'])assert(!realTimestamp(d));
 const f=fixture();f.data.salidas[0].inicio='2026-02-30';assert(codes(planReview(f.build())).includes('FECHA_INVALIDA'));
 f.data.salidas[0].inicio='2026-01-04';assert(codes(planReview(f.build())).includes('RANGO_INVERTIDO'));
});
test('duplicate and orphan references, source provenance and conflicting lead',()=>{
 const f=fixture();f.data.inscripciones.push({...f.data.inscripciones[0]});f.data.salidas[0].convocatoria_ref='missing';f.data.informes[0].responsable_identificacion='999999999';f.data.informes[1].fuente_archivo='';
 const r=planReview(f.build());for(const code of ['REFERENCIA_DUPLICADA','REFERENCIA_HUERFANA','RESPONSABLE_INCOMPATIBLE','DATO_REQUERIDO'])assert(codes(r).includes(code));assert.equal(r.validation.structurallyValid,false);
});
test('reserve is separate, retained in full, disjoint and cannot satisfy a main dependency',()=>{
 const f=fixture();let r=planReview(f.build());assert.equal(r.plan.records.some(v=>v.reference==='I-RES'),false);assert.equal(r.plan.reserve.records.length,2);assert.equal(r.plan.summary.balance.inscripciones,3);
 f.data.informes[0].responsable_inscripcion_ref='I-RES';r=planReview(f.build());assert(codes(r).includes('DEPENDENCIA_DE_RESERVA'));
 f.reserve.inscripciones[0].inscripcion_ref='I-1';assert(codes(planReview(f.build())).includes('PRINCIPAL_RESERVA_SOLAPADOS'));
});
test('same package deterministic; changed version changes hash, never origin identity',()=>{
 const f=fixture(),r=planReview(f.build());assert.deepEqual(r,planReview(f.build()));
 f.data.convocatorias[0].titulo='Corrección de texto';const next=planReview(f.build());
 assert.notEqual(next.plan.packageFingerprint,r.plan.packageFingerprint);assert.deepEqual(next.plan.records.map(v=>v.originId),r.plan.records.map(v=>v.originId));assert.notEqual(identity('a','salidas','x'),identity('b','salidas','x'));assert.notEqual(identity('a','salidas','x'),identity('a','informes','x'));
});
test('approved unit literal preserved with technical incompatibility, no alias',()=>{
 const f=fixture();f.data.convocatorias[0].unidad=unitLiteral;f.evidence.units={valor_confirmado:unitLiteral,registros:{'convocatorias.csv':['C-1']}};
 const r=planReview(f.build());assert(codes(r).includes('UNIDAD_LITERAL_CONFIRMADA_FUERA_CATALOGO'));assert.equal(r.plan.records.find(v=>v.reference==='C-1').values.unidad,unitLiteral);
});
test('pending is not universally blocking, resolved without date preserved, proposal not applied',()=>{
 const f=fixture();f.data.revisiones[0].valor_propuesto='confirmada';const r=planReview(f.build());assert.equal(r.validation.structurallyValid,true);assert.equal(r.plan.records.find(v=>v.reference==='I-1').values.estado,null);
 const resolved=r.plan.records.find(v=>v.reference==='R-6');assert.equal(resolved.values.revisado_en,null);assert.equal(resolved.reviewClassification,'decision_cerrada');
});
test('scope injection, inventory mismatch, unknown unapproved fields and unsafe spreadsheet output',()=>{
 const f=fixture();f.data.asistencia.push({asistencia_ref:'A-1',informe_ref:'F-1',inscripcion_ref:'I-2',identificacion:'001234567890',asistencia:'participo',fuente_archivo:'ficticia',fuente_registro:'1'});f.evidence.outings.salidas=[];
 const input=f.build();input.baseline.conteos_csv.informes=99;const r=planReview(input);for(const code of ['CAMBIO_DE_ALCANCE','CONTEO_DIFIERE_DE_MANIFIESTO','DESCONOCIDO_SIN_RESPALDO'])assert(codes(r).includes(code));
 assert(csvPresentation([{x:'=HYPERLINK("bad")'}],['x']).includes("'=HYPERLINK"));
});
test('closed unknown decisions must not be silently replaced; received_at already nullable locally',()=>{
 const f=fixture();f.data.salidas[0].cupo='5';f.data.informes[0].estado='finalizado';
 const r=planReview(f.build());assert(codes(r).filter(c=>c==='DECISION_CERRADA_DIFIERE').length>=2);
 const clean=planReview(fixture().build());assert(codes(clean).includes('RECEPCION_NULL_ADMITIDA_BASELINE_SIN_FIFO'));assert(!clean.validation.findings.some(v=>v.code==='MODELO_OPERATIVO_NO_PRESERVA_DESCONOCIDO'&&v.field==='recibida_en'));
});
test('missing or malformed decision proof is visible, never an implicit approval',()=>{
 const f=fixture();f.evidence.outings.salidas=123;const r=planReview(f.build());assert(codes(r).includes('CONTRATO_DECISION_INVALIDO'));assert.equal(r.validation.structurallyValid,false);
 const input=fixture().build();delete input.files['antecedentes/decisiones/Autorizacion inscripciones historicas derivadas de informes.json'];assert(codes(planReview(input)).includes('EVIDENCIA_PERFIL_AUSENTE'));
});
test('complementary reports keep distinct owners and no inference from periods contained in a block',()=>{
 const f=fixture();f.data.revisiones=f.data.revisiones.filter(r=>r.campo!=='llegada');const r=planReview(f.build());assert.equal(r.plan.summary.responsibleLinksValid,2);assert(!codes(r).includes('PERIODO_INDIVIDUAL_SIN_CONTROL'));assert.equal(r.plan.summary.outsideBlockRecords,0);
 f.data.inscripciones[0].llegada='2025-12-31';assert(codes(planReview(f.build())).includes('PERIODO_INDIVIDUAL_SIN_CONTROL'));
});
test('reserve exact reference inventory is checked against its decision, not just totals',()=>{
 const f=fixture();f.evidence.reservation.inscripciones_reserva=['DIFFERENT'];const r=planReview(f.build());assert(codes(r).includes('REFERENCIAS_RESERVA_DIFIEREN_DECISION'));
});
test('withdrawn source report cannot reappear as an active proposal',()=>{
 const f=fixture(),input=f.build();f.data.informes[0].fuente_registro='Informes!A4:M4; Fila exportación=999';const withChanged=f.build();withChanged.files['antecedentes/Antecedente informe 470 retirado.json']=Buffer.from(JSON.stringify({informe_original:'999'}));const r=planReview(withChanged);assert(codes(r).includes('INFORME_RETIRADO_REINSERTADO'));assert.equal(input.files['informes.csv'].equals(withChanged.files['informes.csv']),false);
});
