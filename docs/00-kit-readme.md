# RankUp Academy: Claude Code build kit

Everything Claude Code needs to build the real RankUp Academy website from the demo.

## What is in here

| File | What it is |
| --- | --- |
| `CLAUDE.md` | The rules Claude Code reads first: stack, non-negotiables, how to work |
| `docs/01-product.md` | Every screen and flow for students and teachers |
| `docs/02-game-rules.md` | The exact maths: points, ranks, ladders, Cup, tests, AI drafts |
| `docs/03-visual-design.md` | Colours, type, the avatar system, animations, sound, speed budget |
| `docs/04-data-and-security.md` | Database, security rules, privacy and the Data Protection Act |
| `docs/05-offline-and-lan.md` | Offline play and the classroom hub |
| `docs/06-build-plan.md` | Nine phases, each with a prompt to paste and checks to pass |
| `supabase/migrations/0001_init.sql` | The full database with row level security and server scoring, tested |
| `supabase/tests/` | The security and scoring smoke test |
| `content/` | All 11 careers (guides, CSEC, CAPE, university entry, ladders, 120 questions), core questions, cosmetics |
| `reference/demo.html` | The working demo, for look and feel |

## How to use it

1. Make a new GitHub repo called `rankup-academy` and put this whole folder in it as the first commit.
2. Create the Supabase project (region US East). Turn on anonymous sign-ins. Keep the service role key somewhere safe; it never goes in the repo.
3. Open the repo in Claude Code and say: "Read CLAUDE.md and all of docs/, then start Phase 0 from docs/06-build-plan.md."
4. When a phase finishes, check its list in `06-build-plan.md` yourself (or ask Claude Code to show you each check passing), commit, then paste the next phase's prompt.
5. Do not skip ahead to the Cup before Phase 7. The pilot needs accounts, play, careers, teacher packs, offline and the tests; the Cup is a bonus.

## The order that matters for Newell

Phases 0 to 3 by 3 January (accounts online and playable), 4 to 7 by 17 January (careers, packs, offline, tests), pilot from 18 January.
