-- Unknown planning metadata is allowed only for closed, unrealized historical attempts.
-- No existing row is updated and no communications are generated.
alter table outings alter column unit drop not null,alter column flexible drop not null,alter column capacity drop not null;
alter table outings add constraint outings_known_operational_planning check(status='no concretada' or (unit is not null and flexible is not null and capacity is not null));
create table asvo_history.unrealized_runs (
 key text primary key,plan_hash text not null check(plan_hash ~ '^[a-f0-9]{64}$'),
 actor text not null,reason text not null check(length(btrim(reason)) between 1 and 2000),
 receipt jsonb not null check(jsonb_typeof(receipt)='object'),created_at timestamptz not null default clock_timestamp()
);
create trigger immutable_unrealized_runs before update or delete on asvo_history.unrealized_runs for each row execute function asvo_history.immutable();
