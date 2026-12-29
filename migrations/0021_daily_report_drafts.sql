-- Preparation only: daily finalization is intentionally disabled until D1-D5
-- and daily evidence readers are approved/implemented. No historical backfill.
alter table outing_reports add column participation_format text not null default 'summary_v1'
  check (participation_format in ('summary_v1','daily_v1'));
alter table outing_reports add constraint daily_reports_draft_only
  check (participation_format <> 'daily_v1' or status = 'borrador');
alter table outing_reports add constraint report_outing_identity unique (id,outing_id);
alter table registrations add constraint registration_person_outing_identity unique (id,outing_id,volunteer_id);

create table outing_report_daily_declarations (
  report_id uuid not null,
  outing_id uuid not null,
  registration_id uuid not null,
  volunteer_id uuid not null,
  work_date date not null,
  participation text not null check (participation in ('participo','no_participo','sin_registrar')),
  hours integer check (hours between 0 and 24),
  observation text not null default '' check (length(observation)<=4000),
  check (hours is null or hours<=12 or length(trim(observation))>0),
  primary key (report_id,volunteer_id,work_date),
  foreign key (report_id,outing_id) references outing_reports(id,outing_id) on delete cascade,
  foreign key (registration_id,outing_id,volunteer_id) references registrations(id,outing_id,volunteer_id),
  check (participation = 'participo' or hours is null)
);

create function guard_daily_declaration_write() returns trigger language plpgsql as $$
declare parent outing_reports; owner uuid;
begin
  owner := case when TG_OP = 'DELETE' then OLD.outing_id else NEW.outing_id end;
  perform 1 from outings where id=owner for update;
  select * into parent from outing_reports
    where id=case when TG_OP='DELETE' then OLD.report_id else NEW.report_id end for update;
  -- Permit the existing explicit parent deletion/cascade, not a fabricated report.
  if not found and TG_OP='DELETE' then return OLD; end if;
  if parent.id is null or parent.participation_format <> 'daily_v1' or parent.status <> 'borrador' then
    raise exception 'Daily declarations require an editable daily report';
  end if;
  if TG_OP='UPDATE' and (OLD.report_id,OLD.outing_id,OLD.volunteer_id,OLD.work_date)
    is distinct from (NEW.report_id,NEW.outing_id,NEW.volunteer_id,NEW.work_date) then
    raise exception 'Daily declaration identity is immutable';
  end if;
  if TG_OP='DELETE' then return OLD; end if;
  return NEW;
end $$;
create trigger daily_declaration_write before insert or update or delete on outing_report_daily_declarations
  for each row execute function guard_daily_declaration_write();

create function guard_report_participation_format() returns trigger language plpgsql as $$
begin
  if OLD.participation_format is distinct from NEW.participation_format then
    raise exception 'Report participation format cannot be converted implicitly';
  end if;
  return NEW;
end $$;
create trigger report_participation_format before update of participation_format on outing_reports
  for each row execute function guard_report_participation_format();

-- Deferred so report, replacement declarations and audit can be saved atomically.
create function check_daily_report_period() returns trigger language plpgsql as $$
declare report uuid;
begin
  if TG_TABLE_NAME='outing_reports' then report := NEW.id;
  else report := NEW.report_id; end if;
  if exists(select 1 from outing_report_daily_declarations d
      join outing_reports p on p.id=d.report_id
      join registrations r on r.id=d.registration_id
      where d.report_id=report and (p.starts is null or p.ends is null
        or d.work_date < p.starts or d.work_date > p.ends
        or r.starts is null or r.ends is null or d.work_date < r.starts or d.work_date > r.ends
        or r.status <> 'confirmada')) then
    raise exception 'Daily declaration outside authorized report/individual period';
  end if;
  return null;
end $$;
create constraint trigger daily_declaration_period after insert or update on outing_report_daily_declarations
  deferrable initially deferred for each row execute function check_daily_report_period();
create constraint trigger daily_report_period after update of starts,ends on outing_reports
  deferrable initially deferred for each row execute function check_daily_report_period();
