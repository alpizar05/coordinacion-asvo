-- Independent documentary reserve. No outing FK, promotion, seeds or operational writes.
create table asvo_history.reserve_batches (
 id text primary key check(id ~ '^[a-f0-9]{64}$'),review_hash text not null unique,
 namespace text not null references asvo_history.namespaces,namespace_version bigint not null check(namespace_version>0),
 content_hash text not null,source_fingerprint text not null,input_hash text not null,contract_version text not null,
 actor text not null,created_at timestamptz not null default clock_timestamp(),summary jsonb not null,review_snapshot jsonb not null,
 unique(id,namespace),unique(namespace,namespace_version)
);
create table asvo_history.reserve_members (
 batch_id text not null,namespace text not null,record_id text not null,revision_id text not null,
 entity text not null check(entity in ('inscripciones','revisiones')),scope text not null check(scope='reserva'),
 primary key(batch_id,record_id),unique(batch_id,record_id,entity),
 foreign key(batch_id,namespace) references asvo_history.reserve_batches(id,namespace),
 foreign key(record_id,namespace) references asvo_history.records(id,namespace),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(revision_id,record_id) references asvo_history.revisions(id,record_id)
);
create table asvo_history.reserve_inscripciones (
 batch_id text not null,record_id text not null,entity text not null default 'inscripciones' check(entity='inscripciones'),
 identification text not null,starts date,ends date,status text,received_at timestamptz,source_outing_ref text,
 volunteer_id uuid references public.volunteers(id) on delete restrict,
 match_status text not null check(match_status in ('exacta','sin_correspondencia')),
 assignment jsonb not null check(jsonb_typeof(assignment)='object'),
 primary key(batch_id,record_id),
 foreign key(batch_id,record_id,entity) references asvo_history.reserve_members(batch_id,record_id,entity),
 check((volunteer_id is not null)=(match_status='exacta')),
 check(starts is null or ends is null or ends>=starts)
);
create table asvo_history.reserve_revisiones (
 batch_id text not null,record_id text not null,entity text not null default 'revisiones' check(entity='revisiones'),
 subject_id text not null,field text not null,review_state text not null,
 primary key(batch_id,record_id),
 foreign key(batch_id,record_id,entity) references asvo_history.reserve_members(batch_id,record_id,entity),
 foreign key(batch_id,subject_id) references asvo_history.reserve_inscripciones(batch_id,record_id) deferrable initially deferred
);
create table asvo_history.reserve_events (
 batch_id text primary key references asvo_history.reserve_batches(id),actor text not null,
 operation text not null check(operation='stored-local-reserve'),created_at timestamptz not null default clock_timestamp()
);
create table asvo_history.document_scopes (
 record_id text primary key references asvo_history.records(id),scope text not null check(scope in ('principal','reserva'))
);
insert into asvo_history.document_scopes select distinct record_id,'principal' from asvo_history.members;
create trigger immutable_document_scope before update or delete on asvo_history.document_scopes for each row execute function asvo_history.immutable();
create function asvo_history.protect_reserve_scope() returns trigger language plpgsql as $$
declare expected text;actual text;
begin
 expected:=case when TG_TABLE_NAME='members' then 'principal' else 'reserva' end;
 insert into asvo_history.document_scopes(record_id,scope) values(NEW.record_id,expected) on conflict do nothing;
 select scope into actual from asvo_history.document_scopes where record_id=NEW.record_id;
 if actual is distinct from expected then raise exception 'DOCUMENT_SCOPE_CONFLICT' using errcode='23514';end if;
 return NEW;
