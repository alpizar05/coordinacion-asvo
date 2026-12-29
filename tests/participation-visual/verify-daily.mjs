import{readFile,writeFile}from'node:fs/promises';import assert from'node:assert/strict';import postgres from'postgres';
const active=JSON.parse(await readFile(new URL('./active.json',import.meta.url),'utf8')),u=new URL(active.url);assert.equal(u.hostname,'127.0.0.1');assert.equal(u.port,'55529');assert(active.temp.includes('/asvo-participation-visual-'));
const db=postgres(u.href,{max:1});try{const[s]=await db`select current_setting('data_directory') dir,current_setting('server_version') version`;assert.equal(s.dir,active.temp+'/pg');assert.equal(s.version,'18.7');
const [r]=await db`select (select count(*)::int from daily_attendance_resolutions) resolutions,(select count(*)::int from daily_attendance_effective where validated_hours=4) validated,(select count(*)::int from registration_mail_outbox) mail`;
assert.equal(r.resolutions,2);assert.equal(r.validated,1);assert.equal(r.mail,0);
await writeFile(new URL('./daily-verification.json',import.meta.url),JSON.stringify({method:'CUA real consumer and SQL disposable fixture',postgres:s.version,counts:r,mobile:{width:390,height:844},observed:['multiple field errors and focus','hours resolution persisted','participation resolution persisted','modal closes only after success','history contains two decisions','no horizontal overflow at mobile width'],notVerified:['spoken screen readers','physical devices','full visual matrix']},null,2)+'\n');console.log('CUA/SQL: dos resoluciones, una duración validada, cero correos.');
}finally{await db.end();}
process.kill(active.pid,'SIGTERM');
