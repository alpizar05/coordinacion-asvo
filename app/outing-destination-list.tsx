import type {PlaceReference} from '../lib/place-association';
/** Approved minimal references only. No catalogue query, actor, contacts or automatic logistics. */
export function OutingDestinationList({place}:{place?:PlaceReference|null}){
 if(!place?.destinations?.length)return null;
 return <ul aria-label="Destinos de la salida">{[place,...place.destinations].map(p=><li key={p.id}>{p.path.map(n=>n.name).join(' › ')}</li>)}</ul>;
}
