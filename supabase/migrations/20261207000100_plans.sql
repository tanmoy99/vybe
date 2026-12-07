-- VYBE Plans: activity-first meetups. Anyone posts a plan ("Jervis Bay road trip, 2 seats"),
-- others ask to join with a short note, the host picks the crew, and the crew gets a group chat.
-- Consent gates everything: nobody is in a crew, or sees who is, until the host accepts them.

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('road_trip', 'hike', 'gaming', 'food', 'cinema', 'night_out', 'sport', 'chill', 'other')),
  title text not null check (char_length(title) between 3 and 80),
  pitch text check (char_length(pitch) <= 600),
  -- A broad area only ("Inner West", "Online"). Exact meeting points go in the crew chat.
  area_label text not null check (char_length(area_label) between 2 and 60),
  starts_at timestamptz not null,
  -- Total people including the host.
  crew_size integer not null check (crew_size between 2 and 20),
  tags text[] not null default '{}' check (cardinality(tags) <= 5),
  community_id uuid references public.communities (id) on delete set null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create index plans_upcoming_idx on public.plans (starts_at) where cancelled_at is null;
create index plans_host_idx on public.plans (host_id, created_at desc);

create table public.plan_members (
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('requested', 'in', 'declined', 'left')),
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (plan_id, user_id)
);
create index plan_members_user_idx on public.plan_members (user_id, status);

