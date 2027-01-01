/** Shared presentation contract. Historical provenance is not a second participation. */
export type CoordinationFamily='convocatorias'|'inscripciones'|'informes';
export type CoordinationRecord={
 scope?:'principal'|'reserva';relations?:string[];location?:string|null;listed?:boolean|null;id:string;title:string;person:string|null;personId:string|null;unit:string;starts:string|null;ends:string|null;status:string;href:string;outingHref:string|null;origin:'operativo'|'conciliado';category:string|null;
 registration?:{version:string;id:string;status:string;identification:string;starts:string;ends:string;outingStatus:string;flexible:boolean;outingStarts:string;outingEnds:string};
};
export type Readiness={entity:string;parentOuting:boolean;parentCall:boolean;hasChildOuting:boolean;hasPerson:boolean;responsibleRegistration:boolean;conflict:boolean;operationalRegistration:boolean};
export function reconciledRecordReady(r:Readiness){
 if(r.conflict||r.operationalRegistration)return false;
 if(r.entity==='convocatorias')return r.hasChildOuting;
 if(r.entity==='salidas')return r.parentCall;
 if(r.entity==='inscripciones')return r.parentOuting&&r.hasPerson;
 if(r.entity==='informes')return r.parentOuting&&r.responsibleRegistration&&r.hasPerson;
 return false;
}
export function coordinationRecordMatches(row:CoordinationRecord,criteria:{scope?:string;relation?:string;search?:string;unit?:string;status?:string;from?:string;to?:string;category?:string}){
 const normalize=(v:string)=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('es');
 if(criteria.from&&criteria.to&&criteria.from>criteria.to)return false;
 return (!criteria.scope||row.scope===criteria.scope)&&(!criteria.relation||!!row.relations?.includes(criteria.relation))&&(!criteria.search||normalize([row.title,row.person,row.unit].join(' ')).includes(normalize(criteria.search)))&&(!criteria.unit||row.unit===criteria.unit)&&(!criteria.status||criteria.status==='todos'||row.status===criteria.status)&&(!criteria.category||row.category===criteria.category)&&(!criteria.from||!!row.ends&&row.ends>=criteria.from)&&(!criteria.to||!!row.starts&&row.starts<=criteria.to);
}
