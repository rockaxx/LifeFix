-- Run only against a disposable PostgreSQL database.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to anon, authenticated, service_role;

insert into auth.users values
  ('22b6f42d-e3dc-4c25-8786-74455a37ad68'),
  ('39b2d3c8-cc58-4a47-b6ac-3961a390e48b');
