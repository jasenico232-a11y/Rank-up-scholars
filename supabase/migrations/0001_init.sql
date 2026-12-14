-- RankUp Academy: first migration
-- Tables, helper functions, row level security, and the server-side scoring
-- functions. Every table has RLS enabled. Students never write game results
-- directly: they call link_student() and submit_match(), which run as the
-- definer, check who is calling, and compute points from the rules in
-- docs/02-game-rules.md.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists app;

-- ---------------------------------------------------------------------------
-- People and classes
-- ---------------------------------------------------------------------------

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  parish text,
  created_at timestamptz not null default now()
);

create table public.teachers (
  id uuid primary key references auth.users (id) on delete cascade,
  school_id uuid references public.schools (id),
  display_name text not null check (char_length(display_name) between 2 and 80),
  is_school_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id),
  name text not null check (char_length(name) between 1 and 60),
  grade smallint check (grade between 1 and 13),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{6}$'),
  settings jsonb not null default '{"timer":25,"board":"full","shop":true,"read":true,"calm_default":false,"lock_free_play":false}',
  created_by uuid not null references public.teachers (id),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.class_teachers (
  class_id uuid references public.classes (id) on delete cascade,
  teacher_id uuid references public.teachers (id) on delete cascade,
  primary key (class_id, teacher_id)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id),
  nickname text not null check (char_length(nickname) between 2 and 20 and nickname ~ '^[A-Za-z0-9 _]+$'),
  avatar jsonb not null default '{}',
  dream_job text,
  title text,
  study_group text check (study_group in ('pilot','comparison')),
  career_group text,                 -- reserved for later; not used in the MVP
  consent_status text not null default 'pending' check (consent_status in ('pending','given','withdrawn')),
  pin_hash text not null default '',   -- set only by set_student_pin(); never readable by clients
  pin_failed smallint not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (class_id, nickname)
);

-- Private details only teachers of the class can read. Keep it minimal.
create table public.student_private (
  student_id uuid primary key references public.students (id) on delete cascade,
  real_name text,
  consent_note text
);

-- Links a device's anonymous auth user to a student. One student can have
-- several devices (phone at home, lab computer at school).
create table public.student_sessions (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  linked_at timestamptz not null default now()
);

create table public.student_stats (
  student_id uuid primary key references public.students (id) on delete cascade,
  rp integer not null default 0,
  week_rp integer not null default 0,
  week_start date not null default (date_trunc('week', (now() at time zone 'America/Jamaica')))::date,
  xp integer not null default 0,
  coins integer not null default 150,
  matches integer not null default 0,
  day_streak integer not null default 0,
  last_played date,
  ranked_today smallint not null default 0,
  ranked_day date,
  best jsonb not null default '{}'
);

-- ---------------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------------

create table public.careers (
  id text primary key,
  name text not null,
  colour text not null,
  data jsonb not null            -- guide, CSEC, CAPE, university entry, intro
);

create table public.career_levels (
  career_id text references public.careers (id) on delete cascade,
  level smallint check (level between 1 and 4),
  title text not null,
  intro text not null,
  gear jsonb not null,
  pass_mark smallint not null check (pass_mark between 1 and 6),
  skill_gate jsonb,              -- {"topics":[...],"acc":70,"min":4}
  primary key (career_id, level)
);

create table public.packs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('core','teacher','career','checkpoint')),
  class_id uuid references public.classes (id) on delete cascade,  -- null for core and career packs
  owner_id uuid references public.teachers (id),
  title text not null,
  subject text,
  grade smallint,
  ranked boolean not null default false,
  visible boolean not null default true,
  learn_first jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.packs (id) on delete cascade,
  career_id text references public.careers (id),
  career_level smallint,
  topic text,
  prompt text not null check (char_length(prompt) between 3 and 400),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 4),
  answer smallint not null check (answer between 0 and 3),
  explain text,
  status text not null default 'draft' check (status in ('draft','approved','retired')),
  source text not null default 'teacher' check (source in ('core','teacher','ai')),
  approved_by uuid references public.teachers (id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check (answer < jsonb_array_length(options))
);
create index on public.questions (pack_id) where status = 'approved';
create index on public.questions (career_id, career_level) where status = 'approved';

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.packs (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  due_at timestamptz,
  created_by uuid not null references public.teachers (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Play results (written only by submit_match)
-- ---------------------------------------------------------------------------

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique,      -- made on the device, makes offline retries safe
  student_id uuid not null references public.students (id) on delete cascade,
  kind text not null check (kind in ('ranked','practice','review','pack','live','career','cup')),
  pack_id uuid references public.packs (id),
  career_id text references public.careers (id),
  career_level smallint,
  played_at timestamptz not null,
  received_at timestamptz not null default now(),
  score integer not null,
  correct smallint not null,
  total smallint not null,
  rp integer not null,
  xp integer not null,
  coins integer not null,
  promoted boolean not null default false
);
create index on public.matches (student_id, played_at desc);

create table public.match_answers (
  match_id uuid references public.matches (id) on delete cascade,
  position smallint,
  question_id uuid not null references public.questions (id),
  picked smallint,                     -- null = timed out
  correct boolean not null,
  ms integer not null,
  points integer not null,
  primary key (match_id, position)
);

create table public.topic_stats (
  student_id uuid references public.students (id) on delete cascade,
  topic text,
  attempts integer not null default 0,
  correct integer not null default 0,
  misses integer not null default 0,
  primary key (student_id, topic)
);

create table public.career_progress (
  student_id uuid references public.students (id) on delete cascade,
  career_id text references public.careers (id),
  skill_points integer not null default 0,
  level smallint not null default 0,
  best jsonb not null default '{}',
  primary key (student_id, career_id)
);

create table public.inventory (
  student_id uuid references public.students (id) on delete cascade,
  item_id text,
  source text not null check (source in ('starter','shop','career','cup','teacher')),
  acquired_at timestamptz not null default now(),
  primary key (student_id, item_id)
);

create table public.weekly_results (
  class_id uuid references public.classes (id) on delete cascade,
  week_start date,
  student_id uuid references public.students (id) on delete cascade,
  week_rp integer not null,
  position smallint not null,
  primary key (class_id, week_start, student_id)
);

-- ---------------------------------------------------------------------------
-- Cup
-- ---------------------------------------------------------------------------

create table public.cups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  scope text not null check (scope in ('class','school','friendly')),
  host_teacher uuid not null references public.teachers (id),
  pack_id uuid references public.packs (id),
  status text not null default 'open' check (status in ('open','running','done')),
  created_at timestamptz not null default now()
);

