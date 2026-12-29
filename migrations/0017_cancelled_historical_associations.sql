-- Explicit associations only. Reconciled documents and operational registrations stay untouched.
create table asvo_history.cancelled_associations (
 record_id text primary key,
 entity text not null default 'inscripciones' check(entity='inscripciones'),
 revision_id text not null,
 historical_outing_id text,
 outing_entity text not null default 'salidas' check(outing_entity='salidas'),
 operational_outing_id uuid references public.outings(id),
 cancelled_status text not null check(cancelled_status in ('cancelada por voluntariado','cancelada por coordinación')),
 source_management_version bigint not null check(source_management_version>=0),
 target_version text not null,
 plan_hash text not null check(plan_hash ~ '^[a-f0-9]{64}$'),
 actor text not null,reason text not null check(length(btrim(reason)) between 1 and 2000),
 created_at timestamptz not null default clock_timestamp(),
 check((historical_outing_id is null)<>(operational_outing_id is null)),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(revision_id,record_id) references asvo_history.revisions(id,record_id),
 foreign key(historical_outing_id,outing_entity) references asvo_history.records(id,entity)
);
create index cancelled_associations_historical on asvo_history.cancelled_associations(historical_outing_id);
create index cancelled_associations_operational on asvo_history.cancelled_associations(operational_outing_id);
create trigger immutable_cancelled_associations before update or delete on asvo_history.cancelled_associations for each row execute function asvo_history.immutable();
