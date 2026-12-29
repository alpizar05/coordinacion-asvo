-- Daily declarations remain draft-only until finalization/readers are activated together.
create table daily_attendance_resolutions (
 id bigint generated always as identity primary key,
 outing_id uuid not null references outings,
 volunteer_id uuid not null references volunteers,
 work_date date not null,
 dimension text not null check(dimension in ('participation','hours')),
 decision text not null check(decision in ('participo','no_participo','pendiente','hours')),
 hours integer check(hours between 0 and 24),
 reason text not null check(length(trim(reason)) between 1 and 4000),
 actor text not null,
 evidence jsonb not null check(jsonb_typeof(evidence)='array'),
 created_at timestamptz not null default clock_timestamp(),
 check ((dimension='participation' and decision in ('participo','no_participo','pendiente') and hours is null)
 or (dimension='hours' and ((decision='hours' and hours is not null) or (decision='pendiente' and hours is null))))
);
create index daily_attendance_resolution_latest on daily_attendance_resolutions(outing_id,volunteer_id,work_date,dimension,id desc);
