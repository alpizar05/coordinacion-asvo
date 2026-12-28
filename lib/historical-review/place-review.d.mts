import type {planReview} from './plan.mjs';
import type {PlacesReview} from './extended-contract.mjs';
export const placesReviewVersion:'asvo-place-proposals-v1';
export const placePathLimit:64;
export function proposePlaces(plan:ReturnType<typeof planReview>['plan']):PlacesReview;

export function placeProposalFingerprint(value:PlacesReview):string;
