/** Actual auth, routes and SQL in a disposable copy/cluster. No beta/env files or external network. */
import {mkdtemp,cp,symlink,mkdir,rm,writeFile}from'node:fs/promises';import {tmpdir}from'node:os';import {join}from'node:path';import {fileURLToPath}from'node:url';import {spawn,spawnSync}from'node:child_process';import postgres from'postgres';
import {cleanTestEnvironment}from'../test-process.mjs';import {prepareDatabase}from'../../lib/database-setup.mjs';import {fixtureOwn}from'../fixtures/places/data.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),temp=await mkdtemp(join(tmpdir(),'asvo-places-outings-visual-')),pg=join(root,'.local-postgres/runtime-18.7/bin'),url='postgres://fixture@127.0.0.1:55529/postgres';let started=false,sql,child;
function run(name,args){const r=spawnSync(join(pg,name),args,{encoding:'utf8'});if(r.status)throw Error(r.stderr||r.stdout);return r.stdout;}
try{
 run('initdb',['-D',join(temp,'pg'),'-U','fixture','-A','trust','--encoding=UTF8','--no-locale']);run('pg_ctl',['-D',join(temp,'pg'),'-l',join(temp,'pg.log'),'-o',`-h 127.0.0.1 -p 55529 -k ${temp}`,'-w','start']);started=true;
 sql=postgres(url,{max:1,onnotice(){}});const[t]=await sql`select current_database() as db,current_setting('data_directory') as path,current_setting('server_version') as version`;if(t.db!=='postgres'||t.path!==join(temp,'pg')||t.version!=='18.7')throw Error('Destino no autorizado');await prepareDatabase(sql);
 await sql`insert into grants(subject,role,unit)values('local-coordination','general',''),('local-admin','admin','')`;
 const ids=['22222222-2222-4222-8222-000000000001','22222222-2222-4222-8222-000000000002','22222222-2222-4222-8222-000000000003'];
 for(let i=0;i<28;i++){const values=fixtureOwn(i===0?'Área ficticia del Norte':i===1?'Parque ficticio Verde':i===2?'Sector ficticio Río':`Sitio ficticio ${String(i).padStart(2,'0')}`);const{name,kind,...fields}=values;await sql`insert into places(id,name,kind,parent_id,active,fields,created_by,creation_intent_id,creation_payload_hash)values(${ids[i]||crypto.randomUUID()},${name},${kind},${i===1?ids[0]:i===2?ids[1]:null},${i!==27},${sql.json(fields)},'fixture',${crypto.randomUUID()},${'a'.repeat(64)})`;}
 
 const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=','base64');
 const requests=['33333333-3333-4333-8333-000000000010','33333333-3333-4333-8333-000000000020'];
 const outingIds=['33333333-3333-4333-8333-000000000011','33333333-3333-4333-8333-000000000021','33333333-3333-4333-8333-000000000022'];
 for(const [i,r]of requests.entries())await sql`insert into requests(id,organization,activity,outing_defaults)values(${r},'Institución ficticia','Actividad ficticia',${sql.json({title:i?'Serie ficticia':'Convocatoria ficticia base',location:'Lugar textual ficticio',unit:'Voluntariado General',requirements:'',logistics:''})})`;
 for(const [i,id]of outingIds.entries()){
  await sql`insert into outings(id,request_id,title,location,unit,starts,ends,flexible,capacity,status,listed,registration_deadline)values(${id},${requests[i?1:0]},${i?'Serie ficticia':'Convocatoria ficticia base'},'Lugar textual ficticio','Voluntariado General',${i===2?'2035-02-10':'2035-01-10'},${i===2?'2035-02-11':'2035-01-11'},false,5,'abierta',false,'2035-01-01')`;
  await sql`insert into outing_photos(outing_id,position,alt,credit,thumbnail,display_image)values(${id},1,'Foto ficticia local','Fixture local',${picture},${picture})`;
 }
 await sql`insert into request_outing_photos(request_id,position,alt,credit,thumbnail,display_image)values(${requests[1]},1,'Foto ficticia local','Fixture local',${picture},${picture})`;await sql`update requests set outing_photos_initialized=true where id=${requests[1]}`;
 await sql.end();sql=null;

 for(const name of ['app','lib','public','migrations','package.json','tsconfig.json','next.config.ts'])await cp(join(root,name),join(temp,name),{recursive:true});await symlink(join(root,'node_modules'),join(temp,'node_modules'),'dir');
 const route=join(temp,'app/audit/places');await mkdir(route,{recursive:true});await writeFile(join(route,'route.ts'),`import {NextResponse}from'next/server';export async function GET(r:Request){const q=new URL(r.url).searchParams;const res=NextResponse.redirect(new URL(q.get('target')==='new'?'/coordinacion/salidas/nueva':q.get('target')==='series'?'/coordinacion/colecciones/automaticas/33333333-3333-4333-8333-000000000020?editar=1':'/coordinacion/salidas/33333333-3333-4333-8333-000000000011?editar=1',r.url));res.cookies.set('asvo-demo',q.get('role')==='admin'?'admin':q.get('role')==='none'?'':'general');return res;}`);
 await writeFile(new URL('./active.json',import.meta.url),JSON.stringify({temp,url,ids,pid:process.pid}));console.log('FIXTURE CONVOCATORIAS listo: copia temporal y PostgreSQL 18.7 desechable; localhost:3047/audit/places');
 child=spawn(process.execPath,['--import',join(root,'tests/action-modal/no-network.mjs'),join(root,'node_modules/next/dist/bin/next'),'dev','--webpack','--hostname','127.0.0.1','--port','3047'],{cwd:temp,env:{...cleanTestEnvironment(),ASVO_DEMO:'1',APP_URL:'http://localhost:3047',DATABASE_URL:url,AUTH_SECRET:'fictitious-places-local-only-000000000000',NEXT_TELEMETRY_DISABLED:'1'},stdio:'inherit'});
 for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>child.kill('SIGTERM'));await new Promise(resolve=>child.once('close',resolve));
}finally{if(sql)await sql.end();if(started)run('pg_ctl',['-D',join(temp,'pg'),'-m','immediate','-w','stop']);await rm(temp,{recursive:true,force:true});await rm(new URL('./active.json',import.meta.url),{force:true});console.log('Copia y clúster de Lugares retirados.');}
