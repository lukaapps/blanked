-- Photo-led talent profiles: hero image, food gallery, and a public bucket.
-- Safe to run more than once.

alter table public.chef_profiles
  add column if not exists hero_image text,
  add column if not exists hero_kind text not null default 'photo',
  add column if not exists hero_focus text not null default 'center',
  add column if not exists gallery text[] not null default '{}';

alter table public.chef_profiles
  drop constraint if exists chef_profiles_hero_kind_check,
  add constraint chef_profiles_hero_kind_check
    check (hero_kind in ('photo', 'logo'));

alter table public.chef_profiles
  drop constraint if exists chef_profiles_hero_focus_check,
  add constraint chef_profiles_hero_focus_check
    check (hero_focus in ('top', 'center', 'bottom'));

-- Public bucket: anyone can view photos, only admins can change them.
-- Uploads from the Supabase dashboard always work. HEIC is left out on
-- purpose because browsers can't display it.
insert into storage.buckets (id, name, public, allowed_mime_types)
values (
  'talent-photos', 'talent-photos', true,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins manage talent photos" on storage.objects;
create policy "admins manage talent photos"
on storage.objects for all
using (bucket_id = 'talent-photos' and public.is_admin())
with check (bucket_id = 'talent-photos' and public.is_admin());
