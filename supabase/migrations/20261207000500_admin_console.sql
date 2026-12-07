-- Admin console: read-only numbers and member details for people with the 'admin' role.
-- Every function checks the role itself, so the data is safe even if the page's URL leaks.
-- Message, post and comment *contents* are never returned: only counts.

create function public.assert_admin()
returns void language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null or not public.has_role('admin') then
    raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001';
  end if;
end;
$$;

-- When each member was last seen: their last sign-in or the last time their session refreshed.
create function public.admin_last_seen()
returns table (user_id uuid, last_seen timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.assert_admin();
  return query
    select u.id, greatest(u.last_sign_in_at, (select max(s.updated_at) from auth.sessions s where s.user_id = u.id))
      from auth.users u;
end;
$$;

-- Everything members have done, one row per action, for usage counts and daily activity.
create function public.admin_activity()
returns table (feature text, user_id uuid, at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.assert_admin();
  return query
              select 'plans_created'::text, p.host_id, p.created_at from public.plans p
    union all select 'plan_requests', m.user_id, m.created_at from public.plan_members m
                join public.plans p on p.id = m.plan_id where m.user_id <> p.host_id
    union all select 'plan_chat', pm.sender_id, pm.created_at from public.plan_messages pm
    union all select 'connection_requests', c.sender_id, c.created_at from public.connection_requests c
    union all select 'connections_made', mt.user_a, mt.created_at from public.matches mt
    union all select case msg.kind when 'image' then 'chat_photos' when 'location' then 'chat_places' else 'chat_messages' end,
                     msg.sender_id, msg.created_at from public.messages msg
    union all select 'community_joins', cm.user_id, cm.joined_at from public.community_members cm
    union all select 'community_posts', cp.author_id, cp.created_at from public.community_posts cp
    union all select 'comments', co.author_id, co.created_at from public.comments co
    union all select 'reactions', r.user_id, r.created_at from public.reactions r
    union all select 'poll_votes', v.user_id, v.created_at from public.poll_votes v
    union all select 'event_rsvps', e.user_id, e.created_at from public.event_participants e
    union all select 'radar_searches', d.user_id, d.created_at from public.discovery_requests d
    union all select 'photos_uploaded', ph.user_id, ph.created_at from public.profile_photos ph
    union all select 'interests_added', ui.user_id, ui.created_at from public.user_interests ui
    union all select 'blocks', b.blocker_id, b.created_at from public.blocks b
    union all select 'reports', rp.reporter_id, rp.created_at from public.reports rp;
end;
$$;

create function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  today timestamptz := date_trunc('day', now() at time zone 'Australia/Sydney') at time zone 'Australia/Sydney';
  result jsonb;
begin
  perform public.assert_admin();

  with ev as materialized (select * from public.admin_activity()),
       seen as materialized (select * from public.admin_last_seen())
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'members', (select count(*) from public.profiles),
      'onboarded', (select count(*) from public.profiles where onboarding_completed_at is not null),
      'new_today', (select count(*) from public.profiles where created_at >= today),
      'new_7d', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
      'new_30d', (select count(*) from public.profiles where created_at >= now() - interval '30 days'),
      'seen_today', (select count(*) from seen s join public.profiles p on p.id = s.user_id where s.last_seen >= today),
      'seen_7d', (select count(*) from seen s join public.profiles p on p.id = s.user_id where s.last_seen >= now() - interval '7 days'),
      'seen_30d', (select count(*) from seen s join public.profiles p on p.id = s.user_id where s.last_seen >= now() - interval '30 days'),
      'active_7d', (select count(distinct user_id) from ev where at >= now() - interval '7 days'),
      'restricted', (select count(*) from public.profiles where account_status <> 'active'),
      'open_reports', (select count(*) from public.reports where status in ('open', 'reviewing')),
      'with_photo', (select count(distinct user_id) from public.profile_photos),
      'with_avatar', (select count(*) from public.profiles where avatar is not null),
      'communities', (select count(*) from public.communities),
      'upcoming_plans', (select count(*) from public.plans where starts_at > now() and cancelled_at is null)
    ),
    -- Last 30 days in Sydney time: new members and members who did something.
    'days', (
      select jsonb_agg(jsonb_build_object(
               'day', to_char(d, 'YYYY-MM-DD'),
               'signups', (select count(*) from public.profiles p
                            where p.created_at >= d::timestamp at time zone 'Australia/Sydney'
                              and p.created_at < (d + 1)::timestamp at time zone 'Australia/Sydney'),
               'active', (select count(distinct e.user_id) from ev e
                           where e.at >= d::timestamp at time zone 'Australia/Sydney'
                             and e.at < (d + 1)::timestamp at time zone 'Australia/Sydney'))
             order by d)
        from (select (now() at time zone 'Australia/Sydney')::date - k as d from generate_series(0, 29) k) days
    ),
    'features', (
      select coalesce(jsonb_agg(jsonb_build_object('key', feature, 'total', total, 'd30', d30, 'd7', d7, 'people', people)
                                order by d30 desc, total desc), '[]'::jsonb)
        from (select feature, count(*) as total,
                     count(*) filter (where at >= now() - interval '30 days') as d30,
                     count(*) filter (where at >= now() - interval '7 days') as d7,
                     count(distinct user_id) as people
                from ev group by feature) f
    ),
    'intent', (
      select coalesce(jsonb_object_agg(coalesce(intent::text, 'not set'), n), '{}'::jsonb)
        from (select pp.intent, count(*) as n from public.profiles p
                left join public.profile_preferences pp on pp.user_id = p.id group by pp.intent) i
    ),
    'gender', (
      select coalesce(jsonb_object_agg(coalesce(gender::text, 'not set'), n), '{}'::jsonb)
        from (select gender, count(*) as n from public.profiles group by gender) g
    ),
    'ages', (
      select coalesce(jsonb_object_agg(band, n), '{}'::jsonb)
        from (select case when a < 25 then '18–24' when a < 35 then '25–34' when a < 45 then '35–44' else '45+' end as band,
                     count(*) as n
                from (select public.age_in_years(date_of_birth) as a from public.profiles) ages group by 1) b
    ),
    'regions', (
      select coalesce(jsonb_agg(jsonb_build_object('name', name, 'n', n) order by n desc), '[]'::jsonb)
        from (select coalesce(r.name, 'Not set') as name, count(*) as n
                from public.profiles p
                left join public.user_location_preferences l on l.user_id = p.id
                left join public.suburbs s on s.id = l.suburb_id
                left join public.regions r on r.code = s.region_code
               group by 1) x
    ),
    'interests', (
      select coalesce(jsonb_agg(jsonb_build_object('name', name, 'n', n) order by n desc), '[]'::jsonb)
        from (select o.name, count(*) as n from public.user_interests ui
                join public.interest_options o on o.id = ui.option_id
               group by o.name order by n desc limit 12) x
    ),
    'communities_top', (
      select coalesce(jsonb_agg(jsonb_build_object('name', name, 'n', n) order by n desc), '[]'::jsonb)
        from (select c.name, count(cm.user_id) as n from public.communities c
                left join public.community_members cm on cm.community_id = c.id
               group by c.id, c.name order by n desc limit 8) x
    )
  ) into result;

  return result;
