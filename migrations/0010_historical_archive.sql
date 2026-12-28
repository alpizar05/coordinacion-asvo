-- Archival storage only. No imports, seeds, operational changes or external effects.
create schema asvo_history;
revoke all on schema asvo_history from public;
create table asvo_history.namespaces (name text primary key,version bigint not null default 0 check(version>=0));
create table asvo_history.batches (
 id text primary key check(id ~ '^[a-f0-9]{64}$'),review_hash text not null unique,namespace text not null references asvo_history.namespaces,
 namespace_version bigint not null check(namespace_version>0),content_hash text not null,
 package_hash text not null,contract_version text not null,profile_version text not null,actor text not null,created_at timestamptz not null default clock_timestamp(),
 reserve_summary jsonb not null,source_review jsonb not null check(jsonb_typeof(source_review)='object'),place_annex jsonb not null,review_snapshot jsonb not null check(jsonb_typeof(review_snapshot)='object'),
 unique(namespace,namespace_version),unique(id,namespace)
);
create table asvo_history.records (
 id text primary key check(id ~ '^[a-f0-9]{64}$'),namespace text not null references asvo_history.namespaces,
 entity text not null check(entity in ('convocatorias','salidas','inscripciones','informes','revisiones')),
 source_ref text not null,unique(namespace,entity,source_ref),unique(id,entity),unique(id,namespace)
);
create table asvo_history.revisions (
 id text primary key check(id ~ '^[a-f0-9]{64}$'),record_id text not null references asvo_history.records,transformer_version text not null,
 raw jsonb not null check(jsonb_typeof(raw)='object'),fields jsonb not null check(jsonb_typeof(fields)='object'),
 unique(id,record_id)
);
create table asvo_history.members (
 batch_id text not null,namespace text not null,record_id text not null,revision_id text not null,entity text not null,
 scope text not null default 'principal' check(scope='principal'),primary key(batch_id,record_id),unique(batch_id,record_id,entity),
 foreign key(batch_id,namespace) references asvo_history.batches(id,namespace),
 foreign key(record_id,namespace) references asvo_history.records(id,namespace),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(revision_id,record_id) references asvo_history.revisions(id,record_id)
);
create table asvo_history.convocatorias (
 batch_id text not null,record_id text not null,entity text not null default 'convocatorias' check(entity='convocatorias'),
 primary key(batch_id,record_id),foreign key(batch_id,record_id,entity) references asvo_history.members(batch_id,record_id,entity)
);
create table asvo_history.salidas (
 batch_id text not null,record_id text not null,entity text not null default 'salidas' check(entity='salidas'),
 convocatoria_id text not null,starts date not null,ends date not null check(ends>=starts),
 capacity int check(capacity>0),flexible boolean,status text,visibility text,
 primary key(batch_id,record_id),
 foreign key(batch_id,record_id,entity) references asvo_history.members(batch_id,record_id,entity),
 foreign key(batch_id,convocatoria_id) references asvo_history.convocatorias(batch_id,record_id) deferrable initially deferred
);
create table asvo_history.inscripciones (
 batch_id text not null,record_id text not null,entity text not null default 'inscripciones' check(entity='inscripciones'),
 salida_id text not null,identification text not null check(identification ~ '^[0-9]+$'),
 starts date not null,ends date not null check(ends>=starts),status text,received_at timestamptz,
 primary key(batch_id,record_id),unique(batch_id,record_id,salida_id,identification),unique(batch_id,record_id,identification),
 foreign key(batch_id,record_id,entity) references asvo_history.members(batch_id,record_id,entity),
 foreign key(batch_id,salida_id) references asvo_history.salidas(batch_id,record_id) deferrable initially deferred
);
create table asvo_history.informes (
 batch_id text not null,record_id text not null,entity text not null default 'informes' check(entity='informes'),
 salida_id text not null,lead_registration_id text not null,lead_identification text not null,
 status text,starts date,ends date,check(ends is null or starts is null or ends>=starts),
 primary key(batch_id,record_id),
 foreign key(batch_id,record_id,entity) references asvo_history.members(batch_id,record_id,entity),
 foreign key(batch_id,salida_id) references asvo_history.salidas(batch_id,record_id) deferrable initially deferred,
 foreign key(batch_id,lead_registration_id,salida_id,lead_identification)
 references asvo_history.inscripciones(batch_id,record_id,salida_id,identification) deferrable initially deferred
);
create table asvo_history.revisiones (
 batch_id text not null,record_id text not null,entity text not null default 'revisiones' check(entity='revisiones'),
 subject_id text not null,subject_entity text not null,field text not null,review_state text not null,classification text,
 primary key(batch_id,record_id),
 foreign key(batch_id,record_id,entity) references asvo_history.members(batch_id,record_id,entity),
 foreign key(batch_id,subject_id,subject_entity) references asvo_history.members(batch_id,record_id,entity) deferrable initially deferred
);
create table asvo_history.person_matches (
 batch_id text not null,registration_id text not null,identification text not null,
 volunteer_id uuid not null references public.volunteers(id) on delete restrict,
 primary key(batch_id,registration_id),
 foreign key(batch_id,registration_id,identification) references asvo_history.inscripciones(batch_id,record_id,identification)
);
create table asvo_history.place_matches (
 batch_id text not null,record_id text not null,field text not null,correspondence_ref text not null,
 place_id uuid not null references public.places(id) on delete restrict,snapshot jsonb not null,
 primary key(batch_id,record_id,field),unique(batch_id,correspondence_ref),
 foreign key(batch_id,record_id) references asvo_history.members(batch_id,record_id),
 check((jsonb_typeof(snapshot)='object' and snapshot->>'placeId'=place_id::text and (snapshot->>'version') ~ '^[1-9][0-9]*$' and jsonb_typeof(snapshot->'path')='array' and jsonb_array_length(snapshot->'path')>0) is true)
);
create table asvo_history.events (
 batch_id text primary key references asvo_history.batches,actor text not null,
 operation text not null check(operation='stored-local-archive'),created_at timestamptz not null default clock_timestamp()
);
-- All document tables are append-only; revisions never follow a live master record.
create function asvo_history.immutable() returns trigger language plpgsql as $$
begin raise exception 'ARCHIVE_IMMUTABLE' using errcode='23514'; end $$;
do $$ declare t text; begin
 foreach t in array array['batches','records','revisions','members','convocatorias','salidas','inscripciones','informes','revisiones','person_matches','place_matches','events'] loop
 execute format('create trigger immutable_archive before update or delete on asvo_history.%I for each row execute function asvo_history.immutable()',t);
 end loop;
