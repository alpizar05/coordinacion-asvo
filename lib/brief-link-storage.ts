import 'server-only';
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import {demoConfiguration} from './runtime-config.mjs';

// Server callers only. Domain-separated key; rotation does not invalidate digest access.
function key(){
 const secret=process.env.AUTH_SECRET || (demoConfiguration(process.env).enabled?'asvo-local-demo-brief-key-not-for-production':'');
 if(!secret)throw Error('Falta la configuración segura de enlaces.');
 return createHash('sha256').update('asvo:brief-link:v1:').update(secret).digest();
}
export function sealBriefToken(token:string){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);
 const body=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);
 return ['v1',iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),body.toString('base64url')].join('.');
}
export function openBriefToken(value:string|null|undefined):string|undefined{
 if(!value)return;
 try{const [version,iv,tag,body,...rest]=value.split('.');if(version!=='v1'||rest.length||!iv||!tag||!body)return;
 const decipher=createDecipheriv('aes-256-gcm',key(),Buffer.from(iv,'base64url'));decipher.setAuthTag(Buffer.from(tag,'base64url'));
 const token=Buffer.concat([decipher.update(Buffer.from(body,'base64url')),decipher.final()]).toString('utf8');
 return /^[A-Za-z0-9_-]{43}$/.test(token)?token:undefined;
 }catch{return;}
}
