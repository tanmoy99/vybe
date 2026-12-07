-- Profile photos (member's choice per photo: everyone or connections only), look-alike avatars,
-- and chat attachments (photos and places).
--
-- Files live in private Storage buckets. Every read goes through RLS: a photo is visible to its
-- owner, to everyone if public, or only to active matches if "connections". Blocks always hide.

-- ---------------------------------------------------------------------------
-- Avatars: a small JSON recipe the client renders as SVG (no image file).
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column avatar jsonb check (avatar is null or (jsonb_typeof(avatar) = 'object' and octet_length(avatar::text) <= 1024));

-- ---------------------------------------------------------------------------
-- Profile photos
-- ---------------------------------------------------------------------------
create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- <user id>/<random uuid>.jpg: the folder is the owner, so Storage policies can check it.
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|webp)$'),
  visibility text not null default 'public' check (visibility in ('public', 'connections')),
  width integer check (width between 1 and 5000),
  height integer check (height between 1 and 5000),
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  check (split_part(path, '/', 1) = user_id::text)
);
create index profile_photos_user_idx on public.profile_photos (user_id, position);

-- The photo shown as someone's picture. Null means "use my avatar".
alter table public.profiles
  add column profile_photo_id uuid references public.profile_photos (id) on delete set null;

create function public.are_matched(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches
                  where user_a = least(a, b) and user_b = greatest(a, b) and ended_at is null);
$$;

-- Can the caller see a photo owned by `owner` with this visibility?
create function public.can_view_photo(owner uuid, vis text)
returns boolean language sql stable security definer set search_path = '' as $$
  select owner = (select auth.uid())
      or (
        (select auth.uid()) is not null
        and exists (select 1 from public.profiles p where p.id = owner and p.account_status = 'active')
        and not public.is_blocked_pair(owner, (select auth.uid()))
        and (vis = 'public' or public.are_matched(owner, (select auth.uid())))
      );
$$;

alter table public.profile_photos enable row level security;
revoke all on public.profile_photos from anon, authenticated;
grant select on public.profile_photos to authenticated;
create policy "Photos: visible to allowed viewers" on public.profile_photos for select to authenticated
  using ((select public.can_view_photo(user_id, visibility)));
-- Writes go through the functions below.

