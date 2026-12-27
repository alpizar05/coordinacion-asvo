-- Private catalogue derivatives and durable references. No uploads, seeds or historical backfill.
create table place_photos (
 id uuid primary key default gen_random_uuid(),place_id uuid not null references places(id) on delete restrict,
 position smallint check(position between 1 and 6),version bigint not null default 1 check(version>0),
 alt text not null check(char_length(btrim(alt)) between 1 and 240),credit text not null check(char_length(credit)<=150),
 authorized boolean not null check(authorized),authorized_by text not null,authorized_at timestamptz not null default clock_timestamp(),
 original_item text,original_drive text,thumbnail bytea not null,display_image bytea not null,
 source_place_photo uuid references place_photos(id) on delete restrict,place_photo_snapshot jsonb,
 unique(place_id,position) deferrable initially deferred,
 check((source_place_photo is null and place_photo_snapshot is null) or
 ((source_place_photo is not null and jsonb_typeof(place_photo_snapshot)='object' and place_photo_snapshot->>'photoId'=source_place_photo::text) is true))
);
create index place_photos_original on place_photos(original_drive,original_item);
alter table outing_photos add column source_place_photo uuid references place_photos(id) on delete restrict,add column place_photo_snapshot jsonb,
 add constraint outing_place_photo_pair check((source_place_photo is null and place_photo_snapshot is null) or
 ((source_place_photo is not null and jsonb_typeof(place_photo_snapshot)='object' and place_photo_snapshot->>'photoId'=source_place_photo::text) is true));
alter table request_outing_photos add column source_place_photo uuid references place_photos(id) on delete restrict,add column place_photo_snapshot jsonb,
 add constraint request_place_photo_pair check((source_place_photo is null and place_photo_snapshot is null) or
 ((source_place_photo is not null and jsonb_typeof(place_photo_snapshot)='object' and place_photo_snapshot->>'photoId'=source_place_photo::text) is true));
create trigger protect_place_photo_upload before insert or update of original_drive,original_item on place_photos
 for each row execute function protect_photo_upload_reference();
