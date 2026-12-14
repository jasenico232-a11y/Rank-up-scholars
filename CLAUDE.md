# RankUp Academy: rules for Claude Code

RankUp Academy is a ranked classroom learning game for Jamaican high school students. Teachers upload their lessons, the game turns them into short matches, and students climb a league, earn career outfits and learn which CSEC and CAPE subjects lead to the job they want. The first pilot runs at Newell High School, St. Elizabeth, from January 2027, and it has to prove one thing: that grades go up.

Read these before you write code, in this order:

1. `docs/01-product.md`: who uses it, every screen, every flow
2. `docs/02-game-rules.md`: the exact maths for points, ranks, ladders, Cup and tests
3. `docs/03-visual-design.md`: how it must look and move
4. `docs/04-data-and-security.md`: tables, row level security, privacy
5. `docs/05-offline-and-lan.md`: how it keeps working without internet
6. `docs/06-build-plan.md`: the phases, in order, with acceptance checks

`reference/demo.html` is the working single-file demo. Treat it as the source of truth for look, feel, avatar art and game content. Port its ideas; do not copy its architecture (it keeps everything in localStorage and fakes opponents with bots).

`content/*.json` holds the seed content exported from the demo: 11 careers with guides, CSEC and CAPE subjects, career ladders and 120 career questions, plus core reading and maths questions and the cosmetics list.

## Stack (do not swap without asking)

- Next.js (App Router) with TypeScript in strict mode, deployed on Vercel
- Tailwind CSS with the tokens in `docs/03-visual-design.md`, no component kit that brings its own look
- Supabase: Postgres, Auth (anonymous sign-in for students, email for teachers), Realtime, Edge Functions
- Zod for every input that crosses a boundary
- Dexie (IndexedDB) for the offline cache and answer queue; Serwist for the service worker
- Vitest for logic, Playwright for flows
- Anthropic API, server side only, for turning teacher notes into question drafts

## Non-negotiables

1. **The server scores everything.** The client sends what the student picked and how long it took. Correctness, rank points, coins, XP, ladder promotions and test scores are computed on the server (database functions or route handlers). A student must not be able to award themselves points by editing a request.
2. **Row level security on every table, from the first migration.** No table ships without RLS enabled and policies written. Use the helper functions in `supabase/migrations/0001_init.sql`.
3. **The service role key never reaches the browser and never goes in Git.** Only server code (route handlers, edge functions) reads it, from environment variables.
4. **Children's privacy.** Students are known by a nickname the teacher approves. No real names on public boards, no photos, no free text chat between students, no contact details for students. Follow `docs/04-data-and-security.md` and the Jamaica Data Protection Act 2020 notes there.
5. **Teachers stay in charge.** Teachers approve AI-drafted questions before students see them, approve every Cup entry and invite, approve ideas before they show, and can switch any feature off for their class.
6. **Works on a cheap Android phone on bad data.** Budget: first load under 300 KB of JavaScript (gzipped) on student routes, playable offline after the first visit, every tap target at least 44 px.
7. **Tests are separate from the game.** Checkpoint tests (used to measure the pilot) never show answers on the device, never give rank points, and never use AI-made questions.

## How to work

- Build in the phase order of `docs/06-build-plan.md`. Finish a phase's acceptance checks before starting the next.
- Put game rules in one pure module (`src/lib/rules/`) with unit tests, and call the same rules from the database functions' specs. When a rule in `02-game-rules.md` and the code disagree, the doc wins; flag it.
- Keep files under about 300 lines. Split by feature: `src/features/<name>/`.
- Every server action and route handler: validate with Zod, check the caller's role, return typed errors.
- Write the migration, then the RLS policies, then a test that proves a student cannot read another class's data.
- After each phase, run `pnpm lint && pnpm typecheck && pnpm test && pnpm e2e` and fix what fails before reporting done.
- Writing style for any copy the user sees: plain words for a 12 to 16 year old reading at a primary level, short sentences, no em dashes or en dashes.

## Commands

```
pnpm dev          # local app
pnpm test         # vitest
pnpm e2e          # playwright
pnpm db:reset     # supabase db reset (local), runs migrations and seed
pnpm db:types     # supabase gen types typescript --local > src/lib/db/types.ts
pnpm seed         # loads content/*.json into the local database
```
