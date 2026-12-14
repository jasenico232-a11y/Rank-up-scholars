-- RankUp Academy: second migration
-- Fills gaps the screens need in phase 2 and 3, without loosening any
-- policy from 0001:
--   * school_choices(): a new teacher picks a school before they have one
--   * create_class(): makes the class, its join code and the teacher link
--     in one step, so a class can never exist without its teacher
--   * class_roster(): the nickname list for the join screen
--   * new_student_pins(): makes picture PINs on the server for login cards
--   * class_students(): the teacher's roster, with card and lock status
--   * app.valid_avatar(): only catalogue values in students.avatar
--   * is_demo on schools, so filler data can be found and removed

-- ---------------------------------------------------------------------------
-- Demo flag
-- ---------------------------------------------------------------------------

alter table public.schools add column if not exists is_demo boolean not null default false;

-- ---------------------------------------------------------------------------
-- School list for sign-up. Names and parishes only.
-- ---------------------------------------------------------------------------

create or replace function public.school_choices()
returns table (id uuid, name text, parish text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.parish from public.schools s
  where auth.uid() is not null
    and not exists (select 1 from public.student_sessions ss where ss.auth_user_id = auth.uid())
  order by s.is_demo, s.name
$$;

-- ---------------------------------------------------------------------------
-- Classes
-- ---------------------------------------------------------------------------

-- Join codes skip 0, O, 1, I and L so they are easy to read off a card.
create or replace function app.new_join_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
  b bytea;
begin
  loop
    b := extensions.gen_random_bytes(6);
    code := '';
    for i in 0..5 loop
      code := code || substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.classes c where c.join_code = code);
  end loop;
  return code;
end $$;

create or replace function public.create_class(p_name text, p_grade smallint)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare t public.teachers%rowtype; cid uuid;
begin
  select * into t from public.teachers where id = auth.uid();
  if not found or t.school_id is null then raise exception 'pick your school first' using errcode = '42501'; end if;
  if p_name is null or char_length(trim(p_name)) not between 1 and 60 then raise exception 'class name must be 1 to 60 letters'; end if;
  if p_grade is not null and p_grade not between 1 and 13 then raise exception 'grade must be 1 to 13'; end if;
  insert into public.classes (school_id, name, grade, join_code, created_by)
    values (t.school_id, trim(p_name), p_grade, app.new_join_code(), t.id)
    returning id into cid;
  insert into public.class_teachers (class_id, teacher_id) values (cid, t.id);
  return cid;
end $$;

-- ---------------------------------------------------------------------------
-- Join screen: nicknames in a class, for a signed-in device that is not
-- already a teacher. Returns nothing for a wrong or archived code.
-- ---------------------------------------------------------------------------

create or replace function public.class_roster(p_join_code text)
returns table (nickname text, avatar jsonb)
language sql stable security definer set search_path = '' as $$
  select st.nickname, st.avatar
  from public.students st join public.classes c on c.id = st.class_id
  where auth.uid() is not null
    and not app.is_teacher()
    and c.join_code = upper(trim(p_join_code))
    and c.archived_at is null
    and st.archived_at is null
    and st.pin_hash <> ''
  order by lower(st.nickname)
$$;

-- ---------------------------------------------------------------------------
-- Login cards: fresh random PINs, made and hashed on the server. The plain
-- PINs come back once for printing and are never stored.
-- ---------------------------------------------------------------------------

create or replace function public.new_student_pins(p_class uuid, p_students uuid[] default null)
returns table (student_id uuid, nickname text, pin text)
language plpgsql security definer set search_path = '' as $$
declare s record; b bytea; p text;
begin
  if not app.teaches_class(p_class) then raise exception 'not allowed' using errcode = '42501'; end if;
  for s in
    select st.id, st.nickname from public.students st
    where st.class_id = p_class and st.archived_at is null
      and (p_students is null or st.id = any (p_students))
    order by lower(st.nickname)
  loop
    -- Three different pictures out of nine, so a card is easy to tap.
    loop
      b := extensions.gen_random_bytes(3);
      p := (get_byte(b, 0) % 9)::text || '-' || (get_byte(b, 1) % 9)::text || '-' || (get_byte(b, 2) % 9)::text;
      exit when split_part(p, '-', 1) <> split_part(p, '-', 2)
        and split_part(p, '-', 2) <> split_part(p, '-', 3)
        and split_part(p, '-', 1) <> split_part(p, '-', 3);
    end loop;
    update public.students set pin_hash = extensions.crypt(p, extensions.gen_salt('bf', 8)),
      pin_failed = 0, locked_until = null where id = s.id;
    student_id := s.id; nickname := s.nickname; pin := p;
    return next;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Avatar values. Mirrors src/features/avatar/catalogue.ts; the client also
-- resolves every value before drawing, so this is the second fence.
-- ---------------------------------------------------------------------------

