-- Explicit withdrawals from application views; immutable source records and reviews stay stored.
create table asvo_history.withdrawals (
 record_id text primary key,
 entity text not null default 'inscripciones' check(entity='inscripciones'),
 revision_id text not null,
 management_version bigint not null check(management_version>=0),
 plan_hash text not null check(plan_hash ~ '^[a-f0-9]{64}$'),
 actor text not null,reason text not null check(length(btrim(reason)) between 1 and 2000),
 withdrawn_at timestamptz not null default clock_timestamp(),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(revision_id,record_id) references asvo_history.revisions(id,record_id)
);
create trigger immutable_withdrawals before update or delete on asvo_history.withdrawals for each row execute function asvo_history.immutable();
