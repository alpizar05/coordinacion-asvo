-- Durable local-only application ledger. No seeds, external effects or automatic application.
create table asvo_history.place_catalogue_batches (
 namespace text primary key,
 plan_hash text not null check (plan_hash ~ '^[a-f0-9]{64}$'),
 plan jsonb not null check(jsonb_typeof(plan)='object' and plan->>'planFingerprint'=plan_hash and plan->>'namespace'=namespace),
 catalogue_hash text not null check (catalogue_hash ~ '^[a-f0-9]{64}$'),
 initial_actor text not null,
 completed boolean not null default false,
 created_at timestamptz not null default clock_timestamp(),
 unique(namespace,plan_hash)
);
create table asvo_history.place_catalogue_members (
 namespace text not null references asvo_history.place_catalogue_batches(namespace),
 candidate_ref text not null,
 place_id uuid not null unique references public.places(id),
 version bigint not null check(version>0),
 actor text not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(namespace,candidate_ref)
);
create table asvo_history.place_catalogue_correspondences (
 namespace text not null references asvo_history.place_catalogue_batches(namespace),
 reference text not null,
 document jsonb not null check(jsonb_typeof(document)='object' and jsonb_typeof(document->'targets')='array'),
 primary key(namespace,reference)
);
create table asvo_history.place_catalogue_events (
 id bigint generated always as identity primary key,
 namespace text not null references asvo_history.place_catalogue_batches(namespace),
 candidate_ref text,
 actor text not null,
 operation text not null check(operation in ('started','created','completed')),
 created_at timestamptz not null default clock_timestamp()
);
create function asvo_history.guard_place_catalogue_ledger() returns trigger language plpgsql as $$
begin
 if tg_op='DELETE' then raise exception 'Catalogue application ledger is durable' using errcode='23514'; end if;
 if tg_table_name<>'place_catalogue_batches' then
  raise exception 'Catalogue application entries are immutable' using errcode='23514';
 end if;
 if
    new.namespace is distinct from old.namespace or new.plan_hash is distinct from old.plan_hash or
    new.plan is distinct from old.plan or new.initial_actor is distinct from old.initial_actor or
    new.created_at is distinct from old.created_at or old.completed then
  raise exception 'Catalogue application identity is immutable' using errcode='23514';
 end if;
 return new;
end $$;
create trigger immutable_place_catalogue_batches before update or delete on asvo_history.place_catalogue_batches for each row execute function asvo_history.guard_place_catalogue_ledger();
create trigger immutable_place_catalogue_members before update or delete on asvo_history.place_catalogue_members for each row execute function asvo_history.guard_place_catalogue_ledger();
create trigger immutable_place_catalogue_correspondences before update or delete on asvo_history.place_catalogue_correspondences for each row execute function asvo_history.guard_place_catalogue_ledger();
create trigger immutable_place_catalogue_events before update or delete on asvo_history.place_catalogue_events for each row execute function asvo_history.guard_place_catalogue_ledger();

create unique index place_catalogue_one_start on asvo_history.place_catalogue_events(namespace) where operation='started';
create unique index place_catalogue_one_completion on asvo_history.place_catalogue_events(namespace) where operation='completed';
create unique index place_catalogue_one_creation on asvo_history.place_catalogue_events(namespace,candidate_ref) where operation='created';