create function public.add_profile_photo(p_path text, p_visibility text, p_width integer, p_height integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  new_id uuid;
begin
  if me is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if split_part(p_path, '/', 1) <> me::text then raise exception 'Not your folder' using errcode = '42501'; end if;
  if p_visibility not in ('public', 'connections') then raise exception 'Bad visibility' using errcode = '22023'; end if;
  if (select count(*) from public.profile_photos where user_id = me) >= 6 then
    raise exception 'VYBE_PHOTO_LIMIT' using errcode = 'P0001';
  end if;

  insert into public.profile_photos (user_id, path, visibility, width, height, position)
  values (me, p_path, p_visibility, p_width, p_height,
          coalesce((select max(position) + 1 from public.profile_photos where user_id = me), 0))
  returning id into new_id;

  -- The first photo becomes the profile picture; the avatar stays the fallback.
  update public.profiles set profile_photo_id = new_id where id = me and profile_photo_id is null;
  return new_id;
end;
$$;

create function public.set_profile_photo_visibility(p_photo uuid, p_visibility text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_visibility not in ('public', 'connections') then raise exception 'Bad visibility' using errcode = '22023'; end if;
  update public.profile_photos set visibility = p_visibility where id = p_photo and user_id = auth.uid();
end;
$$;

-- Returns the file path so the caller can remove the file from Storage.
create function public.delete_profile_photo(p_photo uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  removed text;
begin
  delete from public.profile_photos where id = p_photo and user_id = auth.uid() returning path into removed;
  return removed;
end;
$$;

-- p_photo null = show my avatar instead of a photo.
create function public.set_profile_picture(p_photo uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_photo is not null and not exists (select 1 from public.profile_photos where id = p_photo and user_id = auth.uid()) then
    raise exception 'Not your photo' using errcode = '42501';
  end if;
  update public.profiles set profile_photo_id = p_photo where id = auth.uid();
end;
$$;

create function public.save_my_avatar(p_avatar jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_avatar is not null and (jsonb_typeof(p_avatar) <> 'object' or octet_length(p_avatar::text) > 1024) then
    raise exception 'Bad avatar' using errcode = '22023';
  end if;
  update public.profiles set avatar = p_avatar where id = auth.uid();
end;
$$;

-- How to draw each person: their avatar recipe, and their picture's file path if the caller may see it.
create function public.faces(p_ids uuid[])
returns table (person_id uuid, avatar jsonb, photo_path text)
language sql stable security definer set search_path = '' as $$
  select p.id,
         p.avatar,
         case when ph.id is not null and public.can_view_photo(p.id, ph.visibility) then ph.path end
    from public.profiles p
    left join public.profile_photos ph on ph.id = p.profile_photo_id
   where p.id = any (p_ids[1:200])
     and p.account_status = 'active'
     and (p.id = (select auth.uid()) or not public.is_blocked_pair(p.id, (select auth.uid())));
$$;

-- ---------------------------------------------------------------------------
-- Chat attachments
-- ---------------------------------------------------------------------------
create function public.valid_message_attachment(p_kind text, a jsonb, conv uuid)
returns boolean language sql immutable set search_path = '' as $$
  select case p_kind
    when 'text' then a is null
    when 'image' then
      jsonb_typeof(a) = 'object'
      and (a ->> 'path') ~ ('^' || conv::text || '/[0-9a-f-]{36}\.(jpg|webp)$')
      and (a -> 'width' is null or jsonb_typeof(a -> 'width') = 'number')
      and (a -> 'height' is null or jsonb_typeof(a -> 'height') = 'number')
    when 'location' then
      jsonb_typeof(a) = 'object'
      and char_length(coalesce(a ->> 'name', '')) between 1 and 120
      and (a -> 'lat' is null or (jsonb_typeof(a -> 'lat') = 'number' and (a ->> 'lat')::numeric between -90 and 90))
      and (a -> 'lng' is null or (jsonb_typeof(a -> 'lng') = 'number' and (a ->> 'lng')::numeric between -180 and 180))
      -- Only Google Maps links, so a "place" can never be a disguised phishing link.
      and (a ->> 'url' is null or (
        char_length(a ->> 'url') <= 500
        and (a ->> 'url') ~ '^https://((www|maps)\.google\.(com|com\.au|co\.uk|co\.nz|co\.in|com\.bd|ca)/maps|maps\.app\.goo\.gl/|goo\.gl/maps/)[^\s<>"]*$'))
    else false
  end;
$$;

alter table public.messages
  add column kind text not null default 'text' check (kind in ('text', 'image', 'location')),
  add column attachment jsonb;
alter table public.messages
  add constraint messages_attachment_valid check (public.valid_message_attachment(kind, attachment, conversation_id));

grant insert (kind, attachment) on public.messages to authenticated;

-- ---------------------------------------------------------------------------
-- Storage (only on the real Supabase; the test database has no storage schema)
-- ---------------------------------------------------------------------------
create function public.safe_uuid(t text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return t::uuid;
exception when others then
  return null;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
    ('profile-photos', 'profile-photos', false, 5242880, array['image/jpeg', 'image/webp']),
    ('chat-media', 'chat-media', false, 5242880, array['image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

  execute $p$create policy "Profile photos: upload to own folder" on storage.objects for insert to authenticated
    with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
  execute $p$create policy "Profile photos: delete own" on storage.objects for delete to authenticated
    using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
  execute $p$create policy "Profile photos: view if allowed" on storage.objects for select to authenticated
    using (bucket_id = 'profile-photos' and exists (
      select 1 from public.profile_photos ph where ph.path = name and public.can_view_photo(ph.user_id, ph.visibility)))$p$;

  execute $p$create policy "Chat media: upload to a conversation I can message" on storage.objects for insert to authenticated
    with check (bucket_id = 'chat-media' and public.can_i_message(public.safe_uuid((storage.foldername(name))[1])))$p$;
  execute $p$create policy "Chat media: members view" on storage.objects for select to authenticated
    using (bucket_id = 'chat-media' and public.is_conversation_member(public.safe_uuid((storage.foldername(name))[1])))$p$;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke execute on function public.are_matched(uuid, uuid), public.can_view_photo(uuid, text),
  public.add_profile_photo(text, text, integer, integer), public.set_profile_photo_visibility(uuid, text),
  public.delete_profile_photo(uuid), public.set_profile_picture(uuid), public.save_my_avatar(jsonb),
  public.faces(uuid[]), public.valid_message_attachment(text, jsonb, uuid), public.safe_uuid(text)
  from public, anon;
grant execute on function public.can_view_photo(uuid, text), public.add_profile_photo(text, text, integer, integer),
  public.set_profile_photo_visibility(uuid, text), public.delete_profile_photo(uuid), public.set_profile_picture(uuid),
  public.save_my_avatar(jsonb), public.faces(uuid[]), public.valid_message_attachment(text, jsonb, uuid),
  public.safe_uuid(text)
  to authenticated;
