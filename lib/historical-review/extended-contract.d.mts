export type HistoricalEntity='convocatorias'|'salidas'|'inscripciones'|'informes'|'asistencia'|'revisiones'|'fotos';
export type HistoricalField={literal:string;value:string|number|boolean|null;knowledge:'conocido'|'desconocido'|'no_resuelto';precision:string};
export type HistoricalRelation={field:string;targetEntity:HistoricalEntity;reference:string;originId:string|null;status:'resuelta_entre_archivos'|'no_resuelta'|'dependencia_de_reserva'|'ambigua'};
export type HistoricalRecord={originId:string;entity:HistoricalEntity;reference:string;revisionKey:string;scope:'principal';raw:Record<string,string>;fields:Record<string,HistoricalField>;relations:HistoricalRelation[];operationalEffects:false;operationalStatus:null;operationalUnit:null;attendanceAccredited:false;personMatch?:{identification:string;volunteerId:null;status:'NO_COMPROBADO_CONTRA_DESTINO'};reviewClassification?:string};
export type HistoricalIssue={code:string;originId?:string;field?:string;status?:string};
export type HistoricalArchiveReview={version:'asvo-archive-review-v1';transformerVersion:'asvo-archive-projection-v1';namespace:string;packageFingerprint:string;aplicable:false;comparisonPerformed:false;targetStatus:'NO_COMPROBADO_CONTRA_DESTINO';records:HistoricalRecord[];issues:HistoricalIssue[];sourceStructurallyValid:boolean;sourceFindings:unknown[];reserve:{aplicable:false;counts:Record<string,number>;originIds:string[]};decisions:unknown[]};
export type PlaceCandidate={candidateRef:string;name:string;path:string[];parentCandidateRef:string|null;kind:null;active:null;placeId:null;status:'NO_COMPROBADO_CONTRA_DESTINO';issues:string[];evidence:{originId:string;field:string;correspondenceRef:string}[]};
export type PlaceCorrespondence={reference:string;entity:HistoricalEntity;recordReference:string;originId:string;field:string;original:string;path:string[];terminalCandidateRef:string|null;placeId:null;placeVersion:null;decision:'pendiente';status:'NO_COMPROBADO_CONTRA_DESTINO';issues:string[]};
export type PlacesReview={version:'asvo-place-proposals-v1';namespace:string;packageFingerprint:string;aplicable:false;comparisonPerformed:false;candidates:PlaceCandidate[];correspondences:PlaceCorrespondence[];issues:{code:string;correspondenceRef:string}[];proposalFingerprint:string;identityNote:string};
export type ExtendedHistoricalReview={archive:HistoricalArchiveReview;places:PlacesReview};
export const archiveReviewVersion:'asvo-archive-review-v1';
export const archiveTransformerVersion:'asvo-archive-projection-v1';
export function validateExtendedReview(value:unknown):string[];

export function historicalField(name:string,literal:string):HistoricalField;
export const historicalRelationTargets:Partial<Record<HistoricalEntity,readonly (readonly [string,HistoricalEntity])[]>>;

export function isExtendedHistoricalReview(value:unknown):value is ExtendedHistoricalReview;
