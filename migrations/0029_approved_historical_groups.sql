-- Explicit approved grouping, independent of immutable imports and operative planning.
create table asvo_history.activity_group_runs (
 key text primary key,plan_hash text not null check(plan_hash ~ '^[a-f0-9]{64}$'),
 actor text not null,reason text not null,receipt jsonb not null,created_at timestamptz not null default clock_timestamp()
);
create table asvo_history.activity_groups (
 id text primary key check(id ~ '^[a-f0-9]{64}$'),
 call_id text not null unique check(call_id ~ '^[a-f0-9]{64}$'),
 run_key text not null references asvo_history.activity_group_runs(key) deferrable initially deferred,
 group_key text not null,title text not null,starts date not null,ends date not null,
 category text check(category is null or category in('curso','voluntariado')),
 places jsonb not null check(jsonb_typeof(places)='array' and jsonb_array_length(places)>0),
 actor text not null,created_at timestamptz not null default clock_timestamp(),
 unique(run_key,group_key),check(ends>=starts)
);
create table asvo_history.activity_group_members (
 record_id text primary key,entity text not null default 'inscripciones' check(entity='inscripciones'),
 revision_id text not null,source_management_version bigint not null check(source_management_version>=0),
 group_id text not null references asvo_history.activity_groups(id),
 foreign key(record_id,entity) references asvo_history.records(id,entity),
 foreign key(revision_id,record_id) references asvo_history.revisions(id,record_id)
);
create index activity_group_members_group on asvo_history.activity_group_members(group_id);
create trigger immutable_activity_group_runs before update or delete on asvo_history.activity_group_runs for each row execute function asvo_history.immutable();
create trigger immutable_activity_groups before update or delete on asvo_history.activity_groups for each row execute function asvo_history.immutable();
create trigger immutable_activity_group_members before update or delete on asvo_history.activity_group_members for each row execute function asvo_history.immutable();