end $$;
create trigger protect_reserve_scope before insert on asvo_history.members for each row execute function asvo_history.protect_reserve_scope();
create trigger protect_reserve_scope before insert on asvo_history.reserve_members for each row execute function asvo_history.protect_reserve_scope();
create function asvo_history.validate_reserve_projection() returns trigger language plpgsql as $$
declare original jsonb; source_ref text; subject_ref text;
begin
 select v.raw,r.source_ref into original,source_ref from asvo_history.reserve_members m
 join asvo_history.revisions v on v.id=m.revision_id join asvo_history.records r on r.id=m.record_id
 where m.batch_id=NEW.batch_id and m.record_id=NEW.record_id;
 if original is null then raise exception 'RESERVE_MEMBER_MISSING' using errcode='23514';end if;
 if TG_TABLE_NAME='reserve_inscripciones' then
 if NEW.identification is distinct from original->>'identificacion'
 or NEW.starts is distinct from nullif(original->>'llegada','')::date
 or NEW.ends is distinct from nullif(original->>'regreso','')::date
 or NEW.status is distinct from nullif(original->>'estado','')
 or NEW.received_at is distinct from nullif(original->>'recibida_en','')::timestamptz
 or NEW.source_outing_ref is distinct from nullif(original->>'salida_ref','')
 or not ((NEW.assignment->>'registrationRef'=source_ref and NEW.assignment->>'originId'=NEW.record_id
 and NEW.assignment->>'scope'='reserva' and NEW.assignment->>'aplicable'='false'
 and NEW.assignment->>'contextIsOriginalAssignment'='false'
 and jsonb_typeof(NEW.assignment->'targets')='array' and jsonb_array_length(NEW.assignment->'targets')<=32) is true)
 or exists(select 1 from jsonb_array_elements(NEW.assignment->'targets') t where t->'placeId' is distinct from 'null'::jsonb)
 or (NEW.volunteer_id is not null and not exists(select 1 from public.volunteers v where v.id=NEW.volunteer_id and v.identification=NEW.identification))
 then raise exception 'RESERVE_PROJECTION_DIFFERS' using errcode='23514';end if;
 else
 select r.source_ref into subject_ref from asvo_history.records r where r.id=NEW.subject_id;
 if subject_ref is distinct from original->>'registro_ref' or original->>'archivo'<>'inscripciones.csv'
 or NEW.field is distinct from original->>'campo' or NEW.review_state is distinct from original->>'estado_revision'
 then raise exception 'RESERVE_REVIEW_DIFFERS' using errcode='23514';end if;
 end if;return NEW;
end $$;
create trigger validate_reserve_projection before insert on asvo_history.reserve_inscripciones for each row execute function asvo_history.validate_reserve_projection();
create trigger validate_reserve_projection before insert on asvo_history.reserve_revisiones for each row execute function asvo_history.validate_reserve_projection();
create function asvo_history.complete_reserve_batch() returns trigger language plpgsql as $$
declare members_count int;inscriptions_count int;reviews_count int;b asvo_history.reserve_batches%rowtype;batch text;
begin
 if TG_TABLE_NAME='reserve_batches' then batch:=NEW.id;else batch:=NEW.batch_id;end if;
 select * into b from asvo_history.reserve_batches where id=batch;
 select count(*) into members_count from asvo_history.reserve_members where batch_id=batch;
 select count(*) into inscriptions_count from asvo_history.reserve_inscripciones where batch_id=batch;
 select count(*) into reviews_count from asvo_history.reserve_revisiones where batch_id=batch;
 if not ((members_count>0 and members_count=inscriptions_count+reviews_count and members_count=(b.summary->>'documents')::int
 and inscriptions_count=(b.summary->>'registrations')::int and reviews_count=(b.summary->>'reviews')::int
 and exists(select 1 from asvo_history.reserve_events where batch_id=batch and actor=b.actor)) is true)
 then raise exception 'INCOMPLETE_RESERVE_BATCH' using errcode='23514';end if;return NEW;
end $$;
create constraint trigger complete_reserve_batch after insert on asvo_history.reserve_batches deferrable initially deferred for each row execute function asvo_history.complete_reserve_batch();
do $$declare t text;begin
 foreach t in array array['reserve_members','reserve_inscripciones','reserve_revisiones','reserve_events'] loop
 execute format('create constraint trigger complete_reserve_batch after insert on asvo_history.%I deferrable initially deferred for each row execute function asvo_history.complete_reserve_batch()',t);
 end loop;
end $$;
do $$declare t text;begin
 foreach t in array array['reserve_batches','reserve_members','reserve_inscripciones','reserve_revisiones','reserve_events'] loop
 execute format('create trigger immutable_archive before update or delete on asvo_history.%I for each row execute function asvo_history.immutable()',t);
 end loop;
end $$;