create or replace function app.valid_avatar(a jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(a) = 'object'
    and pg_column_size(a) < 2000
    and not exists (
      select 1 from jsonb_each(a) e
      where jsonb_typeof(e.value) <> 'string'
         or not case e.key
           when 'skin' then lower(e.value #>> '{}') = any (array['#4a2e1f','#5b3a26','#6e4430','#7b4b2f','#8f5a37','#a0663e','#c68a5c','#e5b791'])
           when 'hairColour' then lower(e.value #>> '{}') = any (array['#1b120c','#3a2416','#6b3f22','#c9902f','#ecd08a','#b5402f','#3a62d6','#d64fa0'])
           when 'hairC' then lower(e.value #>> '{}') = any (array['#1b120c','#3a2416','#6b3f22','#c9902f','#ecd08a','#b5402f','#3a62d6','#d64fa0'])
           when 'hair' then e.value #>> '{}' = any (array['fade','buzz','curls','afro','puffs','bun','ponytail','locs','braids','twists'])
           when 'eyes' then e.value #>> '{}' = any (array['round','almond','wide','happy'])
           when 'mouth' then e.value #>> '{}' = any (array['smile','grin','calm','smirk'])
           when 'face' then e.value #>> '{}' = any (array['none','freckles','mark','blush'])
           when 'ear' then e.value #>> '{}' = any (array['none','studs','hoops'])
           when 'pants' then e.value #>> '{}' = any (array['navy','black','khaki','denim','grey'])
           when 'top' then e.value #>> '{}' ~ '^[a-z0-9]{2,16}$'
           when 'head' then e.value #>> '{}' ~ '^[a-z0-9]{2,16}$'
           when 'extra' then e.value #>> '{}' ~ '^[a-z0-9]{2,16}$'
           when 'shoe' then e.value #>> '{}' ~ '^[a-z0-9]{2,16}$'
           else false
         end)
$$;

alter table public.students drop constraint if exists students_avatar_valid;
alter table public.students add constraint students_avatar_valid check (app.valid_avatar(avatar));

-- update_my_profile from 0001, plus the avatar check with a clear message.
create or replace function public.update_my_profile(p_avatar jsonb, p_dream_job text, p_title text)
returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid := app.current_student_id();
begin
  if sid is null then raise exception 'not a student' using errcode = '42501'; end if;
  if p_avatar is not null and not app.valid_avatar(p_avatar) then raise exception 'unknown look'; end if;
  if p_dream_job is not null and not exists (select 1 from public.careers where id = p_dream_job) then
    raise exception 'unknown career'; end if;
  if p_title is not null and not exists (
      select 1 from public.career_progress cp join public.career_levels cl
        on cl.career_id = cp.career_id and cl.level <= cp.level
      where cp.student_id = sid and cl.title = p_title) then
    raise exception 'title not earned'; end if;
  if exists (
      select 1 from jsonb_each_text(coalesce(p_avatar, '{}')) a
      where a.key in ('top','head','extra','shoe') and a.value <> 'none'
        and not exists (select 1 from public.inventory i where i.student_id = sid and i.item_id = a.key || ':' || a.value)) then
    raise exception 'item not owned'; end if;
  update public.students set avatar = coalesce(p_avatar, avatar), dream_job = p_dream_job, title = p_title where id = sid;
end $$;

-- ---------------------------------------------------------------------------
-- Teacher roster: who has a login card and who is locked out, without ever
-- returning the PIN hash itself.
-- ---------------------------------------------------------------------------

create or replace function public.class_students(p_class uuid)
returns table (id uuid, nickname text, consent_status text, has_card boolean, locked boolean,
               archived boolean, rp integer, week_rp integer, matches integer, last_played date)
language sql stable security definer set search_path = '' as $$
  select st.id, st.nickname, st.consent_status, st.pin_hash <> '',
         coalesce(st.locked_until > now(), false), st.archived_at is not null,
         coalesce(ss.rp, 0), coalesce(ss.week_rp, 0), coalesce(ss.matches, 0), ss.last_played
  from public.students st
  left join public.student_stats ss on ss.student_id = st.id
  where st.class_id = p_class and app.teaches_class(p_class)
  order by st.archived_at is not null, lower(st.nickname)
$$;

-- ---------------------------------------------------------------------------
-- Grants. Supabase grants execute to anon by default; none of these are for
-- signed-out callers.
-- ---------------------------------------------------------------------------

revoke all on function public.school_choices() from public, anon;
revoke all on function public.create_class(text, smallint) from public, anon;
revoke all on function public.class_roster(text) from public, anon;
revoke all on function public.new_student_pins(uuid, uuid[]) from public, anon;
revoke all on function public.class_students(uuid) from public, anon;
revoke all on function public.update_my_profile(jsonb, text, text) from public, anon;
grant execute on function public.school_choices() to authenticated;
grant execute on function public.create_class(text, smallint) to authenticated;
grant execute on function public.class_roster(text) to authenticated;
grant execute on function public.new_student_pins(uuid, uuid[]) to authenticated;
grant execute on function public.class_students(uuid) to authenticated;
grant execute on function public.update_my_profile(jsonb, text, text) to authenticated;
revoke all on function app.new_join_code() from public, authenticated;
grant execute on function app.valid_avatar(jsonb) to authenticated;
