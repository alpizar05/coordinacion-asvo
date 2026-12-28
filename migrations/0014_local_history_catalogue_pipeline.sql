-- Local-only orchestration. No automatic import or operational side effects.
create table asvo_history.catalogue_history_runs (
 id text primary key check(id ~ '^[a-f0-9]{64}$'),
 namespace text not null,
 input_hash text not null,
 principal_batch_id text references asvo_history.batches(id),
 reserve_batch_id text references asvo_history.reserve_batches(id),
 completed boolean not null default false,
 actor text not null,
 created_at timestamptz not null default clock_timestamp()
);
create table asvo_history.catalogue_history_documents (
 run_id text not null references asvo_history.catalogue_history_runs(id),
 reference text not null,
 record_id text not null,
 scope text not null check(scope in ('principal','reserva')),
 principal_batch_id text,
 reserve_batch_id text,
 document jsonb not null check(jsonb_typeof(document)='object'),
 primary key(run_id,reference),
 check((scope='principal' and principal_batch_id is not null and reserve_batch_id is null) or
       (scope='reserva' and reserve_batch_id is not null and principal_batch_id is null)),
 foreign key(principal_batch_id,record_id) references asvo_history.members(batch_id,record_id),
 foreign key(reserve_batch_id,record_id) references asvo_history.reserve_members(batch_id,record_id)
);
create table asvo_history.catalogue_history_place_links (
 run_id text not null,
 reference text not null,
 candidate_ref text not null,
 place_id uuid not null references public.places(id),
 version bigint not null check(version>0),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object'),
 primary key(run_id,reference,candidate_ref),
 foreign key(run_id,reference) references asvo_history.catalogue_history_documents(run_id,reference)
);
create table asvo_history.catalogue_history_events (
 run_id text not null references asvo_history.catalogue_history_runs(id),
 phase text not null check(phase in ('principal','reserva','completed')),
 actor text not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(run_id,phase)
);
create function asvo_history.guard_catalogue_history_run() returns trigger language plpgsql as $$
begin
 if tg_op='DELETE' then raise exception 'Durable history run' using errcode='23514';end if;
 if new.id is distinct from old.id or new.namespace is distinct from old.namespace or
 new.input_hash is distinct from old.input_hash or new.actor is distinct from old.actor or
 new.created_at is distinct from old.created_at or old.completed or
 (old.principal_batch_id is not null and new.principal_batch_id is distinct from old.principal_batch_id) or
 (old.reserve_batch_id is not null and new.reserve_batch_id is distinct from old.reserve_batch_id)
 then raise exception 'Immutable history run identity' using errcode='23514';end if;
 return new;
end $$;
create trigger immutable_catalogue_history_run before update or delete on asvo_history.catalogue_history_runs for each row execute function asvo_history.guard_catalogue_history_run();
do $$declare t text;begin
 foreach t in array array['catalogue_history_documents','catalogue_history_place_links','catalogue_history_events'] loop
 execute format('create trigger immutable_pipeline before update or delete on asvo_history.%I for each row execute function asvo_history.immutable()',t);
 end loop;
end $$;
create function asvo_history.validate_catalogue_history_document() returns trigger language plpgsql as $$
declare r asvo_history.catalogue_history_runs%rowtype;original jsonb;record_namespace text;
begin
 select * into r from asvo_history.catalogue_history_runs where id=new.run_id;
 select document into original from asvo_history.place_catalogue_correspondences where namespace=r.namespace and reference=new.reference;
 select namespace into record_namespace from asvo_history.records where id=new.record_id;
 if r.completed or original is null or new.document is distinct from original or
 new.record_id is distinct from new.document->>'originId' or record_namespace is distinct from r.namespace or
 (new.scope='principal' and new.principal_batch_id is distinct from r.principal_batch_id) or
 (new.scope='reserva' and new.reserve_batch_id is distinct from r.reserve_batch_id)
 then raise exception 'PIPELINE_DOCUMENT_DIFFERS' using errcode='23514';end if;return new;
end $$;
create trigger validate_pipeline_document before insert on asvo_history.catalogue_history_documents for each row execute function asvo_history.validate_catalogue_history_document();
create function asvo_history.validate_catalogue_history_link() returns trigger language plpgsql as $$
declare d jsonb;completed boolean;current_version bigint;
begin
 select document into d from asvo_history.catalogue_history_documents where run_id=new.run_id and reference=new.reference;
 select r.completed into completed from asvo_history.catalogue_history_runs r where id=new.run_id;
 select version into current_version from public.places where id=new.place_id;
 if completed or not exists(select 1 from jsonb_array_elements(d->'targets') t
 where t->>'candidateRef'=new.candidate_ref and t->>'placeId'=new.place_id::text and (t->>'placeVersion')::bigint=new.version)
 or new.version is distinct from current_version or new.snapshot->>'placeId' is distinct from new.place_id::text
 or new.snapshot->>'version' is distinct from new.version::text or jsonb_typeof(new.snapshot->'path') is distinct from 'array'
 then raise exception 'PIPELINE_LINK_DIFFERS' using errcode='23514';end if;return new;
end $$;
create trigger validate_pipeline_link before insert on asvo_history.catalogue_history_place_links for each row execute function asvo_history.validate_catalogue_history_link();
create function asvo_history.complete_catalogue_history_pipeline() returns trigger language plpgsql as $$
declare expected_documents int;expected_links int;actual_documents int;actual_links int;
begin
 if not new.completed then return new;end if;
 select count(*),coalesce(sum(jsonb_array_length(document->'targets')),0) into expected_documents,expected_links from asvo_history.place_catalogue_correspondences where namespace=new.namespace;
 select count(*) into actual_documents from asvo_history.catalogue_history_documents where run_id=new.id;
 select count(*) into actual_links from asvo_history.catalogue_history_place_links where run_id=new.id;
 if new.principal_batch_id is null or new.reserve_batch_id is null or expected_documents=0 or actual_documents<>expected_documents or actual_links<>expected_links
 or not exists(select 1 from asvo_history.catalogue_history_events where run_id=new.id and phase='completed')
 then raise exception 'INCOMPLETE_CATALOGUE_HISTORY_PIPELINE' using errcode='23514';end if;return new;
end $$;
create constraint trigger complete_catalogue_history_pipeline after update on asvo_history.catalogue_history_runs deferrable initially deferred for each row execute function asvo_history.complete_catalogue_history_pipeline();
