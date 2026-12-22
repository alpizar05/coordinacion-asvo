import {mkdtemp,rm}from'node:fs/promises';import{join}from'node:path';import{tmpdir}from'node:os';import{spawnSync}from'node:child_process';import postgres from'postgres';import{cleanTestEnvironment}from'../test-process.mjs';
const root=process.cwd(),temp=await mkdtemp(join(tmpdir(),'asvo-registry-import-')),pg=join(root,'.local-postgres/runtime-18.7/bin'),url='postgres://fixture@127.0.0.1:55532/postgres';let started=false,db;
function run(name,args){const result=spawnSync(join(pg,name),args,{encoding:'utf8'});if(result.status)throw Error(result.stderr||'Falló PostgreSQL local');return result.stdout;}
try{
 run('initdb',['-D',join(temp,'pg'),'-U','fixture','-A','trust','--encoding=UTF8','--no-locale']);run('pg_ctl',['-D',join(temp,'pg'),'-l',join(temp,'postgres.log'),'-o',`-h 127.0.0.1 -p 55532 -k ${temp}`,'-w','start']);started=true;
 db=postgres(url,{max:1});const[server]=await db`select current_setting('server_version')as version,current_setting('data_directory')as directory`;if(server.version!=='18.7'||server.directory!==join(temp,'pg'))throw Error('Destino no autorizado');await db.end();db=null;
 const jobs=process.argv.slice(2);if(!jobs.length)jobs.push('extended-registry','registry-forms','schema-migrations','authorization');
 for(const job of jobs){const result=spawnSync(process.execPath,['scripts/ci/integration.mjs','--only='+job],{cwd:root,env:{...cleanTestEnvironment(),CI_DATABASE_URL:url},stdio:'inherit'});if(result.status)throw Error('Falló grupo '+job);}
}finally{if(db)await db.end();if(started)run('pg_ctl',['-D',join(temp,'pg'),'-m','immediate','-w','stop']);await rm(temp,{recursive:true,force:true});console.log('Clúster desechable retirado; ninguna conexión a beta.');}
