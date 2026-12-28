-- Working management state. The reconciled archive and its immutable projections stay untouched.
create table asvo_history.management (
 record_id text primary key,
 entity text not null check(entity in ('convocatorias','salidas','inscripciones')),
 base_revision_id text not null,
 scope text not null check(scope in ('principal','reserva')),
 version bigint not null check(version>0),
 overrides jsonb not null check(jsonb_typeof(overrides)='object'),
 places jsonb check(places is null or jsonb_typeof(places)='array'),
 queue_entered_at timestamptz,
 updated_by text not null,updated_at timestamptz not null default clock_timestamp(),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(base_revision_id,record_id) references asvo_history.revisions(id,record_id),
 check(not(overrides ?| array['identificacion','salida_ref','convocatoria_ref','fuente_archivo','fuente_registro'])),
 check(scope='principal' or entity='inscripciones')
);
create table asvo_history.management_events (
 intent_id uuid primary key,
 record_id text not null references asvo_history.records(id),
 actor text not null,operation text not null,reason text not null check(length(btrim(reason)) between 1 and 2000),
 payload_hash text not null check(payload_hash ~ '^[a-f0-9]{64}$'),
 before_version bigint not null check(before_version>=0),after_version bigint not null check(after_version=before_version+1),
 before_state jsonb not null,after_state jsonb not null,
 happened_at timestamptz not null default clock_timestamp(),
 unique(record_id,after_version)
);
create index management_events_record on asvo_history.management_events(record_id,after_version desc);
create trigger immutable_management_events before update or delete on asvo_history.management_events for each row execute function asvo_history.immutable();
create function asvo_history.verify_management_update() returns trigger language plpgsql as $$
begin
 if new.record_id<>old.record_id or new.entity<>old.entity or new.scope<>old.scope or new.base_revision_id<>old.base_revision_id or new.version<>old.version+1 then
 raise exception 'HISTORY_MANAGEMENT_VERSION' using errcode='23514'; end if;
 return new;
end $$;
create trigger management_version before update on asvo_history.management for each row execute function asvo_history.verify_management_update();
