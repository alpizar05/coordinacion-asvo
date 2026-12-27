import type {FormResult} from '../../lib/form-result';
import type {PlaceMutationResult,PlaceQueryResult,PlaceOwnFields,PlaceSelectionItem} from '../../lib/place-types';
declare const operation:PlaceMutationResult;
const shared:FormResult=operation;
// @ts-expect-error Explicit persistence payload is required.
const missingPayload:PlaceMutationResult={saved:true};
// @ts-expect-error Unknown/string responses cannot imply success.
const textResult:PlaceMutationResult='guardado';
// @ts-expect-error Failures cannot carry success payloads/destinations.
const contradiction:PlaceMutationResult={saved:true,id:'x',version:'1',outcome:'created',error:'falló'};
declare const query:PlaceQueryResult<PlaceSelectionItem[]>;
// @ts-expect-error Query DTOs do not advertise persistence.
const querySaved=query.saved;
declare const own:PlaceOwnFields;
// @ts-expect-error Parent is not part of ordinary editable own fields.
const parent=own.parentId;
declare const selection:PlaceSelectionItem;
// @ts-expect-error Selection DTO does not disclose internal notes.
const secret=selection.internalNotes;
void [shared,missingPayload,textResult,contradiction,querySaved,parent,secret];
