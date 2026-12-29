-- No backfill of a whole-trip narrative into individual dates.
alter table outing_reports add column daily_actions_format text not null default 'general_v1' check(daily_actions_format in('general_v1','by_day_v1'));
create table outing_report_day_work(
 report_id uuid not null references outing_reports on delete cascade,
 work_date date not null,
 actions text not null check(length(actions)<=10000),
 primary key(report_id,work_date)
);
create function guard_report_day_work() returns trigger language plpgsql as $$
declare p outing_reports;
begin
 select * into p from outing_reports where id=case when TG_OP='DELETE' then OLD.report_id else NEW.report_id end;
 if not found and TG_OP='DELETE' then return OLD;end if;
 perform 1 from outings where id=p.outing_id for update;
 select * into p from outing_reports where id=p.id for update;
 if p.id is null or p.status<>'borrador' or p.participation_format<>'daily_v1' then raise exception 'Daily group actions require an editable daily report';end if;
 if TG_OP<>'DELETE' and (p.starts is null or p.ends is null or NEW.work_date<p.starts or NEW.work_date>p.ends)then raise exception 'Group actions outside report period';end if;
 if TG_OP='UPDATE' and (OLD.report_id,OLD.work_date)is distinct from(NEW.report_id,NEW.work_date)then raise exception 'Group action identity is immutable';end if;
 if TG_OP='DELETE'then return OLD;end if;return NEW;
end $$;
create trigger report_day_work_guard before insert or update or delete on outing_report_day_work for each row execute function guard_report_day_work();
create function check_report_day_work_complete()returns trigger language plpgsql as $$
begin
 if NEW.participation_format='daily_v1' and NEW.daily_actions_format='by_day_v1' and NEW.status='finalizado' then
 if exists(select 1 from generate_series(NEW.starts::timestamp,NEW.ends::timestamp,interval '1 day') d where not exists(select 1 from outing_report_day_work w where w.report_id=NEW.id and w.work_date=d::date and length(trim(w.actions))>0))then raise exception 'Group actions missing for a report day';end if;
 end if;
 if exists(select 1 from outing_report_day_work w where w.report_id=NEW.id and (NEW.starts is null or NEW.ends is null or w.work_date<NEW.starts or w.work_date>NEW.ends))then raise exception 'Group actions outside report period';end if;return null;
end $$;
create constraint trigger report_day_work_complete after insert or update on outing_reports deferrable initially deferred for each row execute function check_report_day_work_complete();
