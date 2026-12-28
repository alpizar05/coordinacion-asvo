import {placeReference} from './place-association';
import {validPrivateToken} from './authorization';
import {briefAccessCondition} from './authorization-sql';
import { sql } from './db';

export async function outingBrief(id: string) {
  const [outing] = await sql<{id:string;title:string;location:string;place_snapshot:unknown;unit:string;status:string;starts:string;ends:string;requirements:string|null;logistics:string|null;transport_details:string|null;food_details:string|null;lodging_details:string|null;flexible:boolean}[]>`select id,title,location,place_snapshot,unit,status,starts::text,ends::text,requirements,logistics,transport_details,food_details,lodging_details,flexible
    from outings where id=${id}`;
  if (!outing) return;
  const people = await sql<{ id: string; starts: string; ends: string; details: Record<string, unknown>;
    name: string; whatsapp: string | null; covered: boolean }[]>`select r.id,r.starts::text,r.ends::text,r.details,
    concat_ws(' ',v.name,v.surname,v.second_surname) as name,v.whatsapp,
    exists(select 1 from policies p where p.volunteer_id=v.id and p.verified_at is not null and p.starts<=r.starts and p.ends>=r.ends) as covered
    from registrations r join volunteers v on v.id=r.volunteer_id
    where r.outing_id=${id} and r.status='confirmada' order by r.starts,v.name,v.surname,r.id`;
  const {place_snapshot,...fields}=outing;
  return { outing:{...fields,placeReference:placeReference(place_snapshot)}, people };
}

export async function briefAccess(token: string) {
  if (!validPrivateToken(token)) return;
  const [access] = await sql`select l.outing_id,l.lead_registration_id,l.expires_at from outing_brief_links l
    join registrations r on r.id=l.lead_registration_id and r.outing_id=l.outing_id
    join outings o on o.id=l.outing_id
    where ${briefAccessCondition(sql,token)}`;
  return access;
}
