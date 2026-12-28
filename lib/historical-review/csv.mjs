import {limits} from './contract.mjs';
export class CsvError extends Error {
 constructor(code,record=1,line=1,column=1){super(code);this.code=code;this.record=record;this.line=line;this.column=column;}
}
/** Strict RFC4180-style state machine; never split records by newline. */
export function parseCsv(bytes,expected,{maxRecords=limits.records,maxCell=limits.cellCharacters}={}){
 if(bytes[0]!==239||bytes[1]!==187||bytes[2]!==191)throw new CsvError('BOM_UTF8_REQUERIDO');
 let text;try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.subarray(3));}catch{throw new CsvError('UTF8_INVALIDO');}
 const records=[];let row=[],cell='',state='start',line=1,startLine=1,record=1,dirty=false;
 const fail=code=>{throw new CsvError(code,record,line,row.length+1);};
 const append=c=>{cell+=c;if(cell.length>maxCell)fail('CELDA_DEMASIADO_GRANDE');};
 const endCell=()=>{row.push(cell);cell='';state='start';};
 const endRow=()=>{endCell();records.push({cells:row,line:startLine,record});if(records.length>maxRecords+1)fail('DEMASIADOS_REGISTROS');row=[];dirty=false;record++;startLine=line+1;};
 for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='\0')fail('NUL_NO_PERMITIDO');
  if(state==='quoted'){
   if(c==='"'){if(text[i+1]==='"'){append('"');i++;}else state='closed';}
   else {append(c);if(c==='\n')line++;else if(c==='\r'&&text[i+1]!=='\n')line++;}
   continue;
  }
  if(c===','){endCell();dirty=true;continue;}
  if(c==='\r'||c==='\n'){endRow();if(c==='\r'&&text[i+1]==='\n')i++;line++;startLine=line;continue;}
  if(state==='closed')fail('TEXTO_TRAS_COMILLAS');
  if(c==='"'){if(state!=='start')fail('COMILLAS_NO_ESCAPADAS');state='quoted';dirty=true;continue;}
  state='plain';dirty=true;append(c);
 }
 if(state==='quoted')fail('COMILLAS_SIN_CERRAR');
 if(dirty||row.length||cell.length||state==='closed')endRow();
 if(!records.length)fail('ENCABEZADO_AUSENTE');
 const actual=records[0].cells;
 if(new Set(actual).size!==actual.length)throw new CsvError('ENCABEZADO_DUPLICADO');
 if(expected&&(actual.length!==expected.length||actual.some((v,i)=>v!==expected[i])))throw new CsvError('ENCABEZADO_INCORRECTO');
 for(const r of records.slice(1))if(r.cells.length!==actual.length)throw new CsvError('COLUMNAS_INCORRECTAS',r.record,r.line,r.cells.length);
 return {header:actual,rows:records.slice(1).map(r=>({raw:Object.fromEntries(actual.map((key,i)=>[key,r.cells[i]])),line:r.line,record:r.record}))};
}
/** Spreadsheet-safe presentation only; original literal remains in plan.json. */
export function csvPresentation(rows,columns){
 const safe=value=>{const text=value==null?'':String(value);const escaped=/^[\s\uFEFF]*[=+\-@]/u.test(text)?"'"+text:text;return '"'+escaped.replaceAll('"','""')+'"';};
 return '\uFEFF'+[columns,...rows.map(row=>columns.map(key=>row[key]??''))].map(row=>row.map(safe).join(',')).join('\r\n')+'\r\n';
}
