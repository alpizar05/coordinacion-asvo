-- Optional approved associations only. Existing text and historical rows are untouched.
alter table requests add column place_id uuid references places(id) on delete restrict,
 add column place_snapshot jsonb;
alter table outings add column place_id uuid references places(id) on delete restrict,
 add column place_snapshot jsonb;
alter table requests add constraint request_place_pair check ((
 (place_id is null and place_snapshot is null) or
 (place_id is not null and place_snapshot is not null and jsonb_typeof(place_snapshot)='object'
 and place_snapshot->>'format'='1' and place_snapshot->>'placeId'=place_id::text
 and jsonb_typeof(place_snapshot->'path')='array' and jsonb_typeof(place_snapshot->'label')='string')) is true);
alter table outings add constraint outing_place_pair check ((
 (place_id is null and place_snapshot is null) or
 (place_id is not null and place_snapshot is not null and jsonb_typeof(place_snapshot)='object'
 and place_snapshot->>'format'='1' and place_snapshot->>'placeId'=place_id::text
 and jsonb_typeof(place_snapshot->'path')='array' and jsonb_typeof(place_snapshot->'label')='string')) is true);
create index requests_place_idx on requests(place_id) where place_id is not null;
create index outings_place_idx on outings(place_id) where place_id is not null;
