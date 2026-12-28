-- Snapshot JSON remains the approved source. These FK indexes are derived, never a second editor.
create table outings_place_destinations (
 owner_id uuid not null references outings(id) on delete cascade,
 place_id uuid not null references places(id) on delete restrict,
 position integer not null check(position between 0 and 31), snapshot jsonb not null,
 primary key(owner_id,place_id),unique(owner_id,position)
);
create table requests_place_destinations (
 owner_id uuid not null references requests(id) on delete cascade,
 place_id uuid not null references places(id) on delete restrict,
 position integer not null check(position between 0 and 31), snapshot jsonb not null,
 primary key(owner_id,place_id),unique(owner_id,position)
);
create index outings_destination_place_idx on outings_place_destinations(place_id);
create index requests_destination_place_idx on requests_place_destinations(place_id);
create function sync_place_destinations() returns trigger language plpgsql as $$
declare item jsonb; nodes jsonb; ordinal integer:=0; relation_name text:=TG_TABLE_NAME||'_place_destinations';
begin
 execute format('delete from %I where owner_id=$1',relation_name) using NEW.id;
 if NEW.place_snapshot is null then return NEW; end if;
 if NEW.place_snapshot ? 'destinations' and jsonb_typeof(NEW.place_snapshot->'destinations')<>'array' then
 raise exception 'INVALID_PLACE_DESTINATIONS' using errcode='23514'; end if;
 nodes:=jsonb_build_array(NEW.place_snapshot-'destinations')||coalesce(NEW.place_snapshot->'destinations','[]'::jsonb);
 if jsonb_array_length(nodes)>32 then raise exception 'TOO_MANY_PLACE_DESTINATIONS' using errcode='23514'; end if;
 for item in select value from jsonb_array_elements(nodes) loop
 if not ((jsonb_typeof(item)='object' and item->>'format'='1' and not (item ? 'destinations')
 and (item->>'version') ~ '^[1-9][0-9]*$' and length(item->>'name')>0 and length(item->>'label') between 1 and 240
 and jsonb_typeof(item->'path')='array' and jsonb_array_length(item->'path')>0
 and item->'path'->-1->>'id'=item->>'placeId'
 and item->'path'->-1->>'version'=item->>'version'
 and item->'fields'->'location'->>'sourceId'=item->>'placeId'
 and item->'fields'->'location'->>'sourceVersion'=item->>'version'
 and item->'fields'->'location'->>'value'=item->>'label') is true) then
 raise exception 'INVALID_PLACE_DESTINATION_SNAPSHOT' using errcode='23514'; end if;
 execute format('insert into %I(owner_id,place_id,position,snapshot) values($1,$2,$3,$4)',relation_name)
 using NEW.id,(item->>'placeId')::uuid,ordinal,item;
 ordinal:=ordinal+1;
 end loop;
 return NEW;
end $$;
-- Existing single-destination rows keep their exact snapshot and parent row, including edit versions.
insert into outings_place_destinations(owner_id,place_id,position,snapshot)
 select o.id,(d.snapshot->>'placeId')::uuid,(d.n-1)::int,d.snapshot from outings o cross join lateral
 jsonb_array_elements(jsonb_build_array(o.place_snapshot-'destinations')||coalesce(o.place_snapshot->'destinations','[]'::jsonb)) with ordinality d(snapshot,n) where o.place_id is not null;
insert into requests_place_destinations(owner_id,place_id,position,snapshot)
 select r.id,(d.snapshot->>'placeId')::uuid,(d.n-1)::int,d.snapshot from requests r cross join lateral
 jsonb_array_elements(jsonb_build_array(r.place_snapshot-'destinations')||coalesce(r.place_snapshot->'destinations','[]'::jsonb)) with ordinality d(snapshot,n) where r.place_id is not null;
create trigger sync_outing_place_destinations after insert or update of place_snapshot,place_id on outings
 for each row execute function sync_place_destinations();
create trigger sync_request_place_destinations after insert or update of place_snapshot,place_id on requests
 for each row execute function sync_place_destinations();
create function protect_derived_place_destinations() returns trigger language plpgsql as $$
begin
 if pg_trigger_depth()<2 then raise exception 'DERIVED_PLACE_DESTINATIONS_ONLY' using errcode='23514'; end if;
 if TG_OP='DELETE' then return OLD; end if;return NEW;
end $$;
create trigger derived_outing_place_destinations before insert or update or delete on outings_place_destinations
 for each row execute function protect_derived_place_destinations();
create trigger derived_request_place_destinations before insert or update or delete on requests_place_destinations
 for each row execute function protect_derived_place_destinations();
-- Multiple terminal matches for one documentary field; immutable archive and original literals stay intact.
alter table asvo_history.place_matches drop constraint place_matches_pkey,
 drop constraint place_matches_batch_id_correspondence_ref_key,
 add primary key(batch_id,record_id,field,place_id),
 add unique(batch_id,correspondence_ref,place_id);
