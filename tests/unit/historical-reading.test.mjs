import test from'node:test';import assert from'node:assert/strict';
import{historicalCriteria,historicalDate,historicalId,historicalTitle,historicalState,historicalSnapshotPath,historicalUrl,historicalWorkspaceCriteria,historicalRecordUrl,showHistoricalWorkspace}from'../../lib/historical-reading.ts';
import{allows}from'../../lib/authorization.ts';
import{navigationDestination,navigationLabel,validListContext,navigationContextPersistable,preserveNavigationUrl}from'../../lib/navigation-context.ts';
test('criterios históricos acotados y desconocidos sin valores inventados',()=>{assert.equal(historicalId('a'.repeat(64)),true);assert.equal(historicalId('../x'),false);assert.equal(historicalCriteria(historicalCriteria({pagina:'2'})).pagina,2);assert.equal(historicalCriteria({pagina:'Infinity',tipo:'asistencia',ambito:'otro'}).pagina,1);assert.equal(historicalCriteria({tipo:'asistencia'}).tipo,'');assert.equal(historicalCriteria({desde:'2026-02-30'}).desde,'');assert.equal(historicalCriteria({desde:'2026-02-01',hasta:'2026-01-01'}).invalidRange,true);assert.equal(historicalDate({inicio:{value:null}},'inicio'),null);assert.equal(historicalDate({inicio:{value:'2026-02-30'}},'inicio'),null);assert.equal(historicalState({estado:'',estado_original:'completada'}),'completada');assert.equal(historicalState({}),'Sin estado documentado');assert.equal(historicalTitle({},'I-1'),'I-1');assert.deepEqual(historicalSnapshotPath({path:[{name:'Área ficticia'},null,{}]}),['Área ficticia']);assert.match(historicalUrl({buscar:'% &',ambito:'reserva'}),/buscar=%25\+%26/);});
test('lectura completa general, trayectoria resumida Administración y denegación por defecto',()=>{const principal=role=>({subject:'fiction',grants:[{role,unit:'Voluntariado General'}]});assert(allows(principal('general'),'history.read'));assert(!allows(principal('admin'),'history.read'));assert(allows(principal('admin'),'history.trajectory'));assert(!allows(principal('unidad'),'history.trajectory'));assert(!allows(null,'history.read'));assert(!allows(principal('general'),'history.edit'));});
test('navegación histórica usa referencias SHA sin permitir retornos externos ni persistir búsquedas',()=>{const id='b'.repeat(64),path='/coordinacion/archivo/'+id;assert.equal(navigationDestination(path),path);assert.equal(navigationDestination('/coordinacion/archivo/invalid'),null);assert.equal(navigationDestination('https://elsewhere.invalid/'+id),null);assert.equal(navigationLabel(path),'Volver al documento histórico');const context={detail:path,time:100,frames:[{destination:'/coordinacion/archivo?buscar=persona&ambito=reserva',anchor:'archivo-'+id,offset:10,y:100,list:'historical-documents',neighbors:['archivo-'+id]}]};assert(validListContext(context,101));assert(!navigationContextPersistable(context));assert.equal(navigationDestination('/coordinacion/registro/11111111-1111-4111-8111-111111111111?seccion=participations&archivoPagina=2'),'/coordinacion/registro/11111111-1111-4111-8111-111111111111?seccion=participations&archivoPagina=2');});

test('el generador ficticio rechaza un destino remoto antes de importar escritores o consultar SQL',async()=>{const{seedHistoricalReading}=await import('../fixtures/historical-review/reading.mjs');let called=false;const db=()=>{called=true;throw Error('No SQL');};db.options={host:['example.neon.tech'],database:'asvo_integration_test_'+ 'a'.repeat(32)};await assert.rejects(()=>seedHistoricalReading(db),/destino local/);assert.equal(called,false);});

test('la página histórica de la ficha conserva navContext al cambiar estado sin anidarlo',()=>{const profile='/coordinacion/registro/11111111-1111-4111-8111-111111111111',context='22222222-2222-4222-8222-222222222222';assert.equal(preserveNavigationUrl(profile+'?seccion=participations&archivoPagina=2',profile+'?seccion=participations&archivoPagina=1&navContext='+context),profile+'?seccion=participations&archivoPagina=2&navContext='+context);});

test('las vistas habituales reutilizan el lote y mantienen cada familia y ámbito',()=>{
 assert.equal(historicalWorkspaceCriteria('convocatorias',{}).tipo,'salidas');
 assert.equal(historicalWorkspaceCriteria('convocatorias',{tipo:'convocatorias'}).tipo,'convocatorias');
 assert.equal(historicalWorkspaceCriteria('convocatorias',{tipo:'revisiones',ambito:'reserva'}).ambito,'reserva');
 assert.equal(historicalWorkspaceCriteria('inscripciones',{tipo:'informes',ambito:'reserva'}).tipo,'inscripciones');
 assert.equal(historicalWorkspaceCriteria('informes',{tipo:'inscripciones'}).tipo,'informes');
 assert.equal(showHistoricalWorkspace(undefined,0),true);assert.equal(showHistoricalWorkspace('actual',0),false);assert.equal(showHistoricalWorkspace(undefined,2),false);assert.equal(showHistoricalWorkspace(undefined,0,true),false);assert.equal(showHistoricalWorkspace('historia',2),true);
});
test('los enlaces integrados conservan filtros y nunca admiten destinos externos',()=>{
 const id='c'.repeat(64);for(const entity of ['convocatorias','salidas','inscripciones','informes','revisiones']){const path=historicalRecordUrl(entity,id);assert.equal(navigationDestination(path),path);assert.equal(navigationDestination(historicalUrl({pagina:2,relacion:id},path)),path+'?pagina=2&relacion='+id);}
 assert.throws(()=>historicalRecordUrl('salidas','../otro'));assert.throws(()=>historicalUrl({},'https://evil.invalid'));
 const url=historicalUrl({tipo:'inscripciones',ambito:'reserva',pagina:2},'/coordinacion/inscripciones');assert.equal(navigationDestination(url),'/coordinacion/inscripciones?vista=historia&tipo=inscripciones&ambito=reserva&pagina=2');
 assert.equal(navigationLabel(historicalRecordUrl('salidas',id)),'Volver a la salida histórica');
 const context={detail:historicalRecordUrl('inscripciones',id),time:100,frames:[{destination:'/coordinacion/inscripciones?vista=historia&buscar=identificacion',anchor:'archivo-'+id,offset:0,y:0}]};assert(validListContext(context,101));assert(!navigationContextPersistable(context));
});

test('la presentación de finalización histórica conserva el objeto original y no cambia el fallback normal',()=>{
 const raw=Object.freeze({estado:'confirmada',estado_original:'completada'});
 assert.equal(historicalState(raw,true),'completada');assert.equal(historicalState(raw),'confirmada');
 assert.deepEqual(raw,{estado:'confirmada',estado_original:'completada'});
 assert.equal(historicalState({estado:'cancelada por voluntariado'},false),'cancelada por voluntariado');
 assert.equal(historicalState({},false),'Sin estado documentado');
});
