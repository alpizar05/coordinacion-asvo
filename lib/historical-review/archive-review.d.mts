import type {planReview} from './plan.mjs';
import type {ExtendedHistoricalReview} from './extended-contract.mjs';
export {historicalField} from './extended-contract.mjs';
export function extendReview(result:ReturnType<typeof planReview>):ReturnType<typeof planReview>&{extended:ExtendedHistoricalReview};
