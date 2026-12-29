alter table outing_reports drop constraint daily_reports_draft_only;

create function daily_resolution_is_current(dimension text,decision text,hours integer,reviewed jsonb,current_evidence jsonb)
returns boolean language sql immutable as $$
 select reviewed is not null and jsonb_array_length(reviewed)>0
 and not exists(select 1 from jsonb_array_elements(reviewed) old where not coalesce(current_evidence,'[]') @> jsonb_build_array(old))
 and not exists(select 1 from jsonb_array_elements(coalesce(current_evidence,'[]')) fresh where not reviewed @> jsonb_build_array(fresh)
 and (decision='pendiente' or (dimension='participation' and fresh->>'participation' is distinct from decision)
 or (dimension='hours' and (fresh->>'participation' is distinct from 'participo' or fresh->'hours' is distinct from to_jsonb(hours)))))
$$;

create view daily_attendance_evidence as
select d.*,p.lead_name,p.submitted_at from outing_report_daily_declarations d
join outing_reports p on p.id=d.report_id where p.status='finalizado' and p.participation_format='daily_v1';

create view daily_attendance_effective as
with grouped as (
 select outing_id,volunteer_id,work_date,
 jsonb_agg(jsonb_build_object('report',report_id,'participation',participation) order by report_id) as participation_evidence,
 jsonb_agg(jsonb_build_object('report',report_id,'participation',participation,'hours',hours) order by report_id) as hours_evidence,
 bool_or(participation='participo') as positive,bool_or(participation='no_participo') as negative,
 count(distinct hours) filter(where participation='participo') as durations,
 min(hours) filter(where participation='participo') as duration,
 bool_or(participation='participo' and hours is null) as incomplete_hours
 from daily_attendance_evidence group by outing_id,volunteer_id,work_date
), participation as (
 select g.*,rp.id as participation_resolution_id,rp.decision as participation_decision,
 daily_resolution_is_current('participation',rp.decision,null,rp.evidence,g.participation_evidence) as participation_current,
 case when daily_resolution_is_current('participation',rp.decision,null,rp.evidence,g.participation_evidence) then rp.decision
 when positive and negative then 'conflicto' when positive then 'participo' when negative then 'no_participo' else 'pendiente' end as participation
 from grouped g left join lateral(select * from daily_attendance_resolutions q where q.outing_id=g.outing_id and q.volunteer_id=g.volunteer_id and q.work_date=g.work_date and dimension='participation' order by id desc limit 1) rp on true
), hours_scope as (
 select p.*,hours_evidence || jsonb_build_array(jsonb_build_object('scope','effective-participation','participation',participation)) as hours_scope_evidence from participation p
)
select p.*,rh.id as hours_resolution_id,rh.decision as hours_decision,
 daily_resolution_is_current('hours',rh.decision,rh.hours,rh.evidence,p.hours_scope_evidence) as hours_current,
 case when participation<>'participo' then null
 when daily_resolution_is_current('hours',rh.decision,rh.hours,rh.evidence,p.hours_scope_evidence) then case when rh.decision='hours' then rh.hours end
 when durations=1 and not incomplete_hours then duration else null end as validated_hours,
 (participation='participo' and durations>1) as hours_conflict
from hours_scope p left join lateral(select * from daily_attendance_resolutions q where q.outing_id=p.outing_id and q.volunteer_id=p.volunteer_id and q.work_date=p.work_date and dimension='hours' order by id desc limit 1) rh on true;

-- Preserve exact legacy evidence identity and semantics; daily days are never expanded from legacy booleans.
create or replace view volunteer_attendance_evidence as
select p.outing_id,r.volunteer_id,p.id as report_id,p.lead_name,p.starts,p.ends,p.observations,p.submitted_at,
 bool_or(member.value->'attended'='true'::jsonb) as attended,bool_or(member.value->'attended'='false'::jsonb) as absent,
 jsonb_build_object('id',p.id,'version',md5(p.updated_at::text || p.participants::text),'attended',bool_or(member.value->'attended'='true'::jsonb),'absent',bool_or(member.value->'attended'='false'::jsonb)) as evidence_entry
from outing_reports p cross join lateral jsonb_array_elements(p.participants) member(value)
join registrations r on r.id::text=member.value->>'id' and r.outing_id=p.outing_id
where p.status='finalizado' and p.participation_format='summary_v1'
group by p.outing_id,r.volunteer_id,p.id
union all
select d.outing_id,d.volunteer_id,x.id,'Evidencia diaria',d.work_date,d.work_date,'',null::timestamptz,
 d.participation in ('participo','conflicto','pendiente'),d.participation in ('conflicto','pendiente'),
 jsonb_build_object('id',x.id,'version',md5(d.participation),'attended',d.participation in ('participo','conflicto','pendiente'),'absent',d.participation in ('conflicto','pendiente'))
from daily_attendance_effective d cross join lateral(select md5('daily:'||d.outing_id::text||d.volunteer_id::text||d.work_date::text)::uuid as id) x
where d.participation<>'pendiente' or d.participation_resolution_id is not null
union all
select r.outing_id,r.volunteer_id,x.id,'Ausencia diaria completa',min(r.starts),max(r.ends),'',null::timestamptz,false,true,
 jsonb_build_object('id',x.id,'version','daily-complete-absence','attended',false,'absent',true)
from registrations r cross join lateral(select md5('daily-absence:'||r.outing_id::text||r.volunteer_id::text)::uuid as id) x
where r.status='confirmada' and r.starts is not null and r.ends is not null
and not exists(select 1 from registrations a cross join lateral generate_series(a.starts::timestamp,a.ends::timestamp,interval '1 day') day
 where a.outing_id=r.outing_id and a.volunteer_id=r.volunteer_id and a.status='confirmada'
 and not exists(select 1 from daily_attendance_effective d where d.outing_id=a.outing_id and d.volunteer_id=a.volunteer_id and d.work_date=day::date and d.participation='no_participo'))
group by r.outing_id,r.volunteer_id,x.id;

create function check_daily_finalization() returns trigger language plpgsql as $$
begin
 if NEW.participation_format='daily_v1' and NEW.status='finalizado' then
 if NEW.starts is null or NEW.ends is null or NEW.ends<NEW.starts then raise exception 'Daily report period required'; end if;
 if exists(select 1 from registrations r cross join lateral generate_series(greatest(r.starts,NEW.starts)::timestamp,least(r.ends,NEW.ends)::timestamp,interval '1 day') day
 where r.outing_id=NEW.outing_id and r.status='confirmada' and not exists(select 1 from outing_report_daily_declarations d where d.report_id=NEW.id and d.volunteer_id=r.volunteer_id and d.work_date=day::date and d.participation<>'sin_registrar' and (d.participation<>'participo' or d.hours is not null))) then raise exception 'Daily coverage incomplete'; end if;
 if not exists(select 1 from outing_report_daily_declarations where report_id=NEW.id and participation='participo') then raise exception 'At least one participant required'; end if;
 end if;
 return null;
end $$;
create constraint trigger daily_finalization after insert or update on outing_reports deferrable initially deferred for each row execute function check_daily_finalization();