end;
$$;

create function public.admin_members(p_search text default null, p_limit integer default 50, p_offset integer default 0)
returns table (id uuid, nickname text, email text, joined_at timestamptz, last_seen timestamptz, onboarded boolean,
               status text, intent text, area text, age integer, gender text, interests integer, photos integer,
               connections integer, plans integer, messages integer, is_admin boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public.assert_admin();
  return query
    with seen as (select * from public.admin_last_seen()),
    base as (
      select p.*, u.email::text as email_text
        from public.profiles p join auth.users u on u.id = p.id
       where q is null or p.nickname::text ilike '%' || q || '%' or u.email ilike '%' || q || '%'
    )
    select b.id, b.nickname::text, b.email_text, b.created_at, s.last_seen,
           b.onboarding_completed_at is not null, b.account_status::text,
           pp.intent::text,
           sb.name,
           public.age_in_years(b.date_of_birth),
           b.gender::text,
           (select count(*)::int from public.user_interests ui where ui.user_id = b.id),
           (select count(*)::int from public.profile_photos ph where ph.user_id = b.id),
           (select count(*)::int from public.matches m where (m.user_a = b.id or m.user_b = b.id) and m.ended_at is null),
           (select count(*)::int from public.plans pl where pl.host_id = b.id),
           (select count(*)::int from public.messages ms where ms.sender_id = b.id),
           exists (select 1 from public.user_roles ur where ur.user_id = b.id and ur.role = 'admin'),
           count(*) over ()
      from base b
      left join seen s on s.user_id = b.id
      left join public.profile_preferences pp on pp.user_id = b.id
      left join public.user_location_preferences l on l.user_id = b.id
      left join public.suburbs sb on sb.id = l.suburb_id
     order by b.created_at desc
     limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create function public.admin_reports()
returns table (id uuid, created_at timestamptz, status text, reason text, target_type text, details text,
               reporter text, reported text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.assert_admin();
  return query
    select r.id, r.created_at, r.status::text, r.reason, r.target_type, r.details,
           rp.nickname::text, tp.nickname::text
      from public.reports r
      left join public.profiles rp on rp.id = r.reporter_id
      left join public.profiles tp on tp.id = r.target_user_id
     order by (r.status in ('open', 'reviewing')) desc, r.created_at desc
     limit 50;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array['admin_last_seen()', 'admin_activity()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['assert_admin()', 'admin_overview()', 'admin_members(text, integer, integer)', 'admin_reports()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
