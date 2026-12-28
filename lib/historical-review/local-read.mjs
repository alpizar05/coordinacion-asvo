import {readdirSync,lstatSync,realpathSync,openSync,closeSync,readFileSync,fstatSync,constants} from 'node:fs';
import {resolve,relative,join,isAbsolute,extname} from 'node:path';
import {headers,limits} from './contract.mjs';
import {sha256} from './plan.mjs';
export class PackageError extends Error {constructor(code){super(code);this.code=code;}}
const reject=code=>{throw new PackageError(code);};
export function safeRelative(path){return typeof path==='string'&&path.length>0&&!isAbsolute(path)&&!/[\\:\0]/.test(path)&&path.split('/').every(p=>p!==''&&p!=='.'&&p!=='..');}
export function inside(parent,child){const rel=relative(parent,child);return rel===''||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('../'));}
function readBounded(path,budget){
 const stat=lstatSync(path);if(!stat.isFile()||stat.isSymbolicLink())reject('ARCHIVO_O_ENLACE_NO_PERMITIDO');
 if(stat.size>limits.fileBytes||budget.bytes+stat.size>limits.totalBytes)reject('LIMITE_BYTES');
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const opened=fstatSync(fd);if(opened.ino!==stat.ino||opened.dev!==stat.dev)reject('FUENTE_CAMBIO_DURANTE_LECTURA');const bytes=readFileSync(fd);if(bytes.length!==stat.size)reject('FUENTE_CAMBIO_DURANTE_LECTURA');budget.bytes+=bytes.length;return bytes;}finally{closeSync(fd);}
}
export function readLocalPackage(input){
 const provided=resolve(input);if(lstatSync(provided).isSymbolicLink())reject('LOTE_ENLACE_NO_PERMITIDO');
 if(!lstatSync(provided).isDirectory())reject('SOLO_DIRECTORIO_EXTRAIDO_NO_ZIP');
 const root=realpathSync(provided),files={},budget={bytes:0};
 function walk(folder,prefix=''){
  for(const entry of readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const name=prefix+entry.name;if(!safeRelative(name))reject('RUTA_INSEGURA');
   const path=join(folder,entry.name),stat=lstatSync(path);
   if(stat.isSymbolicLink())reject('ENLACE_SIMBOLICO_NO_PERMITIDO');
   if(stat.isDirectory()){if(name.split('/').length>8)reject('LIMITE_PROFUNDIDAD');walk(path,name+'/');continue;}
   if(!['.csv','.json','.md','.txt'].includes(extname(name).toLowerCase()))reject('TIPO_DE_EVIDENCIA_NO_PERMITIDO');
   if(Object.keys(files).length>=limits.files)reject('LIMITE_ARCHIVOS');
   files[name]=readBounded(path,budget);
  }
 }
 walk(root);
 for(const name of Object.keys(files).filter(p=>!p.includes('/')&&p.endsWith('.csv')))if(name!=='diccionario-campos.csv'&&!Object.hasOwn(headers,name.slice(0,-4)))reject('CSV_RAIZ_NO_DECLARADO');
 let manifest;try{manifest=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(files['MANIFIESTO.json']));}catch{reject('MANIFIESTO_INVALIDO');}
 if(!manifest?.archivos||typeof manifest.archivos!=='object'||Array.isArray(manifest.archivos))reject('MANIFIESTO_INVALIDO');
 const issues=[];
 for(const [name,expected]of Object.entries(manifest.archivos)){
  if(!safeRelative(name))reject('RUTA_MANIFIESTO_INSEGURA');
  if(typeof expected!=='string'||!/^[a-f0-9]{64}$/.test(expected)||!files[name]||sha256(files[name])!==expected)issues.push({code:'HUELLA_MANIFIESTO_NO_COINCIDE',path:name});
 }
 for(const name of Object.keys(files))if(name!=='MANIFIESTO.json'&&!Object.hasOwn(manifest.archivos,name))issues.push({code:'ARCHIVO_FUERA_MANIFIESTO',path:name});
 let baseline;try{baseline=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(files['BALANCE-Y-CONTEOS.json']));}catch{reject('BALANCE_INVALIDO');}
 const hashes=Object.fromEntries(Object.entries(files).map(([name,bytes])=>[name,sha256(bytes)]));
 return {root,files,baseline,hashes,integrity:{verified:issues.length===0,issues,manifestSha256:hashes['MANIFIESTO.json'],files:hashes,bytes:budget.bytes,originalExternalSourcesVerified:false}};
}
export function unchangedPackage(before){const after=readLocalPackage(before.root);if(JSON.stringify(before.hashes)!==JSON.stringify(after.hashes))reject('FUENTES_MODIFICADAS_DURANTE_REVISION');return true;}