end $$;
-- Projections are immutable relational indexes of the approved fields, not independent editable values.
create function asvo_history.verify_projection() returns trigger language plpgsql as $$
declare f jsonb;r jsonb;expected text; begin
 select v.fields,v.raw into strict f,r from asvo_history.members m join asvo_history.revisions v on v.id=m.revision_id
 where m.batch_id=new.batch_id and m.record_id=new.record_id;
 if tg_table_name='salidas' then
  if new.starts::text is distinct from f->'inicio'->>'value' or new.ends::text is distinct from f->'fin'->>'value'
   or new.capacity is distinct from (f->'cupo'->>'value')::int or new.flexible is distinct from (f->'fechas_flexibles'->>'value')::boolean
   or new.status is distinct from f->'estado'->>'value' or new.visibility is distinct from f->'visibilidad'->>'value' then raise exception 'ARCHIVE_PROJECTION_MISMATCH' using errcode='23514';end if;
  select source_ref into expected from asvo_history.records where id=new.convocatoria_id and entity='convocatorias';
  if expected is distinct from r->>'convocatoria_ref' then raise exception 'ARCHIVE_PARENT_MISMATCH' using errcode='23514';end if;
 elsif tg_table_name='inscripciones' then
  if new.identification is distinct from r->>'identificacion' or new.starts::text is distinct from f->'llegada'->>'value'
   or new.ends::text is distinct from f->'regreso'->>'value' or new.status is distinct from f->'estado'->>'value'
   or new.received_at is distinct from (f->'recibida_en'->>'value')::timestamptz then raise exception 'ARCHIVE_PROJECTION_MISMATCH' using errcode='23514';end if;
  select source_ref into expected from asvo_history.records where id=new.salida_id and entity='salidas';
  if expected is distinct from r->>'salida_ref' then raise exception 'ARCHIVE_PARENT_MISMATCH' using errcode='23514';end if;
 elsif tg_table_name='informes' then
  if new.lead_identification is distinct from r->>'responsable_identificacion' or new.status is distinct from f->'estado'->>'value'
   or new.starts is distinct from (f->'inicio_real'->>'value')::date or new.ends is distinct from (f->'fin_real'->>'value')::date then raise exception 'ARCHIVE_PROJECTION_MISMATCH' using errcode='23514';end if;
  select source_ref into expected from asvo_history.records where id=new.lead_registration_id and entity='inscripciones';
  if expected is distinct from r->>'responsable_inscripcion_ref' then raise exception 'ARCHIVE_LEAD_MISMATCH' using errcode='23514';end if;
  select source_ref into expected from asvo_history.records where id=new.salida_id and entity='salidas';
  if expected is distinct from r->>'salida_ref' then raise exception 'ARCHIVE_PARENT_MISMATCH' using errcode='23514';end if;
 elsif tg_table_name='revisiones' then
  select source_ref into expected from asvo_history.records where id=new.subject_id and entity=new.subject_entity;
  if expected is distinct from r->>'registro_ref' or new.subject_entity||'.csv' is distinct from r->>'archivo'
   or new.field is distinct from r->>'campo' or new.review_state is distinct from r->>'estado_revision' then raise exception 'ARCHIVE_REVIEW_MISMATCH' using errcode='23514';end if;
 end if;return new;