create table public.cup_entries (
  cup_id uuid references public.cups (id) on delete cascade,
  class_id uuid references public.classes (id) on delete cascade,
  approved_by uuid references public.teachers (id),   -- that class's teacher
  team jsonb not null default '[]',                    -- 4 student ids
  primary key (cup_id, class_id)
);

create table public.cup_invites (
  id uuid primary key default gen_random_uuid(),
  cup_id uuid not null references public.cups (id) on delete cascade,
  to_class uuid not null references public.classes (id),
  sent_by uuid not null references public.teachers (id),
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  answered_by uuid references public.teachers (id),
  created_at timestamptz not null default now()
);

create table public.cup_matches (
  id uuid primary key default gen_random_uuid(),
  cup_id uuid not null references public.cups (id) on delete cascade,
  round smallint not null,
  home_class uuid references public.classes (id),
  away_class uuid references public.classes (id),
  starts_at timestamptz,
  home_score integer not null default 0,
  away_score integer not null default 0,
  winner uuid references public.classes (id),
  state jsonb not null default '{}'     -- live round, question index, buzzer lock
);

-- ---------------------------------------------------------------------------
-- Ideas box
-- ---------------------------------------------------------------------------

create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  category text not null check (category in ('New game mode','New career','New mission','Cup','Rewards','Looks','Other')),
  body text not null check (char_length(body) between 5 and 140),
  approved boolean not null default false,
  status text not null default 'new' check (status in ('new','try','building','done','hidden')),
  created_at timestamptz not null default now()
);

create table public.idea_votes (
  idea_id uuid references public.ideas (id) on delete cascade,
  student_id uuid references public.students (id) on delete cascade,
  primary key (idea_id, student_id)
);

-- ---------------------------------------------------------------------------
-- Checkpoint tests (pilot measurement). Students never read these tables.
-- ---------------------------------------------------------------------------

create table public.checkpoint_forms (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  form char(1) not null check (form in ('A','B')),
  pack_id uuid not null references public.packs (id),   -- a pack of kind 'checkpoint'
  created_by uuid not null references public.teachers (id)
);

create table public.checkpoint_windows (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  form_id uuid not null references public.checkpoint_forms (id),
  week smallint not null check (week between 0 and 52),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  opened_by uuid not null references public.teachers (id),
  check (closes_at > opens_at)
);

create table public.checkpoint_attempts (
  id uuid primary key default gen_random_uuid(),
  window_id uuid not null references public.checkpoint_windows (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score smallint,
  unique (window_id, student_id)
);

create table public.checkpoint_answers (
  attempt_id uuid references public.checkpoint_attempts (id) on delete cascade,
  question_id uuid references public.questions (id),
  picked smallint,
  correct boolean not null,
  ms integer not null,
  primary key (attempt_id, question_id)
);

-- ---------------------------------------------------------------------------
-- Helper functions for policies
-- ---------------------------------------------------------------------------

create or replace function app.current_student_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.student_id from public.student_sessions s where s.auth_user_id = auth.uid()
$$;

create or replace function app.current_student_class() returns uuid
language sql stable security definer set search_path = '' as $$
  select st.class_id from public.students st
  join public.student_sessions s on s.student_id = st.id
  where s.auth_user_id = auth.uid() and st.archived_at is null
$$;

create or replace function app.is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teachers t where t.id = auth.uid())
$$;

