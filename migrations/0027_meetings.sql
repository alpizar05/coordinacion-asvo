-- Meetings are independent from operative outings and historical archives. No backfill.
create table meetings (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(btrim(title)) between 1 and 200),
 unit text not null references units(name) on update cascade on delete restrict,
 meeting_date date not null,
 modality text not null check(modality in ('presencial','virtual','hibrida')),
 status text not null default 'programada' check(status in ('programada','realizada','cancelada')),
 place_id uuid references places(id) on delete restrict,
 place_snapshot jsonb,
 place_text text check(place_text is null or length(btrim(place_text)) between 1 and 500),
 virtual_url text,
 objective text not null default '' check(length(objective)<=10000),
 agreements text not null default '' check(length(agreements)<=10000),
 version bigint not null default 1 check(version>0),
 created_by text not null, updated_by text not null,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 creation_intent uuid not null, creation_hash text not null,
 unique(created_by,creation_intent),
 check ((place_id is null)=(place_snapshot is null)),
 check (place_snapshot is null or jsonb_typeof(place_snapshot)='array'),
 check (place_id is null or place_text is null),
 check (modality='virtual' or place_id is not null or place_text is not null),
 check (modality<>'virtual' or (place_id is null and place_text is null)),
 check (virtual_url is null or (modality<>'presencial' and length(virtual_url)<=2000 and virtual_url ~ '^https://'))
);
create index meetings_unit_date on meetings(unit,meeting_date desc,id);
create table meeting_participants (
 meeting_id uuid not null references meetings(id) on delete restrict,
 volunteer_id uuid not null references volunteers(id) on delete restrict,
 attendance text not null default 'pendiente' check(attendance in ('pendiente','presente','ausente')),
 recorded_by text not null, recorded_at timestamptz not null default clock_timestamp(),
 primary key(meeting_id,volunteer_id)
);
create index meeting_participants_person on meeting_participants(volunteer_id,meeting_id);
create table meeting_changes (
 id bigint generated always as identity primary key,
 meeting_id uuid not null references meetings(id) on delete restrict,
 actor text not null, operation text not null,
 before_version bigint, after_version bigint not null,
 reason text, changes jsonb not null,
 happened_at timestamptz not null default clock_timestamp()
);
