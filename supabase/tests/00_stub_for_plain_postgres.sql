
create schema auth; create schema extensions;
create table auth.users(id uuid primary key, email text, is_anonymous boolean not null default false);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true),'')::uuid $$;
grant usage on schema auth, extensions to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
-- Supabase grants these by default; plain Postgres needs them spelled out.
grant usage on schema public to authenticated, anon;
alter default privileges in schema public grant all on tables to authenticated, anon;
alter default privileges in schema public grant all on sequences to authenticated, anon;
alter default privileges in schema public grant execute on functions to authenticated, anon;