create or replace function app.teaches_class(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_teachers ct where ct.class_id = cid and ct.teacher_id = auth.uid())
$$;

create or replace function app.teaches_student(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.students st
    join public.class_teachers ct on ct.class_id = st.class_id
    where st.id = sid and ct.teacher_id = auth.uid())
$$;

create or replace function app.same_school_admin(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teachers t join public.classes c on c.school_id = t.school_id
    where t.id = auth.uid() and t.is_school_admin and c.id = cid)
$$;

revoke all on all functions in schema app from public;
grant usage on schema app to authenticated;
grant execute on all functions in schema app to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.schools enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.class_teachers enable row level security;
alter table public.students enable row level security;
alter table public.student_private enable row level security;
alter table public.student_sessions enable row level security;
alter table public.student_stats enable row level security;
alter table public.careers enable row level security;
alter table public.career_levels enable row level security;
alter table public.packs enable row level security;
alter table public.questions enable row level security;
alter table public.assignments enable row level security;
alter table public.matches enable row level security;
alter table public.match_answers enable row level security;
alter table public.topic_stats enable row level security;
alter table public.career_progress enable row level security;
alter table public.inventory enable row level security;
alter table public.weekly_results enable row level security;
alter table public.cups enable row level security;
alter table public.cup_entries enable row level security;
alter table public.cup_invites enable row level security;
alter table public.cup_matches enable row level security;
alter table public.ideas enable row level security;
alter table public.idea_votes enable row level security;
alter table public.checkpoint_forms enable row level security;
alter table public.checkpoint_windows enable row level security;
alter table public.checkpoint_attempts enable row level security;
alter table public.checkpoint_answers enable row level security;

-- Schools: teachers see their own school.
create policy schools_teacher_read on public.schools for select to authenticated
  using (id in (select t.school_id from public.teachers t where t.id = auth.uid()));

-- Teachers: a teacher reads and edits their own row; reads colleagues in the same school.
create policy teachers_self on public.teachers for select to authenticated
  using (id = auth.uid() or school_id in (select t.school_id from public.teachers t where t.id = auth.uid()));
create policy teachers_insert_self on public.teachers for insert to authenticated
  with check (id = auth.uid() and is_school_admin = false);
create policy teachers_update_self on public.teachers for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- is_school_admin can only be changed from the dashboard (service role).

-- Classes: teachers of the class manage it; students read their own class.
create policy classes_teacher_all on public.classes for all to authenticated
  using (created_by = auth.uid() or app.teaches_class(id) or app.same_school_admin(id))
  with check (created_by = auth.uid() or app.teaches_class(id));
create policy classes_teacher_insert on public.classes for insert to authenticated
  with check (created_by = auth.uid() and app.is_teacher());
create policy classes_student_read on public.classes for select to authenticated
  using (id = app.current_student_class());

create policy class_teachers_read on public.class_teachers for select to authenticated
  using (teacher_id = auth.uid() or app.teaches_class(class_id));
create policy class_teachers_add on public.class_teachers for insert to authenticated
  with check (app.teaches_class(class_id)
    or (teacher_id = auth.uid() and exists (select 1 from public.classes c where c.id = class_id and c.created_by = auth.uid())));

-- Students: teachers manage their classes' students. Students read classmates
-- (nickname, avatar, title only, through the class_board view below) and their own row.
create policy students_teacher_all on public.students for all to authenticated
  using (app.teaches_class(class_id)) with check (app.teaches_class(class_id));
create policy students_self_read on public.students for select to authenticated
  using (id = app.current_student_id());

-- Students can only change their avatar, dream job and title through
-- update_my_profile(); no direct update policy for students.

create policy student_private_teacher on public.student_private for all to authenticated
  using (app.teaches_student(student_id)) with check (app.teaches_student(student_id));

create policy student_sessions_self on public.student_sessions for select to authenticated
  using (auth_user_id = auth.uid() or app.teaches_student(student_id));

create policy student_stats_read on public.student_stats for select to authenticated
  using (student_id = app.current_student_id() or app.teaches_student(student_id));

-- Careers are public reference data.
create policy careers_read on public.careers for select to authenticated using (true);
create policy career_levels_read on public.career_levels for select to authenticated using (true);

-- Packs: core and career packs for everyone; teacher packs for that class
-- (students only when visible); checkpoint packs only for teachers.
create policy packs_read on public.packs for select to authenticated using (
  (kind in ('core','career'))
  or (kind = 'teacher' and (app.teaches_class(class_id) or (visible and class_id = app.current_student_class())))
  or (kind = 'checkpoint' and (owner_id = auth.uid() or app.teaches_class(class_id)))
);
create policy packs_teacher_write on public.packs for insert to authenticated
  with check (owner_id = auth.uid() and kind in ('teacher','checkpoint') and (class_id is null or app.teaches_class(class_id)));
create policy packs_teacher_update on public.packs for update to authenticated
  using (owner_id = auth.uid() or app.teaches_class(class_id))
  with check (owner_id = auth.uid() or app.teaches_class(class_id));
