import {readFile,writeFile}from'node:fs/promises';import {join}from'node:path';import assert from'node:assert/strict';import postgres from'postgres';
const active=JSON.parse(await readFile(new URL('./active.json',import.meta.url),'utf8')),url=new URL(active.url);assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'55528');assert.equal(url.pathname,'/postgres');assert(active.temp.includes('/asvo-places-visual-'));
const sql=postgres(url.href,{max:1});try{const[t]=await sql`select current_setting('data_directory')path,current_setting('server_version')version`;assert.equal(t.path,join(active.temp,'pg'));assert.equal(t.version,'18.7');
 if(process.argv[2]==='conflict')await sql`update places set version=version+1 where name='Centro ficticio CUA editado' and created_by='local-coordination'`;
 const places=await sql`select id,name,parent_id,active,version::text,fields->'aliases' aliases,fields->'latitude' latitude,fields->'longitude' longitude,fields->>'transport' transport,fields->>'food' food from places where created_by='local-coordination' order by name`;
 const history=await sql`select operation,count(*)::int count from place_changes group by operation order by operation`;
 const[counts]=await sql`select (select count(*)::int from places)places,(select count(*)::int from audit)audit,(select count(*)::int from registration_mail_outbox)mail,(select count(*)::int from outings)outings,(select count(*)::int from volunteers)volunteers`;
 const state={runtime:process.version,postgres:t.version,method:'SQL real de la base ficticia comprobada',places,history,counts};await writeFile(new URL('./persistence.json',import.meta.url),JSON.stringify(state,null,2));console.log(JSON.stringify(state));
}finally{await sql.end();}
