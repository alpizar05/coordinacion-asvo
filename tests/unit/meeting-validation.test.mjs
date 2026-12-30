import test from 'node:test';import assert from 'node:assert/strict';
import {parseMeetingCommand,meetingDate,meetingTransition} from '../../lib/meeting-validation.ts';import {allows} from '../../lib/authorization.ts';
const id='abcdefab-1111-4111-8111-111111111111';
const command=()=>({title:'Reunión ficticia',unit:'BRIF',date:'2024-02-29',modality:'virtual',placeId:null,placeVersion:null,placeText:null,virtualUrl:'https://example.test/reunion',objective:'',agreements:'',status:'programada',reason:'',creationIntent:id,participants:[{volunteerId:id,attendance:'pendiente'}]});
test('meeting validates independent fields and real textual dates without inferring attendance',()=>{
 assert(meetingDate('2024-02-29'));for(const value of ['2023-02-29','2024-04-31','0000-01-01','2024-2-01',null,20240101])assert.equal(meetingDate(value),false);
 const good=command(),copy=structuredClone(good);assert.deepEqual(parseMeetingCommand(good,true).data,good);assert.deepEqual(good,copy);
 const bad=parseMeetingCommand({...good,title:'',unit:'',date:'2024-02-30',participants:[...good.participants,...good.participants]},true);for(const key of ['title','unit','date','participants'])assert(bad.fieldErrors[key]);
 for(const input of [null,[],1,'abc'])assert(parseMeetingCommand(input,true).fieldErrors);
 assert(parseMeetingCommand({...good,actor:'spoof'},true).fieldErrors.values);
 assert(parseMeetingCommand({...good,participants:[...good.participants,{volunteerId:id.toUpperCase(),attendance:'pendiente'}]},true).fieldErrors.participants);
});
test('physical and virtual location modes and private URL validation are explicit',()=>{
 const c=command();assert.equal(parseMeetingCommand({...c,virtualUrl:'HTTPS://EXAMPLE.TEST'},true).data.virtualUrl,'https://example.test/');for(const virtualUrl of ['http://example.test','javascript:alert(1)','https://u:p@example.test'])assert(parseMeetingCommand({...c,virtualUrl},true).fieldErrors.virtualUrl);
 assert(parseMeetingCommand({...c,placeText:'Sala'},true).fieldErrors.placeId);
 assert(parseMeetingCommand({...c,modality:'presencial',virtualUrl:null},true).fieldErrors.placeId);
 assert(parseMeetingCommand({...c,modality:'hibrida',placeText:'Sala ficticia'},true).data);
 assert(parseMeetingCommand({...c,placeId:id,placeText:'Sala'},true).fieldErrors.placeText);
 assert(parseMeetingCommand({...c,participants:[{volunteerId:id,attendance:'presente'}]},true).fieldErrors.participants);
});
test('meeting transition preserves uncertainty, reasons and closed-state restrictions',()=>{
 assert.deepEqual(meetingTransition('programada','realizada','2024-01-01','2024-01-02','',1),{});
 const both=meetingTransition('programada','realizada','2024-01-03','2024-01-02','',0);assert(both.fieldErrors.date);assert(both.fieldErrors.participants);
 assert(meetingTransition('realizada','cancelada','2024-01-01','2024-01-02','',1).fieldErrors.reason);
 assert(meetingTransition('cancelada','programada','2024-01-01','2024-01-02','motivo',1).error);
 assert(meetingTransition('realizada','programada','2024-01-01','2024-01-02','motivo',1).error);
 assert.deepEqual(meetingTransition('realizada','cancelada','2024-01-01','2024-01-02','corrección',1),{});
});
test('meeting policies never imply registry access or cross-unit grants',()=>{
 const general={subject:'g',grants:[{role:'general',unit:''}]},admin={subject:'a',grants:[{role:'admin',unit:''}]},unit={subject:'u',grants:[{role:'unidad',unit:'BRIF'}]};
 for(const op of ['read','create','update','attendance','participants','transition','select-volunteers']){assert(allows(general,'meetings.'+op,{unit:'UEA'}));assert(allows(unit,'meetings.'+op,{unit:'BRIF'}));assert(!allows(unit,'meetings.'+op,{unit:'UEA'}));assert(!allows(admin,'meetings.'+op,{unit:'BRIF'}));assert(!allows(null,'meetings.'+op,{unit:'BRIF'}));}
 assert(!allows(unit,'volunteers.read'));assert(!allows(unit,'places.read'));assert(!allows(unit,'meetings.change-unit'));assert(allows(admin,'meetings.trajectory'));assert(!allows(admin,'meetings.read',{unit:'BRIF'}));
});