create policy packs_teacher_delete on public.packs for delete to authenticated
  using (owner_id = auth.uid());

-- Questions: students read approved questions in packs they can see, never
-- checkpoint questions. Teachers read and write questions in their packs.
create policy questions_student_read on public.questions for select to authenticated using (
  status = 'approved' and exists (
    select 1 from public.packs p where p.id = pack_id and p.kind <> 'checkpoint'
      and (p.kind in ('core','career') or (p.visible and p.class_id = app.current_student_class()))));
create policy questions_teacher_all on public.questions for all to authenticated using (
  exists (select 1 from public.packs p where p.id = pack_id and (p.owner_id = auth.uid() or app.teaches_class(p.class_id))))
  with check (
  exists (select 1 from public.packs p where p.id = pack_id and (p.owner_id = auth.uid() or app.teaches_class(p.class_id)))
  and (status <> 'approved' or approved_by = auth.uid()));

create policy assignments_read on public.assignments for select to authenticated
  using (app.teaches_class(class_id) or class_id = app.current_student_class());
create policy assignments_teacher_write on public.assignments for all to authenticated
  using (app.teaches_class(class_id)) with check (app.teaches_class(class_id) and created_by = auth.uid());

-- Results: read-only for the student who owns them and their teachers.
create policy matches_read on public.matches for select to authenticated
  using (student_id = app.current_student_id() or app.teaches_student(student_id));
create policy match_answers_read on public.match_answers for select to authenticated using (
  exists (select 1 from public.matches m where m.id = match_id
    and (m.student_id = app.current_student_id() or app.teaches_student(m.student_id))));
create policy topic_stats_read on public.topic_stats for select to authenticated
  using (student_id = app.current_student_id() or app.teaches_student(student_id));
create policy career_progress_read on public.career_progress for select to authenticated
  using (student_id = app.current_student_id() or app.teaches_student(student_id));
create policy inventory_read on public.inventory for select to authenticated
  using (student_id = app.current_student_id() or app.teaches_student(student_id));
create policy weekly_results_read on public.weekly_results for select to authenticated
  using (app.teaches_class(class_id) or class_id = app.current_student_class());

