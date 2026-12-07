-- Postcode search for the suburb picker. Postcodes come from ABS ASGS 2021 Postal Areas (POA),
-- matched spatially to suburbs, so a suburb that spans two postcodes is found by either.

alter table public.suburbs add column postcodes text[] not null default '{}';
create index suburbs_postcodes_idx on public.suburbs using gin (postcodes);

-- Admin import (service role only). A suburb gets a postcode when its centroid falls inside the
-- postal area, or when at least a quarter of the suburb's area overlaps it.
create function public.import_postcodes(features jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  f jsonb;
  code text;
  g extensions.geometry;
  n integer := 0;
  touched integer;
begin
  for f in select * from jsonb_array_elements(features) loop
    code := f -> 'properties' ->> 'poa_code_2021';
    if code !~ '^[0-9]{4}$' or f -> 'geometry' is null or f -> 'geometry' = 'null'::jsonb then continue; end if;
    g := extensions.st_makevalid(extensions.st_setsrid(extensions.st_geomfromgeojson((f -> 'geometry')::text), 4326));
    update public.suburbs s
       set postcodes = (select array_agg(distinct p order by p) from unnest(s.postcodes || code) p)
     where s.boundary is not null
       and not (code = any (s.postcodes))
       and extensions.st_intersects(s.boundary::extensions.geometry, g)
       and (extensions.st_intersects(s.centroid::extensions.geometry, g)
            or extensions.st_area(extensions.st_intersection(extensions.st_makevalid(s.boundary::extensions.geometry), g)::extensions.geography)
               >= 0.25 * extensions.st_area(s.boundary));
    get diagnostics touched = row_count;
    n := n + touched;
  end loop;
  return n;
end;
$$;
revoke execute on function public.import_postcodes(jsonb) from public, anon, authenticated;
