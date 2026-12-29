import test from'node:test';import assert from'node:assert/strict';import{dailyParticipationMetrics}from'../../lib/daily-participation-metrics.ts';
const row=(outing_id,daily,extra={})=>({outing_id,category:'voluntariado',attended:true,absent:false,daily,...extra});
const day=(date='2030-01-01',validatedHours=4,extra={})=>({date,validatedHours,participation:'participo',overlapping:false,...extra});
test('deduplicates reports/registration copies and preserves zero distinct from unknown',()=>{
 const r=row('A',[day(),day('2030-01-02',0)]),original=structuredClone(r);
 const m=dailyParticipationMetrics([r,r]);assert.equal(m.daysPerson,2);assert.equal(m.calendarDays,2);assert.equal(m.hours,4);assert.equal(m.pendingHoursDays,0);assert.deepEqual(r,original);
 const missing=dailyParticipationMetrics([row('A',[day(undefined,null)])]);assert.equal(missing.hours,0);assert.equal(missing.pendingHoursDays,1);
});
test('same day in two outings counts two days-person and one calendar day but no overlapping hours',()=>{
 const m=dailyParticipationMetrics([row('A',[day(undefined,4,{overlapping:true})]),row('B',[day(undefined,6,{overlapping:true})])]);
 assert.equal(m.daysPerson,2);assert.equal(m.calendarDays,1);assert.equal(m.hours,0);assert.equal(m.overlapDates,1);assert.equal(m.pendingHoursDays,2);
});
test('conflicts and global no/undecided do not become validated hours; absence is not a pending duration',()=>{
 const m=dailyParticipationMetrics([row('A',[day()],{absent:true}),row('B',[day(undefined,null,{participation:'conflicto'})]),row('C',[day(undefined,null,{participation:'no_participo'})])]);
 assert.equal(m.hours,0);assert.equal(m.daysPerson,0);assert.equal(m.pendingParticipationDays,2);assert.equal(m.pendingHoursDays,1);
});
test('course, unknown category and legacy/historical intervals never fabricate volunteer days or hours',()=>{
 const m=dailyParticipationMetrics([row('C',[day()],{category:'curso'}),row('U',[day()],{category:null}),row('H',undefined,{historical_participation:'completada',starts:'2020-01-01',ends:'2025-01-01'})]);
 assert.equal(m.hours,0);assert.equal(m.daysPerson,0);assert.equal(m.unclassifiedDays,1);assert.equal(m.withoutDailyOutings,1);
 assert.equal(dailyParticipationMetrics([]).hours,0);
});