-- Cup: teachers of entered classes manage; students of entered classes read.
-- Visibility goes through definer helpers so cups and cup_entries policies do
-- not call each other (that would recurse).
create or replace function app.hosts_cup(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cups c where c.id = cid and c.host_teacher = auth.uid())
$$;
create or replace function app.can_see_cup(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.hosts_cup(cid)
    or exists (select 1 from public.cup_entries e where e.cup_id = cid
        and (app.teaches_class(e.class_id) or e.class_id = app.current_student_class()))
    or exists (select 1 from public.cup_invites i where i.cup_id = cid and app.teaches_class(i.to_class))
$$;
grant execute on function app.hosts_cup(uuid), app.can_see_cup(uuid) to authenticated;

create policy cups_read on public.cups for select to authenticated using (app.can_see_cup(id));
create policy cups_host_insert on public.cups for insert to authenticated
  with check (host_teacher = auth.uid() and app.is_teacher());
create policy cups_host_update on public.cups for update to authenticated
  using (host_teacher = auth.uid()) with check (host_teacher = auth.uid());
create policy cups_host_delete on public.cups for delete to authenticated using (host_teacher = auth.uid());
create policy cup_entries_read on public.cup_entries for select to authenticated using (
  app.teaches_class(class_id) or class_id = app.current_student_class() or app.hosts_cup(cup_id));
create policy cup_entries_teacher_write on public.cup_entries for all to authenticated
  using (app.teaches_class(class_id))
  with check (app.teaches_class(class_id) and approved_by = auth.uid());
create policy cup_invites_teacher on public.cup_invites for select to authenticated
  using (sent_by = auth.uid() or app.teaches_class(to_class));
create policy cup_invites_send on public.cup_invites for insert to authenticated
  with check (sent_by = auth.uid() and app.hosts_cup(cup_id));
create policy cup_invites_answer on public.cup_invites for update to authenticated
  using (app.teaches_class(to_class)) with check (app.teaches_class(to_class) and answered_by = auth.uid());
create policy cup_matches_read on public.cup_matches for select to authenticated using (
  app.teaches_class(home_class) or app.teaches_class(away_class)
  or home_class = app.current_student_class() or away_class = app.current_student_class()
  or app.hosts_cup(cup_id));
create policy cup_matches_host_write on public.cup_matches for all to authenticated
  using (app.hosts_cup(cup_id)) with check (app.hosts_cup(cup_id));

-- Ideas: a student posts into their own class; classmates see approved ideas;
-- teachers see and moderate all ideas in their classes.
create policy ideas_read on public.ideas for select to authenticated using (
  app.teaches_class(class_id)
  or student_id = app.current_student_id()
  or (approved and status <> 'hidden' and class_id = app.current_student_class()));
create policy ideas_post on public.ideas for insert to authenticated with check (
  student_id = app.current_student_id() and class_id = app.current_student_class()
  and approved = false and status = 'new');
create policy ideas_moderate on public.ideas for update to authenticated
  using (app.teaches_class(class_id)) with check (app.teaches_class(class_id));
create policy idea_votes_read on public.idea_votes for select to authenticated using (
  exists (select 1 from public.ideas i where i.id = idea_id
    and (app.teaches_class(i.class_id) or i.class_id = app.current_student_class())));
create policy idea_votes_cast on public.idea_votes for insert to authenticated with check (
  student_id = app.current_student_id()
  and exists (select 1 from public.ideas i where i.id = idea_id and i.approved and i.class_id = app.current_student_class()));
create policy idea_votes_remove on public.idea_votes for delete to authenticated
  using (student_id = app.current_student_id());

-- Checkpoints: teachers only. Students use start_checkpoint() and submit_checkpoint().
create policy checkpoint_forms_teacher on public.checkpoint_forms for all to authenticated
  using (created_by = auth.uid() or exists (
    select 1 from public.checkpoint_windows w where w.form_id = checkpoint_forms.id and app.teaches_class(w.class_id)))
  with check (created_by = auth.uid());
create policy checkpoint_windows_teacher on public.checkpoint_windows for all to authenticated
  using (app.teaches_class(class_id)) with check (app.teaches_class(class_id) and opened_by = auth.uid());
create policy checkpoint_windows_student on public.checkpoint_windows for select to authenticated
  using (class_id = app.current_student_class() and now() between opens_at and closes_at);
create policy checkpoint_attempts_teacher on public.checkpoint_attempts for select to authenticated
  using (app.teaches_student(student_id) or student_id = app.current_student_id());
create policy checkpoint_answers_teacher on public.checkpoint_answers for select to authenticated using (
  exists (select 1 from public.checkpoint_attempts a where a.id = attempt_id and app.teaches_student(a.student_id)));

-- ---------------------------------------------------------------------------
-- Board view: what classmates may see about each other (no stats beyond RP)
-- ---------------------------------------------------------------------------

create or replace view public.class_board with (security_invoker = false) as
  select st.id, st.class_id, st.nickname, st.avatar, st.title, ss.rp, ss.week_rp
  from public.students st join public.student_stats ss on ss.student_id = st.id
  where st.archived_at is null
    and (app.teaches_class(st.class_id)
      or (st.class_id = app.current_student_class()
          and coalesce((select c.settings->>'board' from public.classes c where c.id = st.class_id), 'full') <> 'private')
      or st.id = app.current_student_id());
-- Column privileges: nobody reads PIN data through the API, and teachers
-- change PINs only through set_student_pin().
revoke select, update on public.students from authenticated, anon;
grant select (id, class_id, nickname, avatar, dream_job, title, study_group, career_group, consent_status, created_at, archived_at)
  on public.students to authenticated;
grant update (class_id, nickname, study_group, career_group, consent_status, archived_at) on public.students to authenticated;
revoke insert on public.students from authenticated, anon;
grant insert (id, class_id, nickname, avatar, study_group, consent_status) on public.students to authenticated;

revoke all on public.class_board from anon;
grant select on public.class_board to authenticated;

-- ---------------------------------------------------------------------------
-- Student sign-in: link this device to a student after checking the PIN
-- ---------------------------------------------------------------------------

-- Teachers set a PIN through set_student_pin(); the plain PIN is shown once on
-- the printed login card and never stored.
create or replace function public.set_student_pin(p_student uuid, p_pin text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.teaches_student(p_student) then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_pin !~ '^[0-8]-[0-8]-[0-8]$' then raise exception 'pin must be three pictures, like 4-1-7'; end if;
  update public.students set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)),
    pin_failed = 0, locked_until = null where id = p_student;
end $$;

