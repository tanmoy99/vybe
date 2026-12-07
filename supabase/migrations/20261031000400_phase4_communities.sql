-- VYBE Phase 4: communities, discussions, anonymous stories, polls, events and moderation.
-- Cultural membership is voluntary and open; nothing is inferred about anyone.

create type public.community_kind as enum ('cultural', 'interest', 'local');
create type public.community_role as enum ('member', 'moderator');
create type public.post_kind as enum ('discussion', 'story', 'poll');
create type public.rsvp_status as enum ('going', 'interested');

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 50),
  tagline text check (char_length(tagline) <= 120),
  description text check (char_length(description) <= 1000),
  kind public.community_kind not null,
  hue text not null default 'violet' check (hue in ('violet', 'indigo', 'blush')),
  rules text[] not null default '{}',
  interest_category_id smallint references public.interest_categories (id) on delete set null,
  is_active boolean not null default true,
  member_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.community_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
create index community_members_user_idx on public.community_members (user_id);

-- Removed from a community by moderators (can't rejoin until lifted).
create table public.community_bans (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  banned_by uuid references public.profiles (id) on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind public.post_kind not null default 'discussion',
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_by uuid references public.profiles (id) on delete set null,
  check (kind <> 'story' or is_anonymous)
);
create index community_posts_feed_idx on public.community_posts (community_id, created_at desc);
create index community_posts_author_idx on public.community_posts (author_id);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  position smallint not null
);
create index poll_options_post_idx on public.poll_options (post_id);

create table public.poll_votes (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  option_id uuid not null references public.poll_options (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_by uuid references public.profiles (id) on delete set null
);
create index comments_post_idx on public.comments (post_id, created_at);

create table public.reactions (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('heart', 'fire', 'laugh', 'hug', 'wow')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, emoji)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 3 and 100),
  description text check (char_length(description) <= 1500),
  -- A broad area only ("Inner West", "Online"). Exact venues are shared privately with attendees later.
  area_label text not null check (char_length(area_label) between 2 and 60),
  starts_at timestamptz not null,
  ends_at timestamptz,
  capacity integer check (capacity between 2 and 500),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index events_upcoming_idx on public.events (starts_at) where cancelled_at is null;

