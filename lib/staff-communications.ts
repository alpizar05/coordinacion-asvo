import {sql,appUrl} from './db';
import {openBriefToken,sealBriefToken} from './brief-link-storage';
import {type FormResult} from "./form-result";
import {canOperate, requireStaff, allows} from "./auth";
import {audit, digest, eligible, identification, field} from "./registration";
import {queueReportReminder} from "./report-reminders";

export async function createStaffInvitation(tx:import("./registration").Transaction,id:string,number:string,token:string,link:string,user:import("./authorization").StaffPrincipal):Promise<FormResult & {link?:string}>{
    const [outing] = await tx`select unit,status from outings where id=${id} for update`;
    requireStaff(user, !!outing && canOperate(user, outing.unit));
    if (!['abierta','confirmada'].includes(outing.status)) return { error: 'La salida debe estar abierta o confirmada.' };
    const [person] = await tx`select id,email from volunteers where identification=${number}`;
    if(!person)return {fieldErrors:{identification:'No encontramos esa identificación en el registro de voluntariado.'}};
    if (!person.email || !await eligible(tx, person.id, outing.unit)) {
      return { error: 'Revisá la identificación, el correo y la unidad de la persona voluntaria.' };
    }
    await tx`insert into outing_invitations(digest,outing_id,volunteer_id,expires_at)
      values (${digest(token)},${id},${person.id},now() + interval '7 days')`;
    await audit(tx, user.subject, 'Generó invitación a salida', id, person.id);
    return { saved:true,link };

}

export type BriefLinkResult = FormResult<'lead', {link:string}>;

export type StaffBriefLink={lead:string;link:string|null;expires:string};
function recoveredBriefLink(row:{digest:string;token_encrypted:string|null;url:string|null}){
 let token=openBriefToken(row.token_encrypted);
 if(!token && row.url){try{const url=new URL(row.url);if(url.origin===appUrl())token=/^\/resumen-salida\/([A-Za-z0-9_-]{43})(?:\/informe)?$/.exec(url.pathname)?.[1];}catch{/* Unrecoverable legacy link stays active. */}}
 return token && digest(token)===row.digest ? `${appUrl()}/resumen-salida/${token}` : null;
}
async function currentBriefLinks(db:typeof sql|import('./registration').Transaction,id:string){
 return db<{lead:string;digest:string;token_encrypted:string|null;expires:string;url:string|null}[]>`select l.lead_registration_id as lead,l.digest,l.token_encrypted,l.expires_at::text as expires,
 (select coalesce(m.url,d.url) from report_reminders q left join registration_mail_outbox m on m.id=q.mail_id left join demo_mail d on d.id=q.demo_mail_id where q.link_digest=l.digest order by q.id desc limit 1) as url
 from outing_brief_links l join registrations r on r.id=l.lead_registration_id and r.outing_id=l.outing_id join outings o on o.id=l.outing_id
 where l.outing_id=${id} and l.revoked_at is null and l.expires_at>clock_timestamp() and r.status='confirmada' and r.details->'assigned70'='true'::jsonb and o.status in ('abierta','confirmada','completada') order by l.expires_at desc`;
}
export async function readStaffBriefLinks(id:string,user:import('./authorization').StaffPrincipal):Promise<StaffBriefLink[]>{
 const [outing]=await sql`select unit from outings where id=${id}`;
 if(!outing||!allows(user,'briefs.generate',{unit:outing.unit}))return [];
 const rows=await currentBriefLinks(sql,id),seen=new Set<string>();
 return rows.filter(row=>{if(seen.has(row.lead))return false;seen.add(row.lead);return true;}).map(row=>({lead:row.lead,link:recoveredBriefLink(row),expires:row.expires}));
}

export async function generateStaffBrief(tx:import("./registration").Transaction,id:string,lead:string,token:string,user:import("./authorization").StaffPrincipal):Promise<BriefLinkResult>{
    const [outing] = await tx`select unit,status from outings where id=${id} for update`;
    if (!user || !outing || !allows(user,'briefs.generate',{unit:outing.unit})) return {error:'No tenés permiso para generar enlaces de esta salida.'};
    if (!['abierta','confirmada','completada'].includes(outing.status)) return {error:'No se puede compartir una salida cancelada o en borrador.'};
    const [person] = await tx`select id from registrations where id=${lead} and outing_id=${id}
      and status='confirmada' and details->'assigned70'='true'::jsonb`;
    if (!person) return {error:'La persona debe tener inscripción confirmada y estar asignada como 70.'};
    const existing=(await currentBriefLinks(tx,id)).find(row=>row.lead===lead);
    if(existing){const link=recoveredBriefLink(existing);return link?{saved:true,link}:{error:'Ya existe un enlace vigente que no se puede recuperar. Revocá los enlaces explícitamente antes de generar otro.'};}
    const link=`${appUrl()}/resumen-salida/${token}`;
    const encrypted=sealBriefToken(token);
    await tx`insert into outing_brief_links(digest,outing_id,lead_registration_id,created_by,token_encrypted) values (${digest(token)},${id},${lead},${user.subject},${encrypted})`;
    await audit(tx,user.subject,'Generó resumen para 70',id,`Inscripción: ${lead}`);
    return {saved:true,link};

}

export async function revokeStaffBrief(tx:import("./registration").Transaction,id:string,user:import("./authorization").StaffPrincipal):Promise<FormResult>{
    const [outing] = await tx`select unit from outings where id=${id} for update`;
    if (!user || !outing || !allows(user,'briefs.revoke',{unit:outing.unit})) return {error:'No tenés permiso para revocar enlaces de esta salida.'};
    await tx`update outing_brief_links set revoked_at=now() where outing_id=${id} and revoked_at is null`;
    await audit(tx,user.subject,'Revocó enlaces de resumen para 70',id);
    return {saved:true};

}

export async function queueStaffReportReminder(tx:import("./registration").Transaction,outingId:string,registrationId:string,form:FormData,user:import("./authorization").StaffPrincipal){
    const [outing] = await tx`select unit from outings where id=${outingId} for update`;
    if (!outing || !user || !allows(user,'reports.remind',{unit:outing.unit})) return { error: 'No tenés permiso para gestionar esta salida.' };
    return queueReportReminder(tx,outingId,registrationId,user.subject,field(form,'email'));

}
