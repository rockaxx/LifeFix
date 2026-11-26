create table public.workspace_records (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  collection text not null check (collection in ('reminders', 'expenses', 'shopping', 'activity')),
  id uuid not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 65536),
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, id)
);

create table public.workspace_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  payload jsonb not null default '{}' check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 4096)
);

alter table public.workspace_records enable row level security;
alter table public.workspace_preferences enable row level security;
revoke all on public.workspace_records, public.workspace_preferences from anon;
grant select, insert, update, delete on public.workspace_records, public.workspace_preferences to authenticated;

create policy own_records on public.workspace_records for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_preferences on public.workspace_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create function public.update_my_preferences(patch jsonb) returns void
language sql security invoker set search_path = ''
as $$
  insert into public.workspace_preferences (user_id, payload)
  values ((select auth.uid()), patch)
  on conflict (user_id) do update
  set payload = public.workspace_preferences.payload || excluded.payload;
$$;
revoke all on function public.update_my_preferences(jsonb) from public, anon;
grant execute on function public.update_my_preferences(jsonb) to authenticated;

create table public.request_limits (
  feature text not null,
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null,
  primary key (feature, bucket, window_start)
);
alter table public.request_limits enable row level security;
revoke all on public.request_limits from public, anon, authenticated;

create function public.reserve_request(feature text, client_key text, minute_limit integer, daily_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  minute_start timestamptz := date_trunc('minute', now());
  daily_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  requester text := 'client:' || client_key;
begin
  perform pg_advisory_xact_lock(hashtextextended(feature, 0));

  if exists (select 1 from public.request_limits as r where r.feature = reserve_request.feature
      and r.bucket = requester and r.window_start = minute_start and r.hits >= minute_limit)
    or exists (select 1 from public.request_limits as r where r.feature = reserve_request.feature
      and r.bucket = 'total' and r.window_start = daily_start and r.hits >= daily_limit) then
    return false;
  end if;

  delete from public.request_limits as r where r.feature = reserve_request.feature
    and r.window_start < daily_start - interval '1 day';

  insert into public.request_limits values
    (feature, requester, minute_start, 1), (feature, 'total', daily_start, 1)
  on conflict on constraint request_limits_pkey
    do update set hits = public.request_limits.hits + 1;
  return true;
end;
$$;
revoke all on function public.reserve_request(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.reserve_request(text, text, integer, integer) to service_role;
grant select, insert, update, delete on public.request_limits to service_role;
