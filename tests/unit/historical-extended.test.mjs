import {test}from'node:test';import assert from'node:assert/strict';
import {fixture}from'../fixtures/historical-review/package.mjs';
import {planReview}from'../../lib/historical-review/plan.mjs';
import {unitLiteral}from'../../lib/historical-review/contract.mjs';
import {extendReview,historicalField}from'../../lib/historical-review/archive-review.mjs';
import {validateExtendedReview}from'../../lib/historical-review/extended-contract.mjs';
import {placePathLimit}from'../../lib/historical-review/place-review.mjs';
const run=f=>extendReview(planReview(f.build()));
const find=(r,ref)=>r.extended.archive.records.find(v=>v.reference===ref);
test('archival projection retains null, false, zero, literal and textual identifications without effects',()=>{
 const f=fixture();Object.assign(f.data.inscripciones[0],{transporte_propio:'no',espacios_ofrecidos:'0',observaciones:'Texto ficticio\n'+'x'.repeat(700)});f.data.convocatorias[0].unidad=unitLiteral;f.evidence.units={valor_confirmado:unitLiteral,registros:{'convocatorias.csv':['C-1']}};
 const result=run(f),r=find(result,'I-1');assert.equal(r.fields.estado.value,null);assert.equal(r.fields.transporte_propio.value,false);assert.equal(r.fields.espacios_ofrecidos.value,0);assert.equal(r.personMatch.identification,'001234567');assert.equal(r.personMatch.volunteerId,null);assert.equal(find(result,'I-2').personMatch.identification,'001234567890');assert.equal(r.raw.observaciones,f.data.inscripciones[0].observaciones);assert.equal(find(result,'C-1').fields.unidad.value,unitLiteral);assert.equal(find(result,'C-1').operationalUnit,null);assert.equal(result.extended.archive.aplicable,false);assert.deepEqual(validateExtendedReview(result.extended),[]);
});
test('immutable extension and revisions independent of package hash, identities stable across corrections',()=>{
 const f=fixture(),base=planReview(f.build()),copy=structuredClone(base),first=extendReview(base);assert.deepEqual(base,copy);assert.deepEqual(extendReview(base),first);
 f.data.convocatorias[0].titulo='Título corregido ficticio';const next=run(f);assert.notEqual(next.plan.packageFingerprint,first.plan.packageFingerprint);assert.equal(find(next,'I-1').revisionKey,find(first,'I-1').revisionKey);assert.equal(find(next,'C-1').originId,find(first,'C-1').originId);assert.notEqual(find(next,'C-1').revisionKey,find(first,'C-1').revisionKey);
});
test('complementary reports retain independent leads, unknown state and no attendance or operational assignment',()=>{
 const r=run(fixture());const a=find(r,'F-1'),b=find(r,'F-2');assert.equal(a.fields.estado.value,null);assert.equal(a.relations.find(v=>v.field==='responsable_inscripcion_ref').originId,find(r,'I-1').originId);assert.equal(b.relations.find(v=>v.field==='responsable_inscripcion_ref').originId,find(r,'I-2').originId);for(const row of r.extended.archive.records){assert.equal(row.operationalStatus,null);assert.equal(row.attendanceAccredited,false);assert.equal(row.operationalEffects,false);}assert.equal(find(r,'I-2').fields.estado.value,'confirmada');assert.equal(find(r,'I-2').fields.estado_original.value,'completada');assert.equal(find(r,'I-1').fields.recibida_en.precision,'desconocida');
});
test('invalid typed values remain literal and unresolved, never fabricated false/rounded number/date',()=>{
 for(const [field,value]of [['fechas_flexibles','maybe'],['cupo','1.5'],['espacios_ofrecidos','9007199254740992'],['inicio','2025-02-29'],['recibida_en','2026-01-01']]){const out=historicalField(field,value);assert.equal(out.literal,value);assert.equal(out.value,null);assert.equal(out.knowledge,'no_resuelto');}
 assert.equal(historicalField('inicio','2024-02-29').value,'2024-02-29');assert.equal(historicalField('recibida_en','2026-01-01T09:15:00-06:00').value,'2026-01-01T09:15:00-06:00');
});
test('reserve never becomes principal or satisfies responsible link; incompatible lead is visible',()=>{
 const f=fixture();f.data.informes[0].responsable_inscripcion_ref='I-RES';let r=run(f);assert(!r.extended.archive.records.some(v=>v.reference==='I-RES'));assert.equal(r.extended.archive.reserve.aplicable,false);assert.equal(find(r,'F-1').relations[1].originId,null);assert.equal(find(r,'F-1').relations[1].status,'dependencia_de_reserva');f.data.informes[0].responsable_inscripcion_ref='I-2';r=run(f);assert(r.extended.archive.issues.some(v=>v.code==='RESPONSABLE_HISTORICO_INCOMPATIBLE'));
});
test('three-level chain shared exactly, terminal correspondence explicit and report place independent',()=>{
 const f=fixture();f.data.convocatorias[0].lugar='Área ficticia A — Parque ficticio B — Sector ficticio C';f.data.salidas[0].lugar=f.data.convocatorias[0].lugar;f.data.informes[0].lugar_visitado='Área ficticia A — Parque ficticio B — Sector ficticio D';const r=run(f).extended.places;
 assert.equal(r.candidates.length,4);const root=r.candidates.find(v=>v.name==='Área ficticia A'),park=r.candidates.find(v=>v.name==='Parque ficticio B'),c=r.candidates.find(v=>v.name==='Sector ficticio C'),d=r.candidates.find(v=>v.name==='Sector ficticio D');assert.equal(root.parentCandidateRef,null);assert.equal(park.parentCandidateRef,root.candidateRef);assert.equal(c.parentCandidateRef,park.candidateRef);assert.equal(d.parentCandidateRef,park.candidateRef);assert.equal(r.correspondences.find(v=>v.recordReference==='C-1').terminalCandidateRef,c.candidateRef);assert.equal(r.correspondences.find(v=>v.recordReference==='F-1').terminalCandidateRef,d.candidateRef);assert.equal(r.correspondences.find(v=>v.recordReference==='F-2').terminalCandidateRef,null);
 for(const n of r.candidates){assert.equal(n.kind,null);assert.equal(n.active,null);assert.equal(n.placeId,null);}
});
test('separator variants are proposals requiring review; internal hyphen/comma preserved',()=>{
 const f=fixture();f.data.convocatorias[0].lugar='Área ficticia - Parque ficticio – Sector Norte-Sur, comunidad';const p=run(f).extended.places,c=p.correspondences[0];assert.equal(c.path.length,3);assert.equal(c.path[2],'Sector Norte-Sur, comunidad');assert(c.issues.includes('VARIANTE_SEPARADOR_REVISAR'));assert.equal(c.original,f.data.convocatorias[0].lugar);
});
test('same name in different parents and incomplete route remain distinct and flagged; no name fusion',()=>{
 const f=fixture();f.data.convocatorias[0].lugar='Área ficticia A — Sector ficticio';f.data.salidas[0].lugar='Área ficticia B — Sector ficticio';f.data.informes[0].lugar_visitado='Sector ficticio';const p=run(f).extended.places,nodes=p.candidates.filter(v=>v.name==='Sector ficticio');assert.equal(nodes.length,3);assert.equal(new Set(nodes.map(v=>v.candidateRef)).size,3);assert(nodes.every(v=>v.issues.includes('HOMONIMO_O_RUTA_INCOMPLETA')));
});
test('bad/repeated segments and bounded proposals preserve source, never truncate it',()=>{
 for(const literal of ['Área — — Sector','Área — Sector —','Área — Área',Array.from({length:placePathLimit+1},(_,i)=>'n'+i).join(' — '),'x'.repeat(241)]){const f=fixture();f.data.convocatorias[0].lugar=literal;const p=run(f).extended.places,c=p.correspondences[0];assert.equal(c.original,literal);assert(c.issues.length>0);if(literal!=='Área — Área')assert.equal(c.terminalCandidateRef,null);}
});
test('proposal identity independent of package version; changed path produces unresolved new proposal, never UUID reuse',()=>{
 const f=fixture(),a=run(f);f.data.convocatorias[0].titulo='Otro título';const b=run(f);assert.deepEqual(a.extended.places.candidates,b.extended.places.candidates);f.data.convocatorias[0].lugar='Otra ruta ficticia';const c=run(f);assert.equal(a.extended.places.correspondences[0].reference,c.extended.places.correspondences[0].reference);assert.notEqual(a.extended.places.correspondences[0].terminalCandidateRef,c.extended.places.correspondences[0].terminalCandidateRef);assert.equal(c.extended.places.correspondences[0].placeId,null);
});
test('runtime rejects apply/effects, fabricated master matches, invalid versions, fields and parent references',()=>{
 const base=run(fixture()).extended;const mutations=[r=>r.archive.aplicable=true,r=>r.archive.records[0].operationalEffects=true,r=>r.archive.records.find(v=>v.entity==='inscripciones').personMatch.volunteerId='fake',r=>r.places.correspondences[0].placeId='fake',r=>r.places.candidates[0].parentCandidateRef='fake',r=>r.archive.version='future',r=>r.archive.records[0].fields.titulo.value=Infinity,r=>r.archive.records[0].raw={titulo:'missing'},r=>r.archive.records[0].originId='fake',r=>r.places.correspondences[0].decision='aprobada',r=>r.saved=true,r=>r.places.candidates[0].unexpected='data',r=>r.archive.records.find(v=>v.entity==='inscripciones').personMatch.unexpected='data'];for(const mutate of mutations){const r=structuredClone(base);mutate(r);assert(validateExtendedReview(r).length>0);}
});
test('duplicate source identities are diagnosed without replacing raw evidence in the base review',()=>{const f=fixture();f.data.inscripciones.push({...f.data.inscripciones[0]});const r=run(f);assert(r.extended.archive.issues.some(v=>v.code==='IDENTIDAD_DUPLICADA_EN_ORIGEN'));assert.equal(r.plan.records.filter(v=>v.reference==='I-1').length,2);});

test('duplicate place source is quarantined from proposals, raw alternatives retained for review',()=>{const f=fixture();f.data.convocatorias.push({...f.data.convocatorias[0],lugar:'Otro lugar ficticio'});const r=run(f);assert.equal(r.plan.records.filter(v=>v.reference==='C-1').length,2);assert(!r.extended.places.correspondences.some(c=>c.recordReference==='C-1'));assert(r.extended.places.issues.some(i=>i.code==='ORIGEN_DUPLICADO_SIN_PROPUESTA_DE_LUGAR'));});
test('runtime rejects arbitrary malformed envelopes without throwing and rejects broken relation payloads',()=>{for(const bad of [null,undefined,'ok',{},[],{archive:{},places:{}},{archive:{version:'wrong'},places:null}])assert(validateExtendedReview(bad).length>0);const r=run(fixture()).extended;r.archive.records.find(v=>v.entity==='informes').relations=[];assert(validateExtendedReview(r).includes('RELACIONES_REQUERIDAS_INVALIDAS'));const x=run(fixture()).extended;x.archive.records[0].fields.titulo.value=false;assert(validateExtendedReview(x).includes('VALOR_HISTORICO_INVALIDO'));});
