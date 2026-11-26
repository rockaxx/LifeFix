set role authenticated;
select set_config('request.jwt.claim.sub', '22b6f42d-e3dc-4c25-8786-74455a37ad68', false);

insert into public.workspace_records (collection, id, payload)
values ('reminders', 'b0d4af1c-a3bc-4587-98b8-2b80b4606742', jsonb_build_object(
  'title', 'Example reminder',
  'completed', false,
  'notifyAt', to_char((now() - interval '1 minute') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
));
select public.update_my_preferences('{"theme":"dark"}');
select public.update_my_preferences('{"locale":"sk"}');
insert into public.push_subscriptions (endpoint, subscription) values ('test-endpoint', '{"endpoint":"test-endpoint"}');

do $$ begin
  if (select payload from public.workspace_preferences) != '{"theme":"dark","locale":"sk"}'::jsonb then
    raise exception 'Preference patches did not merge';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '39b2d3c8-cc58-4a47-b6ac-3961a390e48b', false);
do $$ begin
  if exists (select 1 from public.workspace_records) or
     exists (select 1 from public.workspace_preferences) or
     exists (select 1 from public.push_subscriptions) then
    raise exception 'Another user could read private workspace data';
  end if;
  begin
    insert into public.workspace_records (user_id, collection, id, payload)
    values ('22b6f42d-e3dc-4c25-8786-74455a37ad68', 'activity', gen_random_uuid(), '{}');
    raise exception 'Another user could create private records';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set role service_role;
do $$ begin
  if not public.reserve_request('test-feature', 'alice', 1, 2) or
    public.reserve_request('test-feature', 'alice', 1, 2) or
    not public.reserve_request('test-feature', 'bob', 1, 2) or
    public.reserve_request('test-feature', 'charlie', 1, 2) then
    raise exception 'Rate limiter did not enforce the two caps';
  end if;
  if (select count(*) from public.claim_reminder_pushes(5)) != 1 then
    raise exception 'Did not claim the reminder push';
  end if;
  if (select count(*) from public.claim_reminder_pushes(5)) != 0 then
    raise exception 'Claimed the same leased push twice';
  end if;
end $$;
