-- Additive: no existing identities, phones, dates, policies or verification are rewritten.
alter table volunteers add column additional_phones text[] not null default '{}';
alter table volunteers add column policy_declaration text;
alter table volunteers add column import_metadata jsonb not null default '{}';
alter table policies add column reported_status text;
create table registry_import_batches (
 id uuid primary key default gen_random_uuid(), fingerprint text unique not null,
 actor text not null, kind text not null check(kind in ('volunteers','policies')),
 file_hash text not null, created_at timestamptz not null default clock_timestamp()
);
create table registry_import_changes (
 id bigint generated always as identity primary key,
 batch_id uuid not null references registry_import_batches,
 volunteer_id uuid not null references volunteers,
 row_key text not null, field text not null, old_value jsonb not null, new_value jsonb not null,
 source text not null, unique(batch_id,volunteer_id,row_key,field)
);
