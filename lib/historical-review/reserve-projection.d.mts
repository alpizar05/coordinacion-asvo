import type{HistoricalField}from'./extended-contract.mjs';
export type ReserveDocument={recordId:string;reference:string;entity:'inscripciones'|'revisiones';raw:Record<string,string>;fields:Record<string,HistoricalField>;revisionId:string;subjectId:string|null;assignment:Record<string,unknown>|null};
export type ReserveProjection={version:'asvo-reserve-projection-v1';namespace:string;sourceFingerprint:string;inputHash:string;contentHash:string;documents:ReserveDocument[];summary:{documents:number;registrations:number;reviews:number}};
export function projectReserve(value:unknown):ReserveProjection;
