-- Places catalogue only. No seeds, provider operations or historic-data transformations.
create table places (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(btrim(name)) between 1 and 240),
 kind text not null check(kind in ('conservation_area','protected_area','sector','station_project','education_site','community_site','other')),
 parent_id uuid references places(id) on delete restrict,
 active boolean not null,
 version bigint not null default 1 check(version > 0),
 fields jsonb not null check(jsonb_typeof(fields)='object'),
 created_by text not null,
 creation_intent_id uuid not null,
 creation_payload_hash text not null check(creation_payload_hash ~ '^[a-f0-9]{64}$'),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 check(parent_id is distinct from id),
 unique(created_by,creation_intent_id)
);
create index places_parent on places(parent_id);
create index places_catalog_order on places(lower(name),id);
create table place_changes (
 id bigint generated always as identity primary key,
 place_id uuid not null references places(id) on delete restrict,
 actor text not null,
 operation text not null check(operation in ('create','update','move','activate','deactivate')),
 before_version bigint,
 after_version bigint not null check(after_version > 0),
 changes jsonb not null check(jsonb_typeof(changes)='object'),
 happened_at timestamptz not null default clock_timestamp(),
 check(before_version is null or after_version=before_version+1)
);
create index place_changes_history on place_changes(place_id,id);
-- Indirect cycles are serialized/rechecked by the cooperating catalogue services.
-- No delete route or cascading updates to descendants, outings, units or registrations.
