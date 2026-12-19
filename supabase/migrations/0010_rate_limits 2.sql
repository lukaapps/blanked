-- Counts recent form sends so nobody can flood the contact, signup or password
-- reset forms. Only the site's server can use it. Safe to run more than once.
create table if not exists public.rate_limits (
  key text not null, -- scrambled, never a readable email or IP address
  created_at timestamptz not null default now()
);

create index if not exists rate_limits_key_idx on public.rate_limits (key, created_at);

alter table public.rate_limits enable row level security;

-- Records one attempt and says whether it is within the limit.
create or replace function public.check_rate_limit(
  p_key text,
  p_max integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_key));
  delete from public.rate_limits where created_at < now() - interval '1 day';
  select count(*) into recent
  from public.rate_limits
  where key = p_key
    and created_at > now() - make_interval(secs => p_window_seconds);
  if recent >= p_max then
    return false;
  end if;
  insert into public.rate_limits (key) values (p_key);
  return true;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
