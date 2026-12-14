# 06 Build plan: phases, prompts and checks

Each phase has a prompt to paste into Claude Code and checks that must pass before the next phase. Commit at the end of every phase. Dates match the action plan: accounts online by 3 January, offline and Newell packs by 17 January, pilot from 18 January 2027.

Must have for the pilot: phases 0 to 7. Nice to have: 8. After the pilot: 9.

---

## Phase 0: Project setup (half a day)

**Paste:**
> Read CLAUDE.md and every file in docs/. Set up the project: Next.js App Router with TypeScript strict, Tailwind, pnpm, ESLint, Vitest, Playwright. Add the Supabase CLI config, copy `supabase/migrations/0001_init.sql` in, and write `scripts/seed.ts` that loads `content/careers.json` (careers, career_levels, one 'career' pack with every career question, approved, source 'core') and `content/questions-core.json` (core packs for reading and maths). Add the scripts listed in CLAUDE.md. Add a GitHub Actions workflow that runs lint, typecheck and tests. Add `.env.example` from docs/04 and make sure `.env.local` is ignored. Port `supabase/tests/rls_and_scoring_smoke.sql` to pgTAP so `supabase test db` runs it. Do not build any screens yet.

**Checks:** `pnpm db:reset && pnpm seed` loads 11 careers and 120 career questions. `supabase test db` passes. CI is green.

---

## Phase 1: Look and feel (1 to 2 days): the visuals are key

**Paste:**
> Read docs/03-visual-design.md and reference/demo.html. Build the design system: Tailwind theme from the tokens, self-hosted Lilita One and Nunito with next/font/local, Button (chunky, pressable), Card, Pill, Badge (rank shield per tier with metallic gradient), ProgressBar, Tabs, BottomNav (phones) and TopNav (desktop). Then port the demo's SVG avatar into React: `<Avatar config crop="full|head|face" pose="stand|celebrate|think" />` with every skin, hair, top, headgear, extra and shoe from the demo, including all career outfits and the new ladder pieces (pilot2, pilot3, captain braid, flight bag, boots, crate, agri polo, agri cap, clipboard, lanyard, teacher shirt, cardigan, book, blazer, folder). Apply the five avatar upgrades in the doc (shading, detail by level, idle breathing, poses, reduced motion). Build the title/loader screen from the doc. Make a `/styleguide` page that shows every component and every outfit at full size and at 52 px.

**Checks:** `/styleguide` renders with no console errors. Every career outfit is recognisable at 52 px. Lighthouse accessibility 95+ on `/styleguide`. Reduced motion stops all movement.

---

## Phase 2: Accounts, classes and joining (2 days)

**Paste:**
> Build teacher sign-up and sign-in (email and password, magic link backup) with Supabase Auth and @supabase/ssr. After sign-up, a teacher picks their school (seeded; Newell High first) and creates a class. Build the Classes and Roster screens from docs/01: add students by nickname, optional private real name, generate a random 3-picture PIN per student with `set_student_pin`, and print login cards (A4, 8 per page: class code, nickname, the three pictures in order). Build the student join flow: anonymous sign-in with Turnstile, class code, tap your nickname, picture PIN pad (9 big pictures), then `link_student`. Wrong PIN shakes and says "Try again"; locked says "Ask your teacher". Then the create-player screen. Student routes live under `src/app/(student)`, teacher routes under `src/app/(teacher)`, each with its own layout and role check in middleware.

**Checks:** A Playwright test signs up a teacher, makes a class with 3 students, prints cards (PDF snapshot), joins as a student on a second browser context, and creates a player. A student session cannot open any `(teacher)` route. A teacher from another school sees none of these students.

---

## Phase 3: The play loop (3 days)

**Paste:**
> Read docs/02-game-rules.md. Write `src/lib/rules/` as pure TypeScript with unit tests for every formula (answer points, RP with the daily cap, tiers and divisions, XP level, coins, quests, weak spots, mastery). Build Lobby, Match, Results and Ranks screens to match the demo and docs/03. A match: fetch approved questions, shuffle options on the device, play with timer or Calm mode, show the explanation after each answer, read-aloud on every question. On finish call `submit_match` with a client_id made at match start, and show the server's numbers (count-up animation, rank-up shield flip). Ranks shows the class board from the `class_board` view (this week and all time) and respects the class board setting. Add daily quests. Keep the race lanes for live matches only; solo runs show a "your best" ghost bar.

**Checks:** Rules tests cover every formula in docs/02 with the worked numbers (3 right of 4 with timer 25 s and answers at 5 s, 5 s, 0.5 s gives 440 points and 25 RP on a first match). The ninth ranked match of a day gives 0 RP. Results on screen equal the database row.

---

## Phase 4: Careers, ladders and the locker (2 days)

