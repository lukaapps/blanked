-- Extra details for the rebuilt talent profile: cuisine, a one-line statement,
-- and the date the profile went live. Safe to run more than once.
alter table public.chef_profiles
  add column if not exists cuisine text,
  add column if not exists statement text,
  add column if not exists published_at timestamptz;

update public.chef_profiles
set published_at = created_at
where visible and published_at is null;
