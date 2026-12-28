-- Explicit regularization only; no data conversion, notifications or automatic imports.
create table asvo_history.operational_runs (
 key text primary key,
 plan_hash text not null check(plan_hash ~ '^[a-f0-9]{64}$'),
 actor text not null,reason text not null check(length(btrim(reason)) between 1 and 2000),
 receipt jsonb not null check(jsonb_typeof(receipt)='object'),
 created_at timestamptz not null default clock_timestamp()
);
create table asvo_history.operational_links (
 record_id text primary key,
 entity text not null default 'inscripciones' check(entity='inscripciones'),
 revision_id text not null,
 run_key text not null references asvo_history.operational_runs(key) deferrable initially deferred,
 registration_id uuid not null unique references public.registrations(id),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(revision_id,record_id) references asvo_history.revisions(id,record_id)
);
create trigger immutable_operational_runs before update or delete on asvo_history.operational_runs for each row execute function asvo_history.immutable();
create trigger immutable_operational_links before update or delete on asvo_history.operational_links for each row execute function asvo_history.immutable();
