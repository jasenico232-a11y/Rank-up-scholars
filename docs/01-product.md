# 01 Product: who, what, every screen

## The problem it solves

Many students at schools like Newell High are behind in reading and maths, believe they "can't learn", and leave early. They already play Free Fire, PUBG and Roblox. RankUp borrows what keeps them in those games (ranks, squads, outfits, a reason to come back tomorrow) and points it at their lessons and at a real career. The teacher stays the teacher: the game is homework, revision and a reward, never a replacement for the lesson.

## People and roles

| Role | How they sign in | What they can do |
| --- | --- | --- |
| Student | Class code, pick their nickname, picture PIN (3 of 9 pictures). Anonymous Supabase session underneath. | Play, see their own progress, see class boards (nicknames only), climb career ladders, dress their player, enter Cup matches their teacher approved, post ideas (teacher approves before others see them) |
| Teacher | Email and password (magic link as backup) | Create classes and rosters, print login cards, upload notes, approve questions, assign packs, set class rules, see every student's progress, run Cup, run checkpoint tests, approve ideas |
| School admin (later) | Email | See all classes in the school, approve school vs school Cups. In the MVP a teacher with `is_school_admin` does this. |
| Project owner (Jason) | Email | Supabase dashboard only. No special screens in the MVP. |

Parents do not get accounts in the MVP. They get a printed consent form and a printed progress slip the teacher can print from the class page.

## The core loop (student)

1. Open the site on a phone or a lab computer. Title screen loads (it doubles as the offline download step).
2. Lobby shows: their player, rank badge, today's quests, dream job card, and what the teacher assigned.
3. Play a match: 8 questions (6 in career missions), a timer they can turn off in Calm mode, an explanation after every answer.
4. Results: rank points, coins, XP, which topics they missed, and one clear "next thing to do".
5. Skill points from right answers unlock career level 1. Passing career levels earns outfit pieces that get more realistic each level.
6. Weekly league resets on Monday so a student who started late can still top the week.

## Screens

Keep the demo's look (see `reference/demo.html`). The list below is what must exist in the MVP.

### Student

| Screen | Must show | Notes |
| --- | --- | --- |
| Title / loader | Player head racing along a progress bar, real loading steps ("Getting your class", "Saving lessons for offline"), "Tap to play" | First visit waits for a tap; later visits close on their own. Respect reduced motion. |
| Join | Class code, nickname list, picture PIN pad | Big buttons; reads instructions aloud if read-aloud is on |
| Create player | Skin, hair, hair colour, eyes, mouth, face, earrings, starter outfit | Port the demo's avatar parts |
| Lobby | Player on a stage, rank card, dream job card, assigned packs first, game modes, daily quests | Assigned work sits above free play |
| Brief | For teacher packs with "learn first" on: the key points, read-aloud button | For career levels: level title, the job situation, pass mark, skill gate status |
| Match | Question, 2 to 4 options with A to D colours, timer bar (off in Calm), streak, race lanes showing classmates' live progress in live matches | No race lanes in solo runs; show "your best" ghost instead |
| Results | Score, rank change, rewards, missed topics, retake / next level / weak spots button | |
| Ranks | Tier badge and division, how ranks work, boards: class (this week), class (all time), school (classes) | Teacher can switch boards to "private" (students see only their own spot) |
| Careers | 11 career cards with level x of y | Teacher career included |
| Career guide | A day in the job, fit check (3 questions), 7-step path: skills now, ladder, CSEC, CAPE, getting into university, training, first job | Shows the "check with your guidance counsellor" note |
| Locker | Style tab, item categories, career outfits, titles earned | Career outfits cannot be bought |
| Cup | Cups the class is in, bracket, next match time, team of 4 | Only Cups the teacher entered |
| Ideas box | Post an idea (category plus 140 characters, filtered), vote, see status | Hidden from others until the teacher approves |
| Checkpoint | Test mode screen: no timer pressure display, no points, no explanations, "Your teacher will share results" | Only visible when a teacher opens a test window |

### Teacher

| Screen | Must show |
| --- | --- |
| Classes | List of classes, join code, student count, active this week |
| Roster | Add students by nickname (and a private real name only the teacher sees), print login cards with picture PINs, reset a PIN, move to another class, archive |
| Build a pack | Paste or upload notes (text, PDF, photo of a page), pick grade and question count, generate drafts with AI, edit every question, approve, set "learn first" key points |
| Packs | Assign to class with a due date, practice only (no rank points) or ranked, visible or hidden |
| Class rules | Timer length or off, board mode (full / class only / private), shop on/off, read-aloud default, lock free play during class time |
| Progress | Per student: matches, accuracy by topic, weak spots, last played, ladder levels. Per class: topic heatmap, who has not played this week. Export CSV. |
| Cup | Create class Cup (house cup style), enter a school Cup, approve or decline invites, pick teams of 4, schedule matches, run live buzzer rounds |
| Checkpoints | Open a test window (Form A or B), see who finished, see scores by topic, export for the pilot analysis |
| Ideas | Approve, mark "Teacher likes it / Being built / Added", hide |
| Career groups (later) | Not in the MVP. Leave a `group` field ready. |

## Key flows

### Student joins for the first time
1. Teacher creates the class, adds nicknames, prints login cards (class code plus each student's 3-picture PIN).
2. Student opens the site, enters the class code, taps their nickname, enters the PIN.
3. Server checks the PIN hash, links this device's anonymous user to the student record, and returns the student's profile.
4. Five wrong PINs lock that student for 15 minutes and show "Ask your teacher".

### Teacher builds a pack from notes
1. Teacher pastes notes or uploads a file. Server extracts text (PDF text or OCR of a photo).
2. Server sends the text to the Anthropic API with the question-writing prompt in `docs/02-game-rules.md` and gets JSON drafts back.
3. Drafts are validated with Zod (4 options, one answer, explanation, topic, reading level). Bad ones are dropped.
4. Teacher edits and approves. Only approved questions reach students. Each question stores who approved it.

### Career level
1. Student reaches 3 skill points in a career (right answers to that career's questions in any mode). Level 1 unlocks.
2. Level brief shows the situation, pass mark and any skill gate.
3. Student plays 6 questions drawn from that level's set. Pass: promoted, outfit piece added to the locker. Fail: explanations, retake with a fresh shuffle.
4. Levels 2 to 4 need the level before, and levels 3 and 4 also need the school skills behind the job (the skill gate).

### Cup (class vs class, school vs school)
1. A teacher creates a Cup or enters one. School vs school Cups need both teachers to approve. Students cannot invite anyone.
2. Each class picks a team of 4. The rest of the class plays in the "crowd" round and their accuracy adds bonus points to the team.
3. Matches: a team round (each member answers 3), a buzzer round (first correct answer), sudden death if tied.
4. Results go on the Cup page and into class points.

### Checkpoint test
1. Teacher opens a window for Form A (week 0) or Form B (week 8). The pilot class and the comparison class take the same form.
2. Students answer on the device. Answers are sent to the server; the device never has the key.
3. Teacher sees scores by topic. The pilot report compares week 0 and week 8 for both groups.

## What is out of the MVP

Career worlds, career groups and networks, real-life prizes, science fair projects, parent accounts, chat of any kind, a store app, an LLM trained on our data. They are in the plan for after the pilot. Do not build them, but do not block them: keep `group` on students and `prize` tables out of the schema for now.
