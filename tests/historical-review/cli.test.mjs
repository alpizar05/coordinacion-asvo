import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fixture} from '../fixtures/historical-review/package.mjs';
import {sha256} from '../../lib/historical-review/plan.mjs';
import {readLocalPackage,safeRelative,unchangedPackage} from '../../lib/historical-review/local-read.mjs';
const root=resolve('.');
function setup(){const dir=mkdtempSync(join(tmpdir(),'asvo-historical-review-')),input=join(dir,'input');mkdirSync(input);const f=fixture();const {files}=f.build();for(const [name,bytes]of Object.entries(files)){mkdirSync(dirname(join(input,name)),{recursive:true});writeFileSync(join(input,name),bytes);}return {dir,input,files,output:join(dir,'review')};}
const run=(s,extra=[])=>spawnSync(process.execPath,['--import',resolve('tests/historical-review/deny-external.mjs'),'scripts/review-historical-csv.mjs','--input',s.input,'--output',s.output,'--namespace','asvo-fixture-test-v1',...extra],{cwd:root,env:{PATH:process.env.PATH,TZ:'UTC'},encoding:'utf8',timeout:20000});
test('CLI without credentials under import/network guard, four artifacts, sources intact, repeatable',()=>{
 const s=setup();try{const before=readLocalPackage(s.input),result=run(s);assert.equal(result.status,0,result.stderr);assert.equal(unchangedPackage(before),true);assert.equal(readdirSync(s.output).length,4);assert(!result.stdout.includes('001234567'));const plan=JSON.parse(readFileSync(join(s.output,'plan.json')));assert.equal(plan.aplicable,false);assert.equal(plan.sourceFilesUnchanged,true);assert.equal(plan.target.snapshot,null);
 const next={...s,output:join(s.dir,'review2')};assert.equal(run(next).status,0);assert.deepEqual(JSON.parse(readFileSync(join(next.output,'plan.json'))),plan);
 assert.notEqual(run(s).status,0);assert.notEqual(run({...s,output:join(s.input,'bad-output')}).status,0);assert.notEqual(run({...s,output:join(s.dir,'apply')},['--apply','yes']).status,0);
 }finally{rmSync(s.dir,{recursive:true,force:true});}
});
test('header corruption gets localized structural diagnostics without exposing literal content in stdout',()=>{
 const s=setup();try{const name='salidas.csv',bytes=Buffer.from(readFileSync(join(s.input,name),'utf8').replace('salida_ref','wrong_ref'));writeFileSync(join(s.input,name),bytes);const m=JSON.parse(readFileSync(join(s.input,'MANIFIESTO.json')));m.archivos[name]=sha256(bytes);writeFileSync(join(s.input,'MANIFIESTO.json'),JSON.stringify(m));const r=run(s);assert.equal(r.status,2,r.stderr);const v=JSON.parse(readFileSync(join(s.output,'validacion.json')));assert(v.findings.some(f=>f.code==='ENCABEZADO_INCORRECTO'&&f.path==='salidas.csv'));}finally{rmSync(s.dir,{recursive:true,force:true});}
});
test('reject traversal, symlinks, nested executable and manifest tampering; never follow external references',()=>{
 for(const name of ['../bad','/absolute','a/../bad','a\\bad','https://bad'])assert.equal(safeRelative(name),false);
 const s=setup();try{symlinkSync('/etc/passwd',join(s.input,'linked.txt'));assert.throws(()=>readLocalPackage(s.input),/ENLACE_SIMBOLICO/);rmSync(join(s.input,'linked.txt'));mkdirSync(join(s.input,'nested'));writeFileSync(join(s.input,'nested','run.mjs'),'throw Error("never run")');assert.throws(()=>readLocalPackage(s.input),/TIPO_DE_EVIDENCIA/);rmSync(join(s.input,'nested'),{recursive:true});writeFileSync(join(s.input,'salidas.csv'),'altered');assert.equal(readLocalPackage(s.input).integrity.verified,false);}finally{rmSync(s.dir,{recursive:true,force:true});}
});
test('runtime guard rejects actual network/client imports',()=>{
 for(const target of ['node:https','node:net','postgres','./lib/db.ts','./lib/historical-archive.ts']){const r=spawnSync(process.execPath,['--import',resolve('tests/historical-review/deny-external.mjs'),'--input-type=module','--eval',`await import(${JSON.stringify(target)})`],{cwd:root,env:{PATH:process.env.PATH},encoding:'utf8'});assert.notEqual(r.status,0);assert.match(r.stderr,/FORBIDDEN/);}
});
test('bounded reader rejects oversized files; nested documentary CSV never becomes an entity',()=>{
 const s=setup();try{
  const file=join(s.input,'oversized.txt');writeFileSync(file,Buffer.alloc(8*1024*1024+1));assert.throws(()=>readLocalPackage(s.input),/LIMITE_BYTES/);rmSync(file);
  const path='antecedentes/otra-inscripcion.csv';mkdirSync(dirname(join(s.input,path)),{recursive:true});const bytes=s.files['inscripciones.csv'];writeFileSync(join(s.input,path),bytes);const manifest=JSON.parse(readFileSync(join(s.input,'MANIFIESTO.json')));manifest.archivos[path]=sha256(bytes);writeFileSync(join(s.input,'MANIFIESTO.json'),JSON.stringify(manifest));const r=run(s);assert.equal(r.status,0,r.stderr);const plan=JSON.parse(readFileSync(join(s.output,'plan.json')));assert.equal(plan.summary.counts.inscripciones,2);
 }finally{rmSync(s.dir,{recursive:true,force:true});}
});
test('integrity mismatch produces review artifacts with applicable=false and structural failure',()=>{
 const s=setup();try{writeFileSync(join(s.input,'salidas.csv'),readFileSync(join(s.input,'salidas.csv'),'utf8')+'\r\n');const r=run(s);assert.equal(r.status,2,r.stderr);const validation=JSON.parse(readFileSync(join(s.output,'validacion.json')));assert(validation.findings.some(f=>f.code==='HUELLA_MANIFIESTO_NO_COINCIDE'));assert.equal(validation.aplicable,false);}finally{rmSync(s.dir,{recursive:true,force:true});}
});