create table public.plan_messages (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  hidden_at timestamptz
);
create index plan_messages_plan_idx on public.plan_messages (plan_id, created_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create function public.is_plan_crew(p_plan uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plan_members where plan_id = p_plan and user_id = uid and status = 'in');
$$;

create function public.am_i_plan_crew(p_plan uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_plan_crew(p_plan, (select auth.uid()));
$$;

create function public.plan_crew_count(p_plan uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.plan_members where plan_id = p_plan and status = 'in';
$$;

-- ---------------------------------------------------------------------------
-- Hosting
-- ---------------------------------------------------------------------------
create function public.create_plan(p_kind text, p_title text, p_pitch text, p_area text, p_starts timestamptz,
                                   p_crew_size integer, p_tags text[] default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  clean_tags text[];
  pid uuid;
begin
  if not public.is_active_member_account(v) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  if p_starts < now() + interval '1 hour' or p_starts > now() + interval '90 days' then
    raise exception 'VYBE_PLAN_TIME' using errcode = 'P0001';
  end if;
  if (select count(*) from public.plans where host_id = v and created_at > now() - interval '1 day') >= 5 then
    raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(distinct lower(btrim(t))), '{}') into clean_tags
    from unnest(coalesce(p_tags, '{}')) t
   where char_length(btrim(t)) between 1 and 24;
  if cardinality(clean_tags) > 5 then raise exception 'VYBE_TOO_MANY_TAGS' using errcode = 'P0001'; end if;

  insert into public.plans (host_id, kind, title, pitch, area_label, starts_at, crew_size, tags)
  values (v, p_kind, btrim(p_title), nullif(btrim(p_pitch), ''), btrim(p_area), p_starts, p_crew_size, clean_tags)
  returning id into pid;
  insert into public.plan_members (plan_id, user_id, status, responded_at) values (pid, v, 'in', now());
  return pid;
end;
$$;

create function public.cancel_plan(p_plan uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.plans;
  m record;
begin
  select * into p from public.plans where id = p_plan;
  if p.id is null or p.host_id <> (select auth.uid()) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  if p.cancelled_at is not null then return; end if;
  update public.plans set cancelled_at = now() where id = p_plan;
  for m in select user_id from public.plan_members where plan_id = p_plan and status in ('in', 'requested') and user_id <> p.host_id loop
    perform public.notify(m.user_id, 'plan', 'A plan was cancelled', p.title, '/plans/' || p_plan);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Joining
-- ---------------------------------------------------------------------------
create function public.request_to_join_plan(p_plan uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  p public.plans;
  existing text;
begin
  if not public.is_active_member_account(v) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  select * into p from public.plans where id = p_plan and cancelled_at is null and starts_at > now();
  -- Blocked pairs see "not found", never "you're blocked".
  if p.id is null or public.is_blocked_pair(v, p.host_id) then raise exception 'VYBE_NOT_FOUND' using errcode = 'P0001'; end if;
  if p.host_id = v then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  if p_note is not null and char_length(p_note) > 200 then raise exception 'VYBE_NOTE_TOO_LONG' using errcode = 'P0001'; end if;

  select status into existing from public.plan_members where plan_id = p_plan and user_id = v;
  if existing in ('in', 'requested') then return; end if;
  -- A host's "no" is final for this plan, so declined people can't spam requests.
  if existing = 'declined' then raise exception 'VYBE_PLAN_DECLINED' using errcode = 'P0001'; end if;
  if public.plan_crew_count(p_plan) >= p.crew_size then raise exception 'VYBE_PLAN_FULL' using errcode = 'P0001'; end if;
  if (select count(*) from public.plan_members where user_id = v and status = 'requested'
        and created_at > now() - interval '1 day') >= 15 then
    raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
  end if;

  insert into public.plan_members (plan_id, user_id, status, note) values (p_plan, v, 'requested', nullif(btrim(p_note), ''))
  on conflict (plan_id, user_id) do update
    set status = 'requested', note = excluded.note, created_at = now(), responded_at = null;
  perform public.notify(p.host_id, 'plan', 'Someone wants in on your plan', p.title, '/plans/' || p_plan);
end;
$$;

create function public.respond_to_plan_request(p_plan uuid, p_user uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.plans;
begin
  select * into p from public.plans where id = p_plan and cancelled_at is null;
  if p.id is null or p.host_id <> (select auth.uid()) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.plan_members where plan_id = p_plan and user_id = p_user and status = 'requested') then
    raise exception 'VYBE_NOT_FOUND' using errcode = 'P0001';
  end if;

  if p_accept then
    if public.plan_crew_count(p_plan) >= p.crew_size then raise exception 'VYBE_PLAN_FULL' using errcode = 'P0001'; end if;
    -- Nobody is put in a group with someone they've blocked (or who blocked them). Who is not revealed.
    if exists (select 1 from public.plan_members m where m.plan_id = p_plan and m.status = 'in'
                and public.is_blocked_pair(m.user_id, p_user)) then
      raise exception 'VYBE_CREW_CONFLICT' using errcode = 'P0001';
    end if;
    if not public.is_active_member_account(p_user) then raise exception 'VYBE_NOT_FOUND' using errcode = 'P0001'; end if;
  end if;

  update public.plan_members set status = case when p_accept then 'in' else 'declined' end, responded_at = now()
   where plan_id = p_plan and user_id = p_user;
  if p_accept then
    perform public.notify(p_user, 'plan', 'You''re in the crew!', p.title, '/plans/' || p_plan);
  end if;
end;
$$;

-- Withdraw a request or leave a crew. Hosts cancel instead.
create function public.leave_plan(p_plan uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
begin
  if exists (select 1 from public.plans where id = p_plan and host_id = v) then
    raise exception 'VYBE_HOST_CANNOT_LEAVE' using errcode = 'P0001';
  end if;
  delete from public.plan_members where plan_id = p_plan and user_id = v and status = 'requested';
  update public.plan_members set status = 'left', responded_at = now() where plan_id = p_plan and user_id = v and status = 'in';
end;
$$;

-- ---------------------------------------------------------------------------
-- Reading. Crew identities are only visible to the crew; everyone else sees counts.
-- ---------------------------------------------------------------------------
create function public.plan_feed(p_kind text default null, p_mine boolean default false)
returns table (plan_id uuid, kind text, title text, pitch text, area_label text, starts_at timestamptz, crew_size integer,
               crew_count integer, tags text[], host_nickname text, is_host boolean, my_status text, shared_with_host integer,
               cancelled boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.kind, p.title, p.pitch, p.area_label, p.starts_at, p.crew_size,
         public.plan_crew_count(p.id), p.tags, h.nickname, p.host_id = (select auth.uid()),
         (select m.status from public.plan_members m where m.plan_id = p.id and m.user_id = (select auth.uid())),
         -- Public interests the viewer and host have in common: a reason to say yes.
         (select count(*)::int from public.user_interests a
            join public.user_interests b on b.option_id = a.option_id and b.user_id = p.host_id and b.visibility = 'public'
           where a.user_id = (select auth.uid()) and p.host_id <> (select auth.uid())),
         p.cancelled_at is not null
    from public.plans p
    join public.profiles h on h.id = p.host_id and h.account_status = 'active'
   where p.starts_at > now()
     and (p_kind is null or p.kind = p_kind)
     and not public.is_blocked_pair((select auth.uid()), p.host_id)
     and (case when p_mine
               then exists (select 1 from public.plan_members m where m.plan_id = p.id and m.user_id = (select auth.uid())
                             and m.status in ('in', 'requested'))
               else p.cancelled_at is null end)
   order by p.starts_at
   limit 100;
$$;

create function public.plan_detail(p_plan uuid)
returns table (plan_id uuid, kind text, title text, pitch text, area_label text, starts_at timestamptz, crew_size integer,
               crew_count integer, tags text[], host_nickname text, is_host boolean, my_status text, shared_with_host integer,
               cancelled boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.kind, p.title, p.pitch, p.area_label, p.starts_at, p.crew_size,
         public.plan_crew_count(p.id), p.tags, h.nickname, p.host_id = (select auth.uid()),
         (select m.status from public.plan_members m where m.plan_id = p.id and m.user_id = (select auth.uid())),
         (select count(*)::int from public.user_interests a
            join public.user_interests b on b.option_id = a.option_id and b.user_id = p.host_id and b.visibility = 'public'
           where a.user_id = (select auth.uid()) and p.host_id <> (select auth.uid())),
         p.cancelled_at is not null
    from public.plans p
    join public.profiles h on h.id = p.host_id and h.account_status = 'active'
   where p.id = p_plan
     and not public.is_blocked_pair((select auth.uid()), p.host_id)
     -- Past and cancelled plans stay visible to the people who were involved.
     and ((p.starts_at > now() - interval '1 day' and p.cancelled_at is null)
          or exists (select 1 from public.plan_members m where m.plan_id = p.id and m.user_id = (select auth.uid())));
$$;

-- Crew members see the crew; the host also sees pending requests and their notes.
create function public.plan_people(p_plan uuid)
returns table (user_id uuid, nickname text, status text, note text, is_host boolean, requested_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.user_id, pr.nickname, m.status, case when p.host_id = (select auth.uid()) then m.note end,
         m.user_id = p.host_id, m.created_at
    from public.plans p
    join public.plan_members m on m.plan_id = p.id
    join public.profiles pr on pr.id = m.user_id and pr.account_status = 'active'
   where p.id = p_plan
     and public.is_plan_crew(p_plan, (select auth.uid()))
     and (m.status = 'in' or (m.status = 'requested' and p.host_id = (select auth.uid())))
   order by m.user_id = p.host_id desc, m.status, m.created_at;
$$;

-- ---------------------------------------------------------------------------
-- Crew chat
-- ---------------------------------------------------------------------------
create function public.send_plan_message(p_plan uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  mid uuid;
begin
  if not public.is_plan_crew(p_plan, v) or not public.is_active_member_account(v)
     or exists (select 1 from public.plans where id = p_plan and cancelled_at is not null) then
    raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.plan_messages where sender_id = v and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
  end if;
  insert into public.plan_messages (plan_id, sender_id, body) values (p_plan, v, btrim(p_body)) returning id into mid;
  return mid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------
revoke all on public.plans, public.plan_members, public.plan_messages from anon, authenticated;
grant select on public.plan_messages to authenticated;

alter table public.plans enable row level security;
alter table public.plan_members enable row level security;
alter table public.plan_messages enable row level security;

-- Read directly only for realtime; writes go through send_plan_message.
create policy "Crew reads plan messages" on public.plan_messages for select to authenticated
  using ((select public.am_i_plan_crew(plan_id)) and hidden_at is null);
-- Plans and members: accessed only through the functions above.

do $$
declare
  f text;
begin
  foreach f in array array['is_plan_crew(uuid, uuid)', 'plan_crew_count(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'am_i_plan_crew(uuid)', 'create_plan(text, text, text, text, timestamptz, integer, text[])', 'cancel_plan(uuid)',
    'request_to_join_plan(uuid, text)', 'respond_to_plan_request(uuid, uuid, boolean)', 'leave_plan(uuid)',
    'plan_feed(text, boolean)', 'plan_detail(uuid)', 'plan_people(uuid)', 'send_plan_message(uuid, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.plan_messages;
  end if;
end;
$$;
