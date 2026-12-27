-- Approved per-field copies only; no catalogue backfill or mutation of existing text.
alter table requests add column place_information jsonb not null default '{}'::jsonb,
 add constraint request_place_information_object check (jsonb_typeof(place_information)='object');
alter table outings add column place_information jsonb not null default '{}'::jsonb,
 add constraint outing_place_information_object check (jsonb_typeof(place_information)='object');