create or replace function public.link_student(p_join_code text, p_nickname text, p_pin text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare s public.students%rowtype;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select st.* into s from public.students st join public.classes c on c.id = st.class_id
   where c.join_code = upper(p_join_code) and st.nickname = p_nickname
     and st.archived_at is null and c.archived_at is null
   for update of st;
  if not found then raise exception 'class code or name not found'; end if;
  if s.pin_hash = '' then raise exception 'ask your teacher for your login card'; end if;
  if s.locked_until is not null and s.locked_until > now() then
    raise exception 'too many tries, ask your teacher' using errcode = 'P0001';
  end if;
  if s.pin_hash <> extensions.crypt(p_pin, s.pin_hash) then
    update public.students set pin_failed = pin_failed + 1,
      locked_until = case when pin_failed + 1 >= 5 then now() + interval '15 minutes' else null end
    where id = s.id;
    return null;   -- wrong PIN; the client shows "try again"
  end if;
  update public.students set pin_failed = 0, locked_until = null where id = s.id;
  insert into public.student_sessions (auth_user_id, student_id) values (auth.uid(), s.id)
    on conflict (auth_user_id) do update set student_id = excluded.student_id, linked_at = now();
  insert into public.student_stats (student_id) values (s.id) on conflict do nothing;
  insert into public.inventory (student_id, item_id, source)
    select s.id, x, 'starter' from unnest(array['top:coral','top:teal','head:none','extra:none','shoe:white']) x
    on conflict do nothing;
  return s.id;
end $$;

-- Students may change only their look, dream job and shown title.
create or replace function public.update_my_profile(p_avatar jsonb, p_dream_job text, p_title text)
returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid := app.current_student_id();
begin
  if sid is null then raise exception 'not a student' using errcode = '42501'; end if;
  if p_dream_job is not null and not exists (select 1 from public.careers where id = p_dream_job) then
    raise exception 'unknown career'; end if;
  if p_title is not null and not exists (
      select 1 from public.career_progress cp join public.career_levels cl
        on cl.career_id = cp.career_id and cl.level <= cp.level
      where cp.student_id = sid and cl.title = p_title) then
    raise exception 'title not earned'; end if;
  -- Every worn item must be owned (skin, hair, eyes and so on are free).
  if exists (
      select 1 from jsonb_each_text(coalesce(p_avatar, '{}')) a
      where a.key in ('top','head','extra','shoe') and a.value <> 'none'
        and not exists (select 1 from public.inventory i where i.student_id = sid and i.item_id = a.key || ':' || a.value)) then
    raise exception 'item not owned'; end if;
  update public.students set avatar = coalesce(p_avatar, avatar), dream_job = p_dream_job, title = p_title where id = sid;
end $$;

-- ---------------------------------------------------------------------------
-- Scoring: submit_match. Implements docs/02-game-rules.md.
-- p jsonb: {client_id, kind, pack_id?, career_id?, career_level?, played_at,
--           timer_s (0 = off), answers: [{question_id, picked (null if timeout), ms}]}
-- ---------------------------------------------------------------------------

create or replace function public.submit_match(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid := app.current_student_id();
  cls uuid := app.current_student_class();
  v_kind text := p->>'kind';
  v_timer int := coalesce((p->>'timer_s')::int, 0);
  v_client uuid := (p->>'client_id')::uuid;
  v_played timestamptz := least(coalesce((p->>'played_at')::timestamptz, now()), now());
  v_existing public.matches%rowtype;
  a jsonb; q public.questions%rowtype;
  pos int := 0; v_ok boolean; v_ms int; v_left numeric; v_pts int;
  v_streak int := 0; v_score int := 0; v_correct int := 0; v_total int := 0;
  v_rp int := 0; v_xp int; v_coins int; v_pb boolean := false;
  v_today date := (now() at time zone 'America/Jamaica')::date;
  v_week date := date_trunc('week', (now() at time zone 'America/Jamaica'))::date;
  st public.student_stats%rowtype;
  v_ranked boolean;
  v_match uuid;
  v_career text := p->>'career_id';
  v_level int := coalesce((p->>'career_level')::int, 0);
  v_pass int; v_held int; v_promoted boolean := false; v_gate jsonb;
  v_gate_acc numeric; v_gate_n int;
begin
  if sid is null then raise exception 'not a student' using errcode = '42501'; end if;
  if v_kind not in ('ranked','practice','review','pack','live','career') then raise exception 'bad kind'; end if;
  if jsonb_array_length(coalesce(p->'answers','[]')) not between 1 and 30 then raise exception 'bad answers'; end if;

  -- Idempotent: an offline retry returns the stored result.
  select * into v_existing from public.matches where client_id = v_client;
  if found then
    if v_existing.student_id <> sid then raise exception 'not allowed' using errcode = '42501'; end if;
    return jsonb_build_object('match_id', v_existing.id, 'score', v_existing.score, 'correct', v_existing.correct,
      'rp', v_existing.rp, 'xp', v_existing.xp, 'coins', v_existing.coins, 'promoted', v_existing.promoted, 'repeat', true);
  end if;

  -- Career level: check unlock and gate before scoring.
  if v_kind = 'career' then
    select cl.pass_mark, cl.skill_gate into v_pass, v_gate from public.career_levels cl
      where cl.career_id = v_career and cl.level = v_level;
    if not found then raise exception 'unknown career level'; end if;
    select coalesce(cp.level, 0) into v_held from public.career_progress cp where cp.student_id = sid and cp.career_id = v_career;
    v_held := coalesce(v_held, 0);
    if v_level = 1 and coalesce((select skill_points from public.career_progress where student_id = sid and career_id = v_career), 0) < 3 then
      raise exception 'level 1 is locked'; end if;
    if v_level > 1 and v_held < v_level - 1 then raise exception 'pass the level before first'; end if;
    if v_gate is not null and v_held < v_level then
      select coalesce(sum(t.attempts),0), coalesce(100.0 * sum(t.correct) / nullif(sum(t.attempts),0), 0)
        into v_gate_n, v_gate_acc
        from public.topic_stats t
        where t.student_id = sid and t.topic in (select jsonb_array_elements_text(v_gate->'topics'));
      if v_gate_n < (v_gate->>'min')::int or v_gate_acc < (v_gate->>'acc')::numeric then
        raise exception 'skill gate not met'; end if;
    end if;
  end if;

  insert into public.matches (client_id, student_id, kind, pack_id, career_id, career_level, played_at, score, correct, total, rp, xp, coins)
    values (v_client, sid, v_kind, nullif(p->>'pack_id','')::uuid, v_career, nullif(v_level,0), v_played, 0, 0, 0, 0, 0, 0)
    returning id into v_match;

  for a in select * from jsonb_array_elements(p->'answers') loop
    select qq.* into q from public.questions qq join public.packs pk on pk.id = qq.pack_id
     where qq.id = (a->>'question_id')::uuid and qq.status = 'approved' and pk.kind <> 'checkpoint'
       and (pk.kind in ('core','career') or (pk.visible and pk.class_id = cls));
    if not found then raise exception 'question not available'; end if;
    if v_kind = 'career' and (q.career_id is distinct from v_career or coalesce(q.career_level,1) <> v_level) then
      raise exception 'question is not in this level'; end if;

    v_ms := greatest(0, least(coalesce((a->>'ms')::int, 0), 600000));
    v_ok := (a->>'picked') is not null and (a->>'picked')::int = q.answer;
    if v_ok then
      v_streak := v_streak + 1; v_correct := v_correct + 1;
      -- Under 0.8 s earns no speed bonus (guessing or automation).
      v_left := case when v_timer > 0 and v_ms >= 800 then greatest(0, v_timer - v_ms / 1000.0) else null end;
      v_pts := 100
        + case when v_timer = 0 then 25 when v_left is null then 0 else round(50 * v_left / v_timer)::int end
        + least(80, 20 * (v_streak - 1));
    else
      v_streak := 0; v_pts := 0;
    end if;
    v_score := v_score + v_pts; v_total := v_total + 1;

    insert into public.match_answers (match_id, position, question_id, picked, correct, ms, points)
      values (v_match, pos, q.id, (a->>'picked')::smallint, v_ok, v_ms, v_pts);
    pos := pos + 1;

    if q.topic is not null then
      insert into public.topic_stats (student_id, topic, attempts, correct, misses)
        values (sid, q.topic, 1, v_ok::int, (not v_ok)::int)
        on conflict (student_id, topic) do update set
          attempts = public.topic_stats.attempts + 1,
          correct = public.topic_stats.correct + v_ok::int,
          misses = greatest(0, public.topic_stats.misses + case when v_ok then -1 else 1 end);
    end if;
    if v_ok and q.career_id is not null then
      insert into public.career_progress (student_id, career_id, skill_points) values (sid, q.career_id, 1)
        on conflict (student_id, career_id) do update set skill_points = public.career_progress.skill_points + 1;
    end if;
  end loop;

  select * into st from public.student_stats where student_id = sid for update;
  if st.week_start <> v_week then
    st.week_rp := 0; st.week_start := v_week;   -- weekly_results rows are written by the Monday job
  end if;
  if st.ranked_day is distinct from v_today then st.ranked_today := 0; st.ranked_day := v_today; end if;

  v_ranked := v_kind in ('ranked','live')
    or (v_kind = 'pack' and exists (select 1 from public.packs pk where pk.id = nullif(p->>'pack_id','')::uuid and pk.ranked));
  v_pb := v_score > coalesce((st.best->>v_kind)::int, 0);
  if v_ranked then
    st.ranked_today := st.ranked_today + 1;
    v_rp := 3 * v_correct + case when v_correct::numeric / v_total >= 0.75 then 6 else 0 end + case when v_pb then 10 else 0 end;
    -- live placement bonus is added by the live match host function, not here
    v_rp := case when st.ranked_today <= 4 then v_rp when st.ranked_today <= 8 then v_rp / 2 else 0 end;
  end if;
  v_xp := round(v_score / 10.0);
  v_coins := 20 + 5 * v_correct;

  if v_kind = 'career' then
    if v_correct >= v_pass and v_held < v_level then
      v_promoted := true;
      update public.career_progress set level = v_level,
        best = best || jsonb_build_object(v_level::text, greatest(coalesce((best->>v_level::text)::int,0), v_correct))
        where student_id = sid and career_id = v_career;
      insert into public.inventory (student_id, item_id, source)
        select sid, g.key || ':' || g.value, 'career'
        from public.career_levels cl, jsonb_each_text(cl.gear) g
        where cl.career_id = v_career and cl.level = v_level and g.value <> 'none'
        on conflict do nothing;
    else
      update public.career_progress set
        best = best || jsonb_build_object(v_level::text, greatest(coalesce((best->>v_level::text)::int,0), v_correct))
        where student_id = sid and career_id = v_career;
      if v_correct >= v_pass then v_coins := v_coins + 40; end if;
    end if;
  end if;

  update public.student_stats set
    rp = rp + v_rp, week_rp = st.week_rp + v_rp, week_start = st.week_start,
    xp = xp + v_xp, coins = coins + v_coins, matches = matches + 1,
    day_streak = case when last_played = v_today then day_streak when last_played = v_today - 1 then day_streak + 1 else 1 end,
    last_played = v_today, ranked_today = st.ranked_today, ranked_day = st.ranked_day,
    best = case when v_pb then best || jsonb_build_object(v_kind, v_score) else best end
  where student_id = sid;

  update public.matches set score = v_score, correct = v_correct, total = v_total,
    rp = v_rp, xp = v_xp, coins = v_coins, promoted = v_promoted where id = v_match;

  return jsonb_build_object('match_id', v_match, 'score', v_score, 'correct', v_correct, 'total', v_total,
    'rp', v_rp, 'xp', v_xp, 'coins', v_coins, 'personal_best', v_pb, 'promoted', v_promoted, 'repeat', false);
end $$;

-- ---------------------------------------------------------------------------
-- Checkpoint tests: questions without answers, scored on the server
-- ---------------------------------------------------------------------------

create or replace function public.start_checkpoint(p_window uuid)
returns table (question_id uuid, prompt text, options jsonb)
language plpgsql security definer set search_path = '' as $$
declare sid uuid := app.current_student_id(); w public.checkpoint_windows%rowtype;
begin
  select * into w from public.checkpoint_windows where id = p_window;
  if not found or w.class_id is distinct from app.current_student_class() or now() not between w.opens_at and w.closes_at then
    raise exception 'test is not open' using errcode = '42501'; end if;
  insert into public.checkpoint_attempts (window_id, student_id) values (p_window, sid) on conflict do nothing;
  return query select q.id, q.prompt, q.options from public.checkpoint_forms f
    join public.questions q on q.pack_id = f.pack_id and q.status = 'approved'
    where f.id = w.form_id order by q.created_at, q.id;
end $$;

create or replace function public.submit_checkpoint(p_window uuid, p_answers jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare sid uuid := app.current_student_id(); att public.checkpoint_attempts%rowtype; a jsonb; q public.questions%rowtype;
begin
  select * into att from public.checkpoint_attempts where window_id = p_window and student_id = sid for update;
  if not found then raise exception 'start the test first'; end if;
  if att.finished_at is not null then return; end if;
  for a in select * from jsonb_array_elements(p_answers) loop
    select qq.* into q from public.questions qq
      join public.checkpoint_forms f on f.pack_id = qq.pack_id
      join public.checkpoint_windows w on w.form_id = f.id
     where w.id = p_window and qq.id = (a->>'question_id')::uuid;
    if not found then raise exception 'question not in this test'; end if;
    insert into public.checkpoint_answers (attempt_id, question_id, picked, correct, ms)
      values (att.id, q.id, (a->>'picked')::smallint,
              (a->>'picked') is not null and (a->>'picked')::int = q.answer,
              greatest(0, least(coalesce((a->>'ms')::int,0), 3600000)))
      on conflict (attempt_id, question_id) do nothing;
  end loop;
  update public.checkpoint_attempts set finished_at = now(),
    score = (select count(*) from public.checkpoint_answers where attempt_id = att.id and correct)
    where id = att.id;
end $$;

-- ---------------------------------------------------------------------------
-- Weekly reset (run by pg_cron every Monday 00:05 America/Jamaica = 05:05 UTC)
-- ---------------------------------------------------------------------------

create or replace function app.weekly_reset() returns void
language plpgsql security definer set search_path = '' as $$
declare v_week date := date_trunc('week', (now() at time zone 'America/Jamaica'))::date;
begin
  insert into public.weekly_results (class_id, week_start, student_id, week_rp, position)
    select st.class_id, ss.week_start, st.id, ss.week_rp,
           row_number() over (partition by st.class_id order by ss.week_rp desc, ss.student_id)
    from public.student_stats ss join public.students st on st.id = ss.student_id
    where ss.week_start < v_week and ss.week_rp > 0
    on conflict do nothing;
  update public.student_stats ss set rp = rp + 25
    from public.weekly_results wr
    where wr.student_id = ss.student_id and wr.week_start = ss.week_start and wr.position <= 3 and ss.week_start < v_week;
  update public.student_stats set week_rp = 0, week_start = v_week where week_start < v_week;
end $$;
-- select cron.schedule('weekly-reset', '5 5 * * 1', $$select app.weekly_reset()$$);

revoke all on function public.submit_match(jsonb), public.link_student(text,text,text),
  public.update_my_profile(jsonb,text,text), public.set_student_pin(uuid,text),
  public.start_checkpoint(uuid), public.submit_checkpoint(uuid,jsonb) from public, anon;
grant execute on function public.submit_match(jsonb), public.link_student(text,text,text),
  public.update_my_profile(jsonb,text,text), public.set_student_pin(uuid,text),
  public.start_checkpoint(uuid), public.submit_checkpoint(uuid,jsonb) to authenticated;
revoke all on function app.weekly_reset() from public, authenticated;