create table public.event_participants (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.rsvp_status not null default 'going',
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references public.profiles (id) on delete set null,
  action text not null check (action in ('hide_post', 'unhide_post', 'hide_comment', 'unhide_comment', 'community_ban',
                                          'community_unban', 'warn', 'suspend', 'ban', 'reinstate', 'dismiss_report',
                                          'verify', 'revoke_verification')),
  target_user_id uuid references public.profiles (id) on delete set null,
  target_type text,
  target_id text,
  report_id uuid references public.reports (id) on delete set null,
  reason text check (char_length(reason) <= 1000),
  created_at timestamptz not null default now()
);
create index moderation_actions_target_idx on public.moderation_actions (target_user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create function public.is_community_member(p_community uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.community_members where community_id = p_community and user_id = uid);
$$;

create function public.can_moderate(p_community uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role('admin') or public.has_role('moderator')
      or exists (select 1 from public.community_members
                  where community_id = p_community and user_id = (select auth.uid()) and role = 'moderator');
$$;

create function public.is_active_member_account(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and account_status = 'active' and onboarding_completed_at is not null);
$$;

create function public.sync_member_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.communities c
     set member_count = (select count(*) from public.community_members m where m.community_id = c.id)
   where c.id = coalesce(new.community_id, old.community_id);
  return null;
end;
$$;
create trigger community_members_count after insert or delete on public.community_members
  for each row execute function public.sync_member_count();

create function public.community_content_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'community_posts' then
    if (select count(*) from public.community_posts where author_id = new.author_id and created_at > now() - interval '1 hour') >= 10 then
      raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
    end if;
  else
    if (select count(*) from public.comments where author_id = new.author_id and created_at > now() - interval '1 hour') >= 60 then
      raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
    end if;
  end if;
  new.body := btrim(new.body);
  new.created_at := now();
  new.hidden_at := null;
  new.hidden_by := null;
  return new;
end;
$$;
create trigger community_posts_limits before insert on public.community_posts
  for each row execute function public.community_content_limits();
create trigger comments_limits before insert on public.comments
  for each row execute function public.community_content_limits();

-- ---------------------------------------------------------------------------
-- Membership
-- ---------------------------------------------------------------------------
create function public.join_community(p_community uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
begin
  if not public.is_active_member_account(v) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  if exists (select 1 from public.community_bans where community_id = p_community and user_id = v) then
    raise exception 'VYBE_COMMUNITY_BANNED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.communities where id = p_community and is_active) then
    raise exception 'VYBE_NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.community_members (community_id, user_id) values (p_community, v) on conflict do nothing;
end;
$$;

create function public.leave_community(p_community uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.community_members where community_id = p_community and user_id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Posting (polls are created atomically with their options)
-- ---------------------------------------------------------------------------
create function public.create_post(p_community uuid, p_kind public.post_kind, p_body text, p_anonymous boolean,
                                   p_poll_options text[] default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  pid uuid;
begin
  if not public.is_active_member_account(v) or not public.is_community_member(p_community, v) then
    raise exception 'VYBE_JOIN_FIRST' using errcode = 'P0001';
  end if;
  if p_kind = 'poll' and (p_poll_options is null or cardinality(p_poll_options) not between 2 and 6) then
    raise exception 'VYBE_POLL_OPTIONS' using errcode = 'P0001';
  end if;
  insert into public.community_posts (community_id, author_id, kind, body, is_anonymous)
  values (p_community, v, p_kind, p_body, p_anonymous or p_kind = 'story')
  returning id into pid;
  if p_kind = 'poll' then
    insert into public.poll_options (post_id, label, position)
    select pid, btrim(o), (row_number() over ())::smallint from unnest(p_poll_options) o where char_length(btrim(o)) > 0;
  end if;
  return pid;
end;
$$;

create function public.add_comment(p_post uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  p public.community_posts;
  cid uuid;
begin
  select * into p from public.community_posts where id = p_post and hidden_at is null;
  if p.id is null then raise exception 'VYBE_NOT_FOUND' using errcode = 'P0001'; end if;
  if not public.is_active_member_account(v) or not public.is_community_member(p.community_id, v) then
    raise exception 'VYBE_JOIN_FIRST' using errcode = 'P0001';
  end if;
  if public.is_blocked_pair(v, p.author_id) then raise exception 'VYBE_NOT_FOUND' using errcode = 'P0001'; end if;
  insert into public.comments (post_id, author_id, body) values (p_post, v, p_body) returning id into cid;
  if p.author_id <> v then
    perform public.notify(p.author_id, 'community', 'New comment on your post', left(btrim(p_body), 80),
      '/communities/' || (select slug from public.communities where id = p.community_id));
  end if;
  return cid;
end;
$$;

create function public.toggle_reaction(p_post uuid, p_emoji text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  p public.community_posts;
begin
  select * into p from public.community_posts where id = p_post and hidden_at is null;
  if p.id is null or not public.is_community_member(p.community_id, v) or public.is_blocked_pair(v, p.author_id) then
    raise exception 'VYBE_JOIN_FIRST' using errcode = 'P0001';
  end if;
  delete from public.reactions where post_id = p_post and user_id = v and emoji = p_emoji;
  if found then return false; end if;
  insert into public.reactions (post_id, user_id, emoji) values (p_post, v, p_emoji);
  return true;
end;
$$;

create function public.vote_poll(p_post uuid, p_option uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  c uuid;
begin
  select cp.community_id into c from public.community_posts cp
    join public.poll_options o on o.post_id = cp.id and o.id = p_option
   where cp.id = p_post and cp.kind = 'poll' and cp.hidden_at is null;
  if c is null or not public.is_community_member(c, v) then raise exception 'VYBE_JOIN_FIRST' using errcode = 'P0001'; end if;
  insert into public.poll_votes (post_id, option_id, user_id) values (p_post, p_option, v)
  on conflict (post_id, user_id) do update set option_id = excluded.option_id, created_at = now();
end;
$$;

create function public.delete_my_post(p_post uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.community_posts where id = p_post and author_id = (select auth.uid());
$$;

create function public.delete_my_comment(p_comment uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.comments where id = p_comment and author_id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Reading. Author ids are never exposed; anonymous authors are fully hidden.
-- Content from people in a block relationship with the viewer is filtered out.
-- ---------------------------------------------------------------------------
create function public.community_feed(p_community uuid, p_before timestamptz default null, p_limit integer default 20)
returns table (
  post_id uuid, kind public.post_kind, body text, author_label text, is_anonymous boolean, is_mine boolean,
  created_at timestamptz, comment_count integer, reactions jsonb, my_reactions text[], poll jsonb, my_vote uuid,
  hidden boolean
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.kind, p.body,
         case when p.is_anonymous then 'Anonymous member' else a.nickname::text end,
         p.is_anonymous,
         p.author_id = (select auth.uid()),
         p.created_at,
         (select count(*)::int from public.comments c where c.post_id = p.id and c.hidden_at is null
             and not public.is_blocked_pair((select auth.uid()), c.author_id)),
         coalesce((select jsonb_object_agg(r.emoji, r.n) from (select emoji, count(*) n from public.reactions where post_id = p.id group by emoji) r), '{}'::jsonb),
         coalesce((select array_agg(emoji) from public.reactions where post_id = p.id and user_id = (select auth.uid())), '{}'),
         case when p.kind = 'poll' then
           (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label,
                     'votes', (select count(*) from public.poll_votes pv where pv.option_id = o.id)) order by o.position)
              from public.poll_options o where o.post_id = p.id) end,
         (select pv.option_id from public.poll_votes pv where pv.post_id = p.id and pv.user_id = (select auth.uid())),
         p.hidden_at is not null
    from public.community_posts p
    join public.profiles a on a.id = p.author_id
    join public.communities cm on cm.id = p.community_id and cm.is_active
   where p.community_id = p_community
     and (p.hidden_at is null or p.author_id = (select auth.uid()) or public.can_moderate(p.community_id))
     and a.account_status = 'active'
     and not public.is_blocked_pair((select auth.uid()), p.author_id)
     and (p_before is null or p.created_at < p_before)
   order by p.created_at desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

create function public.post_comments(p_post uuid)
returns table (comment_id uuid, body text, author_label text, is_mine boolean, created_at timestamptz, hidden boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.body, a.nickname::text, c.author_id = (select auth.uid()), c.created_at, c.hidden_at is not null
    from public.comments c
    join public.profiles a on a.id = c.author_id and a.account_status = 'active'
    join public.community_posts p on p.id = c.post_id
   where c.post_id = p_post
     and (c.hidden_at is null or c.author_id = (select auth.uid()) or public.can_moderate(p.community_id))
     and not public.is_blocked_pair((select auth.uid()), c.author_id)
   order by c.created_at
   limit 200;
$$;

-- ---------------------------------------------------------------------------
-- Moderation
-- ---------------------------------------------------------------------------
create function public.moderate_content(p_type text, p_id uuid, p_hide boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  comm uuid;
  target uuid;
begin
  if p_type = 'post' then
    select community_id, author_id into comm, target from public.community_posts where id = p_id;
  elsif p_type = 'comment' then
    select p.community_id, c.author_id into comm, target
      from public.comments c join public.community_posts p on p.id = c.post_id where c.id = p_id;
  else
    raise exception 'VYBE_INVALID_TARGET' using errcode = 'P0001';
  end if;
  if comm is null or not public.can_moderate(comm) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;

  if p_type = 'post' then
    update public.community_posts set hidden_at = case when p_hide then now() end, hidden_by = case when p_hide then v end where id = p_id;
  else
    update public.comments set hidden_at = case when p_hide then now() end, hidden_by = case when p_hide then v end where id = p_id;
  end if;
  insert into public.moderation_actions (moderator_id, action, target_user_id, target_type, target_id, reason)
  values (v, (case when p_hide then 'hide_' else 'unhide_' end) || p_type, target, p_type, p_id::text, p_reason);
end;
$$;

create function public.community_ban(p_community uuid, p_user uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_moderate(p_community) then raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001'; end if;
  insert into public.community_bans (community_id, user_id, banned_by, reason)
  values (p_community, p_user, (select auth.uid()), p_reason) on conflict do nothing;
  delete from public.community_members where community_id = p_community and user_id = p_user;
  insert into public.moderation_actions (moderator_id, action, target_user_id, target_type, target_id, reason)
  values ((select auth.uid()), 'community_ban', p_user, 'community', p_community::text, p_reason);
end;
$$;

-- Reports now cover posts and comments as well as users and messages.
create or replace function public.report_content(p_target_type text, p_target_id text, p_reason text, p_details text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid := (select auth.uid());
  target_user uuid;
  snap jsonb := '{}'::jsonb;
  rid uuid;
begin
  if v is null then raise exception 'Not authenticated' using errcode = 'insufficient_privilege'; end if;
  if (select count(*) from public.reports where reporter_id = v and created_at > now() - interval '1 day') >= 15 then
    raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
  end if;

  if p_target_type = 'user' then
    target_user := p_target_id::uuid;
    select jsonb_build_object('nickname', nickname::text) into snap from public.profiles where id = target_user;
  elsif p_target_type = 'message' then
    select m.sender_id, jsonb_build_object('body', m.body, 'sent_at', m.created_at, 'conversation_id', m.conversation_id)
      into target_user, snap
      from public.messages m where m.id = p_target_id::uuid and public.is_conversation_member(m.conversation_id);
  elsif p_target_type = 'post' then
    select p.author_id, jsonb_build_object('body', p.body, 'anonymous', p.is_anonymous, 'community_id', p.community_id, 'posted_at', p.created_at)
      into target_user, snap
      from public.community_posts p where p.id = p_target_id::uuid;
  elsif p_target_type = 'comment' then
    select c.author_id, jsonb_build_object('body', c.body, 'post_id', c.post_id, 'posted_at', c.created_at)
      into target_user, snap
      from public.comments c where c.id = p_target_id::uuid;
  else
    raise exception 'VYBE_INVALID_TARGET' using errcode = 'P0001';
  end if;
  if target_user is null or target_user = v then raise exception 'VYBE_INVALID_TARGET' using errcode = 'P0001'; end if;

  insert into public.reports (reporter_id, target_user_id, target_type, target_id, reason, details, snapshot)
  values (v, target_user, p_target_type, p_target_id, p_reason, nullif(btrim(p_details), ''), snap)
  returning id into rid;
  insert into public.audit_logs (actor_id, action, target_type, target_id) values (v, 'safety.report', p_target_type, p_target_id);
  return rid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create function public.create_event(p_community uuid, p_title text, p_description text, p_area text,
                                    p_starts timestamptz, p_ends timestamptz, p_capacity integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  eid uuid;
begin
  if not public.is_active_member_account(v) or not public.is_community_member(p_community, v) then
    raise exception 'VYBE_JOIN_FIRST' using errcode = 'P0001';
  end if;
  if p_starts < now() + interval '1 hour' or p_starts > now() + interval '180 days' then
    raise exception 'VYBE_EVENT_TIME' using errcode = 'P0001';
  end if;
  if (select count(*) from public.events where created_by = v and created_at > now() - interval '1 day') >= 5 then
    raise exception 'VYBE_RATE_LIMITED' using errcode = 'P0001';
  end if;
  insert into public.events (community_id, created_by, title, description, area_label, starts_at, ends_at, capacity)
  values (p_community, v, btrim(p_title), nullif(btrim(p_description), ''), btrim(p_area), p_starts, p_ends, p_capacity)
  returning id into eid;
  insert into public.event_participants (event_id, user_id) values (eid, v);
  return eid;
end;
$$;

create function public.rsvp_event(p_event uuid, p_status public.rsvp_status)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v uuid := (select auth.uid());
  e public.events;
begin
  select * into e from public.events where id = p_event and cancelled_at is null and starts_at > now();
  if e.id is null or not public.is_community_member(e.community_id, v) then
    raise exception 'VYBE_JOIN_FIRST' using errcode = 'P0001';
  end if;
  if p_status = 'going' and e.capacity is not null
     and (select count(*) from public.event_participants where event_id = p_event and status = 'going' and user_id <> v) >= e.capacity then
    raise exception 'VYBE_EVENT_FULL' using errcode = 'P0001';
  end if;
  insert into public.event_participants (event_id, user_id, status) values (p_event, v, p_status)
  on conflict (event_id, user_id) do update set status = excluded.status;
end;
$$;

create function public.cancel_rsvp(p_event uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.event_participants where event_id = p_event and user_id = (select auth.uid());
$$;

create function public.cancel_event(p_event uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.events;
begin
  select * into e from public.events where id = p_event;
  if e.id is null or not (e.created_by = (select auth.uid()) or public.can_moderate(e.community_id)) then
    raise exception 'VYBE_NOT_ALLOWED' using errcode = 'P0001';
  end if;
  update public.events set cancelled_at = now() where id = p_event;
end;
$$;

-- Upcoming events (counts only; attendee identities are never listed).
create function public.upcoming_events(p_community uuid default null, p_mine boolean default false)
returns table (event_id uuid, community_id uuid, community_slug text, community_name text, title text, description text,
               area_label text, starts_at timestamptz, ends_at timestamptz, capacity integer, going integer,
               interested integer, my_status public.rsvp_status, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select e.id, c.id, c.slug, c.name, e.title, e.description, e.area_label, e.starts_at, e.ends_at, e.capacity,
         (select count(*)::int from public.event_participants p where p.event_id = e.id and p.status = 'going'),
         (select count(*)::int from public.event_participants p where p.event_id = e.id and p.status = 'interested'),
         (select p.status from public.event_participants p where p.event_id = e.id and p.user_id = (select auth.uid())),
         e.created_by = (select auth.uid())
    from public.events e
    join public.communities c on c.id = e.community_id and c.is_active
   where e.cancelled_at is null and e.starts_at > now()
     and (p_community is null or e.community_id = p_community)
     and (not p_mine or public.is_community_member(e.community_id, (select auth.uid())))
     and (e.created_by is null or not public.is_blocked_pair((select auth.uid()), e.created_by))
   order by e.starts_at
   limit 100;
$$;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------
revoke all on public.communities, public.community_members, public.community_bans, public.community_posts,
  public.poll_options, public.poll_votes, public.comments, public.reactions, public.events,
  public.event_participants, public.moderation_actions from anon, authenticated;

grant select on public.communities to authenticated;
grant insert, update, delete on public.communities to authenticated; -- admins only (RLS)
grant select on public.community_members to authenticated;

alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.community_bans enable row level security;
alter table public.community_posts enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.moderation_actions enable row level security;

create policy "Communities: read" on public.communities for select to authenticated
  using (is_active or (select public.has_role('admin')));
create policy "Communities: admin write" on public.communities for all to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));
create policy "Own memberships: read" on public.community_members for select to authenticated
  using (user_id = (select auth.uid()));
-- Posts, comments, votes, reactions, events: accessed only through the functions above.

do $$
declare
  f text;
begin
  foreach f in array array[
    'is_community_member(uuid, uuid)', 'is_active_member_account(uuid)', 'sync_member_count()', 'community_content_limits()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'can_moderate(uuid)', 'join_community(uuid)', 'leave_community(uuid)',
    'create_post(uuid, public.post_kind, text, boolean, text[])', 'add_comment(uuid, text)', 'toggle_reaction(uuid, text)',
    'vote_poll(uuid, uuid)', 'delete_my_post(uuid)', 'delete_my_comment(uuid)', 'community_feed(uuid, timestamptz, integer)',
    'post_comments(uuid)', 'moderate_content(text, uuid, boolean, text)', 'community_ban(uuid, uuid, text)',
    'create_event(uuid, text, text, text, timestamptz, timestamptz, integer)', 'rsvp_event(uuid, public.rsvp_status)',
    'cancel_rsvp(uuid)', 'cancel_event(uuid)', 'upcoming_events(uuid, boolean)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Seed communities (definitions only; no members or posts are fabricated)
-- ---------------------------------------------------------------------------
insert into public.communities (slug, name, tagline, description, kind, hue, rules, interest_category_id) values
  ('bengali-community', 'Bengali Community', 'Adda, addas and more adda.',
   'For Bengali speakers and Bangla culture lovers across Sydney: festivals, food, music and finding your people.',
   'cultural', 'blush', array['Everyone who respects the culture is welcome.', 'No politics-based harassment.', 'Keep it kind.'],
   (select id from public.interest_categories where slug = 'culture')),
  ('south-asian-circle', 'South Asian Circle', 'Desi in Sydney.',
   'A welcoming circle for South Asian communities and friends: language exchange, festivals, food and late-night chai.',
   'cultural', 'violet', array['Open to everyone.', 'No casteism, communalism or colourism.', 'Respect every language and faith.'], null),
  ('asian-connect', 'Asian Connect', 'Pan-Asian, pan-everything.',
   'East, Southeast and South Asian cultures in one place, from K-dramas to dumpling crawls.',
   'cultural', 'indigo', array['Open to everyone.', 'No fetishising or stereotyping.', 'Be curious, be kind.'], null),
  ('international-students', 'International Students', 'New city, new crew.',
   'Students from everywhere navigating uni, work and life in Sydney together.',
   'local', 'indigo', array['Never share someone else''s visa or personal details.', 'No paid assignment offers.', 'Look out for each other.'], null),
  ('sydney-newcomers', 'Sydney Newcomers', 'Just arrived? Start here.',
   'Tips, meetups and friendly faces for people new to Sydney.',
   'local', 'violet', array['Be welcoming.', 'No sales, rentals or job scams.', 'Meet in public places.'], null),
  ('cinema-lovers', 'Cinema Lovers', 'Subtitles welcome.',
   'Bollywood, Korean thrillers, anime, indies and everything in between. Find a cinema buddy.',
   'interest', 'violet', array['Mark spoilers clearly.', 'All tastes welcome; no gatekeeping.'],
   (select id from public.interest_categories where slug = 'cinema')),
  ('night-drive-club', 'Night Drive Club', 'Lo-fi, long roads, good company.',
   'Coastal roads, lookouts and sunrise runs. Plan group drives and share favourite routes.',
   'interest', 'blush', array['Drive safely and legally, always.', 'Never share anyone''s home location or routine.', 'Meet at public spots.'],
   (select id from public.interest_categories where slug = 'road-trips')),
  ('gaming', 'Gaming', 'Squad up.',
   'From EA FC to Valorant to cosy co-op. Find teammates and game nights.',
   'interest', 'indigo', array['No toxicity or slurs.', 'No account trading or cheats.'],
   (select id from public.interest_categories where slug = 'gaming')),
  ('food-explorers', 'Food Explorers', 'Eat your way around Sydney.',
   'Street food, hidden gems, spice challenges and food-buddy meetups.',
   'interest', 'blush', array['Honest recommendations only; no paid promos.', 'Respect dietary choices.'],
   (select id from public.interest_categories where slug = 'food')),
  ('deep-conversations', 'Deep Conversations', 'Skip the small talk.',
   'Big questions, real stories and thoughtful discussion. Anonymous stories welcome.',
   'interest', 'violet', array['Listen to understand.', 'No diagnosing or lecturing others.', 'If someone is at risk, point them to Lifeline (13 11 14).'],
   (select id from public.interest_categories where slug = 'deep-talks'));
