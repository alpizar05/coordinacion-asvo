import {headers,decisions} from '../../../lib/historical-review/contract.mjs';
import {sha256} from '../../../lib/historical-review/plan.mjs';
export function encodeRows(entity,rows){const quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';return Buffer.from('\uFEFF'+[headers[entity],...rows.map(row=>headers[entity].map(key=>row[key]??''))].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n');}
export function fixture(){
 const source={fuente_archivo:'fuente-ficticia.csv',fuente_registro:'fila-1'};
 const data={
  convocatorias:[{...source,convocatoria_ref:'C-1',titulo:'Título ficticio',lugar:'Lugar ficticio',unidad:'Voluntariado General',actividad:'Actividad ficticia'}],
  salidas:[{...source,salida_ref:'S-1',convocatoria_ref:'C-1',titulo:'Salida ficticia',lugar:'Lugar ficticio',unidad:'Voluntariado General',inicio:'2026-01-01',fin:'2026-01-03'}],
  inscripciones:[{...source,inscripcion_ref:'I-1',salida_ref:'S-1',identificacion:'001234567',llegada:'2026-01-01',regreso:'2026-01-02',es_70:'si'},
   {...source,inscripcion_ref:'I-2',salida_ref:'S-1',identificacion:'001234567890',llegada:'2026-01-02',regreso:'2026-01-03',estado:'confirmada',estado_original:'completada',es_70:'si'}],
  informes:[{...source,informe_ref:'F-1',salida_ref:'S-1',responsable_inscripcion_ref:'I-1',responsable_identificacion:'001234567',inicio_real:'2026-01-01',fin_real:'2026-01-02',acciones:'Relato, con "comillas"\ny dos líneas.'},
   {...source,informe_ref:'F-2',salida_ref:'S-1',responsable_inscripcion_ref:'I-2',responsable_identificacion:'001234567890',inicio_real:'2026-01-02',fin_real:'2026-01-03'}],
  asistencia:[],fotos:[],revisiones:[]};
 const review=(ref,archivo,registro_ref,campo,extra={})=>({...source,revision_ref:ref,archivo,registro_ref,campo,estado_revision:'pendiente',motivo:'Desconocido histórico documentado',...extra});
 data.revisiones=[review('R-1','inscripciones.csv','I-1','estado'),review('R-2','inscripciones.csv','I-1','recibida_en'),review('R-3','inscripciones.csv','I-2','recibida_en'),review('R-4','inscripciones.csv','I-1','llegada'),review('R-5','inscripciones.csv','I-2','llegada'),review('R-6','inscripciones.csv','I-2','estado',{estado_revision:'resuelta',decision:'Equivalencia ficticia aprobada sin asistencia',revisado_por:'Responsable ficticio',valor_original:'completada',valor_propuesto:'confirmada'})];
 const reserve={inscripciones:[{...source,inscripcion_ref:'I-RES',identificacion:'900000009'}],revisiones:[review('R-RES','inscripciones.csv','I-RES','salida_ref')]};
 const evidence={outings:{salidas:['S-1'],campos:['cupo','estado','visibilidad','fechas_flexibles']},requests:{convocatorias:['C-1']},reports:{informe_refs:['F-1','F-2']},units:{valor_confirmado:'',registros:{}},reservation:{inscripciones_reserva:['I-RES'],revisiones_reserva:1},completed:{decision:'Aprobada ficticia'},otherStates:{decision:'Aprobada ficticia'},derived:{decision:'Aprobada ficticia'}};
 function build(){
  const files={};for(const [name,rows]of Object.entries(data))files[name+'.csv']=encodeRows(name,rows);
  for(const [name,rows]of Object.entries(reserve))files['reserva-documental/'+name+'.csv']=encodeRows(name,rows);
  for(const [name,value]of Object.entries(evidence))files['antecedentes/decisiones/'+decisions[name]]=Buffer.from(JSON.stringify(value));
  const cols=['archivo','campo','requerido','instrucciones'];
  files['diccionario-campos.csv']=Buffer.from('\uFEFF'+[cols.join(','),...Object.entries(headers).flatMap(([name,fields])=>fields.map(field=>`${name}.csv,${field},no,Campo ficticio`))].join('\r\n')+'\r\n');
  const baseline={conteos_csv:Object.fromEntries(Object.entries(data).map(([name,rows])=>[name,rows.length])),reserva_documental:{csv_principal:data.inscripciones.length,reserva:reserve.inscripciones.length,consolidadas:data.inscripciones.length+reserve.inscripciones.length}};
  files['BALANCE-Y-CONTEOS.json']=Buffer.from(JSON.stringify(baseline));
  files['MANIFIESTO.json']=Buffer.from(JSON.stringify({archivos:Object.fromEntries(Object.entries(files).map(([path,bytes])=>[path,sha256(bytes)]))}));
  return {files,baseline,namespace:'asvo-fixture-test-v1',integrity:{verified:true}};
 }
 return {data,reserve,evidence,build};
}