**Paste:**
> Build Careers, Career guide and Locker from docs/01 and the demo. The guide shows the 7-step path: skills now (mastery from topic_stats), the ladder (every level with its outfit preview, pass mark, skill gate status and Practise these skills button), CSEC subjects, CAPE subjects, getting into university, training after school, first job, then the counsellor note. Career levels play 6 questions from that level, call `submit_match` with kind 'career', and on promotion run the promotion ceremony from docs/03. Locker: style tab, cosmetics by category with the shop (add a `buy_item(item_id)` security definer function that checks price and coins), career outfits (wear the current level's full outfit), titles earned. Dream job: pick on the guide, saved through `update_my_profile`.

**Checks:** A student with 3 pilot skill points can play level 1, cannot play level 3 before level 2, and sees the skill gate message for level 3 until Time and Speed reach 70% over 4 answers. Promotion adds the right items. A student cannot wear an item they do not own (server refuses).

---

## Phase 5: Teacher packs and progress (3 days)

**Paste:**
> Build Build a pack: paste text, upload a PDF (extract text server side) or a photo of a page (send to Claude for transcription), choose grade and count, then a route handler calls the Anthropic API (model from ANTHROPIC_MODEL) with the prompt rules in docs/02 and returns drafts validated by a Zod `QuestionDraft` schema. Teachers edit every field, approve one by one or all, and set learn-first key points. Packs screen: assign with a due date, ranked or practice, visible or hidden. Class rules screen for the class settings. Progress screen: per student and per class (topic heatmap, not played this week), CSV export. Lobby shows assigned packs first with due dates.

**Checks:** No draft reaches a student until approved. A pack hidden by the teacher disappears from student devices on next sync. The AI route refuses students and is rate limited. CSV export opens cleanly in Excel and Google Sheets.

---

## Phase 6: Offline (2 days)

**Paste:**
> Read docs/05-offline-and-lan.md. Add Serwist for the app shell, fonts and avatar code. Cache the student's playable questions and profile in Dexie after sign-in and after each sync. Play matches offline using the shared rules code, put each finished match in an outbox with its client_id, and sync with the backoff and error rules in the doc. Show a small offline chip in the header and "Saving when you're back online" on results. Career promotions earned offline show as pending until confirmed. The title screen's progress bar reflects the real cache download.

**Checks:** Playwright with the network cut: play two matches, restore the network, both appear once in the database. Sending the same outbox item twice changes nothing. A rule error drops the item and logs it. First load of a student route is under 300 KB JS gzipped.

---

## Phase 7: Checkpoint tests and the pilot report (1 to 2 days)

**Paste:**
> Build the Checkpoints screen for teachers: create Form A and Form B from their own past questions (a 'checkpoint' pack each, no AI), assign students to pilot or comparison group and to form order (half A first, half B first), open a test window, watch who finished. Build the student test screen from docs/01 (no timer pressure, no points, no explanations, no sound) using `start_checkpoint` and `submit_checkpoint`. Add the pilot export: one row per student per checkpoint with group, form, week, score, score by topic, matches played between checkpoints, total minutes played. Anonymise with a stable code instead of nickname.

**Checks:** The device never receives `answer` for checkpoint questions (inspect network responses in Playwright). Students cannot see checkpoint questions outside an open window. The export matches the database.

---

## Phase 8: Cup and ideas box (3 days, nice to have)

**Paste:**
> Build the Cup from docs/01 and docs/02: class Cup and friendly first, school Cup after. Teachers create a Cup, invite classes (invites need the other teacher's approval, students never invite), pick teams of 4, schedule matches. Live match: Supabase Realtime channel per cup match, host teacher's screen drives rounds, team members answer on their phones, buzzer round uses a `cup_buzz` security definer function that locks the first correct buzz, classmates play the crowd round. Then the ideas box: post (filtered for phone numbers, emails, links and bad words), vote, teacher approval and status.

**Checks:** Two teachers in different schools can run a friendly only after both approve. A student cannot buzz for the other team or twice. Unapproved ideas are invisible to classmates.

---

## Phase 9: Classroom hub (after the pilot unless time allows)

Build `hub/` from docs/05, including `app.score_match` and `submit_hub_results`.

---

## Before the first student plays

- Run the smoke tests and the Playwright suite against the production project.
- Remove the demo data: `pnpm demo:remove` shows what will go, then `pnpm demo:remove --yes` deletes it and checks nothing is left. Run it again and every count should be 0.
- Check Supabase advisors (security and performance) and fix every warning.
- Confirm anonymous sign-ins have Turnstile, email templates are branded, and the region is US East.
- Print consent forms and login cards. Load the Newell question packs and check every question by hand.
- Back up: enable daily backups (or a weekly `pg_dump` to storage on the free plan).
