import {registerHooks} from 'node:module';
const allowed=new Set(['node:module','node:crypto','node:fs','node:path']);
registerHooks({resolve(name,context,next){
 if(!name.startsWith('.')&&!name.startsWith('file:')&&!allowed.has(name))throw Error('INFRASTRUCTURE_FORBIDDEN');
 const r=next(name,context);
 if(r.url.startsWith('file:')&&!/\/(scripts\/(?:review-historical-csv|reconcile-historical-places|prepare-historical-places)\.mjs|lib\/historical-review\/[^/]+\.mjs|tests\/historical-review\/deny-external\.mjs)$/.test(new URL(r.url).pathname))throw Error('WRITER_MODULE_FORBIDDEN');
 return r;
}});
globalThis.fetch=()=>{throw Error('NETWORK_FORBIDDEN');};
if(globalThis.WebSocket)globalThis.WebSocket=class{constructor(){throw Error('NETWORK_FORBIDDEN');}};
