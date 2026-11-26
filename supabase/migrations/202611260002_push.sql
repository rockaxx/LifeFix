create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  endpoint text not null,
  subscription jsonb not null check (jsonb_typeof(subscription) = 'object' and pg_column_size(subscription) <= 4096),
  unique (user_id, endpoint)
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated, service_role;
create policy own_subscriptions on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.push_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  reminder_id uuid not null,
  occurrence text not null,
  lease_expires_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts integer not null default 1,
  unique (subscription_id, reminder_id, occurrence)
);
alter table public.push_deliveries enable row level security;
revoke all on public.push_deliveries from public, anon, authenticated;
grant select, insert, update, delete on public.push_deliveries to service_role;
grant select on public.workspace_records to service_role;

create function public.claim_reminder_pushes(batch_length integer default 50)
returns table (job_id uuid, subscription_id uuid, subscription jsonb)
language sql security invoker set search_path = '' as $$
  with candidates as (
    select s.id as target, r.id as reminder, r.payload->>'notifyAt' as occurrence
    from public.workspace_records r
    join public.push_subscriptions s on s.user_id = r.user_id
    left join public.push_deliveries p on p.subscription_id = s.id and p.reminder_id = r.id and p.occurrence = r.payload->>'notifyAt'
    where r.collection = 'reminders' and r.payload->>'completed' = 'false'
      and r.payload->>'notifyAt' between
        to_char((now() - interval '24 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        and to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      and (p.id is null or (p.sent_at is null and p.attempts < 3 and p.lease_expires_at < now()))
    order by occurrence
    limit greatest(1, least(batch_length, 100))
  ), claimed as (
    insert into public.push_deliveries (subscription_id, reminder_id, occurrence, lease_expires_at)
    select target, reminder, occurrence, now() + interval '10 minutes' from candidates
    on conflict on constraint push_deliveries_subscription_id_reminder_id_occurrence_key
      do update set lease_expires_at = excluded.lease_expires_at, attempts = public.push_deliveries.attempts + 1
      where public.push_deliveries.sent_at is null and public.push_deliveries.attempts < 3 and public.push_deliveries.lease_expires_at < now()
    returning id, push_deliveries.subscription_id
  )
  select c.id, c.subscription_id, s.subscription from claimed c join public.push_subscriptions s on s.id = c.subscription_id;
$$;
revoke all on function public.claim_reminder_pushes(integer) from public, anon, authenticated;
grant execute on function public.claim_reminder_pushes(integer) to service_role;
