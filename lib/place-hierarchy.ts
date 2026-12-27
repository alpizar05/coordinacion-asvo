import {createHash} from 'node:crypto';
import type {PlaceNode,PlaceSelectionItem} from './place-types';
export const placeCatalogLock={namespace:1095972431,resource:1347174739} as const;
export const placeFingerprint=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
/** Root-first chain, including the selected node; corruption is never silently truncated. */
export function validPlaceChain(chain:readonly PlaceNode[]):boolean{
 return chain.length>0&&chain[0].parentId===null&&new Set(chain.map(n=>n.id)).size===chain.length&&chain.every((n,i)=>i===0||n.parentId===chain[i-1].id);
}
export function chainVersion(chain:readonly PlaceNode[]){return placeFingerprint(chain.map(n=>[n.id,n.parentId,n.version,n.active]));}
export function selectionItem(chain:readonly PlaceNode[]):PlaceSelectionItem|null{
 if(!validPlaceChain(chain)||chain.some(n=>!n.active))return null;
 const last=chain[chain.length-1];return {id:last.id,name:last.name,kind:last.kind,path:chain.map(n=>({id:n.id,name:n.name})),selectionVersion:chainVersion(chain)};
}
