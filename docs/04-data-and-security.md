# 04 Data and security

The schema, policies and scoring functions are in `supabase/migrations/0001_init.sql`. It has been run against Postgres 16 with the smoke test in `supabase/tests/` and every check passed: students cannot read other classes, other students' results, PIN data or checkpoint answers; they cannot write their own points; career levels and skill gates are enforced on the server; offline retries are safe.

## Tables at a glance

| Area | Tables | Who writes |
| --- | --- | --- |
| People | schools, teachers, classes, class_teachers, students, student_private, student_sessions | Schools: project owner (dashboard). The rest: teachers, plus `link_student()` |
| Content | careers, career_levels, packs, questions, assignments | Seed script for core and career content; teachers for their packs |
| Results | student_stats, matches, match_answers, topic_stats, career_progress, inventory, weekly_results | Only `submit_match()`, `link_student()` and `app.weekly_reset()` |
| Cup | cups, cup_entries, cup_invites, cup_matches | Teachers (host and entered classes) |
| Ideas | ideas, idea_votes | Students post and vote; teachers approve |
| Tests | checkpoint_forms, checkpoint_windows, checkpoint_attempts, checkpoint_answers | Teachers set up; students only through `start_checkpoint()` and `submit_checkpoint()` |

## Functions the app calls

| Function | Caller | Does |
| --- | --- | --- |
| `link_student(join_code, nickname, pin)` | Student device after anonymous sign-in | Checks PIN (bcrypt), locks after 5 misses for 15 minutes, links the device, creates stats and starter items. Returns the student id, or null for a wrong PIN. |
| `set_student_pin(student, pin)` | Teacher | Sets a new picture PIN like `4-1-7` (three of nine pictures) |
| `update_my_profile(avatar, dream_job, title)` | Student | Changes look, dream job and title; refuses items and titles not earned |
| `submit_match(payload)` | Student (online or when the queue syncs) | Scores answers from the stored keys, applies all rules in `02-game-rules.md`, promotes on career levels, idempotent by `client_id` |
| `start_checkpoint(window)` / `submit_checkpoint(window, answers)` | Student | Serves test questions without answers; scores on the server |
| `app.weekly_reset()` | pg_cron, Mondays 05:05 UTC | Writes `weekly_results`, gives the top 3 per class +25 RP, zeroes `week_rp` |

Still to write (phase 4 and 5 in the build plan): `start_live_match` / `live_answer` for teacher-run class matches with placement bonus, `cup_buzz` for the buzzer round, `buy_item` for the shop, `claim_quest`.

## Rules for new code

1. Every new table: `enable row level security` in the same migration, policies for select and for each write, and a smoke test line proving another class cannot see it.
2. Policies that need to look at another protected table call a `security definer` helper in the `app` schema with `set search_path = ''`. Two tables whose policies query each other directly will recurse (this happened with cups and cup_entries; the helpers `app.hosts_cup` and `app.can_see_cup` fix it).
3. Anything that changes points, coins, levels or inventory is a `security definer` function that starts by checking `app.current_student_id()` or the teacher's role.
4. Use column grants to hide sensitive columns (see `students.pin_hash`).
5. The service role key is only for the seed script, the AI drafting route and admin tasks, all server side. Never import it in a file under `src/app/(student)` or any client component. Add a lint rule that fails the build if `SUPABASE_SERVICE_ROLE_KEY` appears in client bundles.
6. Turn on Supabase anonymous sign-ins and add Cloudflare Turnstile (CAPTCHA) to them, so bots cannot create endless anonymous users.
7. Rate limits: `link_student` locks after 5 misses; the AI drafting route allows 20 drafts per teacher per hour; idea posts 3 per student per day.

## Accepted risk (and why)

During normal play the device holds the answer keys so the game works offline. A determined student could read them. The server still scores every answer, gives no speed bonus under 0.8 seconds, caps ranked matches per day, and the checkpoint tests (the only scores that measure the pilot) never send keys to the device. That trade is fine for a classroom game. Revisit if prizes with real value arrive.

## Privacy (Jamaica Data Protection Act 2020)

The Act applies to schools and to us as the processor of students' personal data. Build to these rules and keep them in the teacher's setup screen and the consent form:

- **Collect the minimum.** Nickname, class, avatar, game results. The real name sits in `student_private`, visible only to that class's teachers, and is optional. No date of birth, address, phone, email or photo for students.
- **Consent.** A parent or guardian signs a paper consent form before a student plays; the teacher marks `consent_status = 'given'`. Students in the measured pilot also need consent for their test scores to be used in the report (anonymised).
- **Purpose.** Data is used to teach, to show progress to the student and teacher, and (anonymised) to report whether the pilot worked. Never sold, never used for ads.
- **Access and deletion.** A teacher can export a student's data (CSV) and archive or delete the student. Deleting a student cascades to every result table.
- **Retention.** Archive classes at the end of the school year; delete archived student data after 12 months unless the school asks otherwise.
- **Location.** Pick a Supabase region close to Jamaica (US East). Note this in the consent form ("stored securely on servers in the United States").
- **Children's safety.** No chat, no friend requests, no free text other than ideas (140 characters, filtered for contact details and bad words, hidden until a teacher approves).

## Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=        # or the publishable key
SUPABASE_SERVICE_ROLE_KEY=            # server only, never NEXT_PUBLIC_
ANTHROPIC_API_KEY=                    # server only
ANTHROPIC_MODEL=                      # set to a current Claude model id
TURNSTILE_SECRET_KEY=                 # server only
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
```

`.env.local` is in `.gitignore` from the first commit.
