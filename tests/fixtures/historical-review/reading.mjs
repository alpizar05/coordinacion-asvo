/** Fictitious data only. Caller must provision and verify a disposable local database. */
import {cataloguePipelineFixture} from './catalogue-pipeline.mjs';
export async function seedHistoricalReading(db,configureFixture){
 if(!db.options.host.every(h=>['127.0.0.1','localhost','::1'].includes(h))||!/^asvo_integration_test_[a-f0-9]{32}$/.test(db.options.database))throw Error('Fixture histórico: destino local desechable requerido.');
 const[server]=await db`select current_database() name,current_setting('data_directory') directory,current_setting('server_version_num') version`;if(server.name!==db.options.database||server.version!=='180007'||!/[\\/]asvo-registry-import-[^\\/]+[\\/]pg$/.test(server.directory))throw Error('Fixture histórico: clúster local no autorizado.');
 const {reviewLocalHistoryCatalogue,applyLocalHistoryCatalogue}=await import('../../../lib/local-history-catalogue-pipeline.ts');
 const fixture=cataloguePipelineFixture(configureFixture),user={subject:'local-coordination',grants:[]};
 await db`insert into grants(subject,role,unit)values('local-coordination','general',''),('local-admin','admin',''),('history-unit-fiction','unidad','Voluntariado General')`;
 const people=[];for(const identification of ['001234567','001234567890','900000009']){const[p]=await db`insert into volunteers(identification,name,surname,email)values(${identification},'Persona','Ficticia','fixture@example.test')returning id`;people.push(p.id);}
 for(let i=0;i<5;i++){const r=await reviewLocalHistoryCatalogue(db,user,fixture.extended,fixture.full);if(!r.data)throw Error(r.error);if(r.data.completed)break;const applied=await applyLocalHistoryCatalogue(db,user,fixture.extended,fixture.full,{confirmed:true,reviewHash:r.data.reviewHash});if(!applied.saved)throw Error(applied.error);if(applied.completed)break;}
 return {...fixture,user,people,ids:Object.fromEntries(fixture.full.records.map(r=>[r.reference,r.originId]))};
}
