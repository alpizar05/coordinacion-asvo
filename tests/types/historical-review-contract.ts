import type {HistoricalRecord,PlaceCorrespondence,ExtendedHistoricalReview} from '../../lib/historical-review/extended-contract.mjs';
import {validateExtendedReview} from '../../lib/historical-review/extended-contract.mjs';
const cannotApply:ExtendedHistoricalReview['archive']['aplicable']=false;
// @ts-expect-error Review cannot authorize application.
const invalidApply:ExtendedHistoricalReview['archive']['aplicable']=true;
// @ts-expect-error A review cannot invent a resolved destination place.
const invalidPlace:PlaceCorrespondence['placeId']='11111111-1111-4111-8111-000000000001';
// @ts-expect-error Documentary review cannot accrue attendance.
const invalidAttendance:HistoricalRecord['attendanceAccredited']=true;
const errors:string[]=validateExtendedReview({});
void [cannotApply,invalidApply,invalidPlace,invalidAttendance,errors];
