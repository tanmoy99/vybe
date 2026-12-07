-- Plan reads also return the host's id, so cards can show the host's picture.
-- Photos stay private: faces() still decides what each viewer may see.
drop function public.plan_feed(text, boolean);
drop function public.plan_detail(uuid);

create function public.plan_feed(p_kind text default null, p_mine boolean default false)
returns table (plan_id uuid, kind text, title text, pitch text, area_label text, starts_at timestamptz, crew_size integer,
               crew_count integer, tags text[], host_id uuid, host_nickname text, is_host boolean, my_status text, shared_with_host integer,
               cancelled boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.kind, p.title, p.pitch, p.area_label, p.starts_at, p.crew_size,
         public.plan_crew_count(p.id), p.tags, p.host_id, h.nickname, p.host_id = (select auth.uid()),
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
               crew_count integer, tags text[], host_id uuid, host_nickname text, is_host boolean, my_status text, shared_with_host integer,
               cancelled boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.kind, p.title, p.pitch, p.area_label, p.starts_at, p.crew_size,
         public.plan_crew_count(p.id), p.tags, p.host_id, h.nickname, p.host_id = (select auth.uid()),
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

do $$
declare
  f text;
begin
  foreach f in array array['plan_feed(text, boolean)', 'plan_detail(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