end $$;
do $$ declare t text; begin foreach t in array array['salidas','inscripciones','informes','revisiones'] loop
 execute format('create trigger verify_archive_projection before insert on asvo_history.%I for each row execute function asvo_history.verify_projection()',t);
end loop;end $$;
create function asvo_history.verify_person() returns trigger language plpgsql as $$
declare actual text;begin
 select identification into strict actual from public.volunteers where id=new.volunteer_id for share;
 if actual is distinct from new.identification then raise exception 'ARCHIVE_PERSON_MISMATCH' using errcode='23514';end if;return new;
end $$;
create trigger verify_archive_person before insert on asvo_history.person_matches for each row execute function asvo_history.verify_person();
create function asvo_history.require_complete_member() returns trigger language plpgsql as $$
declare present boolean;begin
 case new.entity
 when 'convocatorias' then select exists(select 1 from asvo_history.convocatorias where batch_id=new.batch_id and record_id=new.record_id) into present;
 when 'salidas' then select exists(select 1 from asvo_history.salidas where batch_id=new.batch_id and record_id=new.record_id) into present;
 when 'inscripciones' then select exists(select 1 from asvo_history.inscripciones i join asvo_history.person_matches p on p.batch_id=i.batch_id and p.registration_id=i.record_id where i.batch_id=new.batch_id and i.record_id=new.record_id) into present;
 when 'informes' then select exists(select 1 from asvo_history.informes where batch_id=new.batch_id and record_id=new.record_id) into present;
 when 'revisiones' then select exists(select 1 from asvo_history.revisiones where batch_id=new.batch_id and record_id=new.record_id) into present;
 else present:=false;end case;
 if not present then raise exception 'ARCHIVE_MEMBER_INCOMPLETE' using errcode='23514';end if;return new;
end $$;
create constraint trigger archive_member_complete after insert on asvo_history.members deferrable initially deferred
 for each row execute function asvo_history.require_complete_member();
revoke all on all tables in schema asvo_history from public;
revoke all on all functions in schema asvo_history from public;
