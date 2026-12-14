# 02 Game rules: the exact maths

All of this lives in `src/lib/rules/` as pure functions with unit tests, and the same numbers are used by the database scoring functions. Change a number here first, then in code.

## Match types

| Type | Questions | Timer | Gives rank points (RP)? | Where questions come from |
| --- | --- | --- | --- | --- |
| Ranked run (solo) | 8 | 25 s default, teacher can set 15 to 60 or off | Yes | Core banks plus ranked teacher packs |
| Practice | 8 | Off | No (XP and coins only) | Any pack marked practice |
| Weak spots | 8 | Off | No | Topics the student missed most (see "weak spots") |
| Teacher pack | Pack length (5 to 15) | Teacher setting | Only if the pack is ranked | That pack |
| Live class match | 8 | Teacher setting | Yes, with placement bonus | Teacher picks the pack |
| Career level | 6 | Off | No | That career level's set |
| Cup match | See Cup | Buzzer | Class points, not RP | Cup pack |
| Checkpoint test | Form length | Off | Never | Locked test form |

## Points for one answer

```
correct:   100 + speedBonus + streakBonus
speedBonus  = timerOn ? round(50 * secondsLeft / timerSeconds) : 25
streakBonus = min(80, 20 * (streak - 1))      // streak counts this answer
wrong or timeout: 0, streak resets to 0
```

The server recomputes `secondsLeft` from the time it served the question and the answer timestamp. If the client time and server time differ by more than 3 seconds, use the server time.

## Rank points (RP) per match

The demo ranks you against bots. The real game has no bots, so RP must come from your own performance, with a small bonus when you play live against classmates.

```
rp = 3 * correct
   + (accuracy >= 0.75 ? 6 : 0)
   + (personalBestForThisMode ? 10 : 0)
   + livePlacementBonus           // live class matches only: [12, 9, 7, 5, 3] for places 1 to 5, else 1
```

Anti-grind rule: a student's first 4 ranked matches each day earn full RP. Matches 5 to 8 earn half (round down). After 8, RP is 0 for the day (XP and coins still count). This stops one student grinding all night and keeps the board about learning.

RP never goes down from a match. Students do not lose rank for wrong answers; they just gain less.

## Tiers and divisions

```
tier      = min(5, floor(rp / 300))            // Bronze, Silver, Gold, Platinum, Diamond, Legend
inTier    = rp - tier * 300
division  = tier == 5 ? none : ['III','II','I'][min(2, floor(inTier / 100))]
progress  = tier == 5 ? 100 : inTier % 100     // percent to next division
```

Tier colours: Bronze #d0844e, Silver #c4d0db, Gold #ffc93c, Platinum #4fd8c8, Diamond #86bcff, Legend #ff5d4a.

## Weekly league

- Week starts Monday 00:00 Jamaica time (UTC−5, no daylight saving).
- `week_rp` is the RP earned this week. Class board "This week" sorts by `week_rp`.
- On reset, the top 3 in each class get +25 RP and a "Top 3 last week" banner. Store each week's result in `weekly_results` for the teacher.
- Ties: more correct answers this week wins, then earlier time to reach the score.

## XP, levels, coins

```
xp     = round(matchScore / 10)
level  = 1 + floor(sqrt(totalXp / 60))
coins  = 20 + 5 * correct            // practice and ranked
careerPassRepeat = +40 coins         // passing a level you already hold
```

Coins buy cosmetics only (hoodies, headgear, extras, kicks). Prices are in `content/cosmetics.json`. Career outfits, titles and badges cannot be bought. Teacher can switch the shop off.

## Daily quests

Six quests reset at 00:00 Jamaica time: finish 2 matches, get 12 right, hit a 3 answer streak, answer 3 questions for your dream job, play a weak spots match, play a Cup match (only if the class is in a Cup). Each pays 30 coins. All six pays a 50 coin bonus. Day streak: playing on consecutive days adds 1; missing a day resets to 1.

## Weak spots

For each topic: `misses` goes up by 1 for a wrong answer and down by 1 for a right one (never below 0). Weak spots mode pulls from the 3 topics with the most misses, mixing in one known-good topic so the match is not demoralising. A topic leaves the list when misses reach 0.

## Topic mastery (shown on guides and teacher reports)

```
mastery(topic) = attempts >= 3 ? round(100 * correct / attempts) : null   // "not tried" below 3
```

The MVP counts all attempts (the `topic_stats` table). After the pilot, switch to the last 30 attempts per topic so old mistakes stop counting.

## Career skill points and ladders

- A right answer to a question tagged with career `c` gives 1 skill point in `c`.
- Level 1 unlocks at 3 skill points.
- Each career has up to 4 levels (`content/careers.json`). Pilot, Farmer and Teacher have 4 now; the rest have level 1 and get levels 2 to 4 before the pilot ends.

| Level | Pass mark | Extra gate |
| --- | --- | --- |
| 1 | 4 of 6 | none |
| 2 | 5 of 6 | must hold level 1 |
| 3 | 5 of 6 | level 2, plus skill gate: at least 70% across the named topics, from at least 4 attempts |
| 4 | 5 of 6 | level 3, plus skill gate: at least 70% across the named topics, from at least 6 attempts |

- Passing a level for the first time: promote, add that level's gear to the inventory, set the title.
- Retakes are unlimited and use a new shuffle. Store the best score per level.
- Outfit realism climbs with level, and the art must follow it. Example, pilot: cadet cap, then a white shirt with 2 gold stripes, then 3 stripes and wings, then 4 stripes, captain's cap with gold braid on the peak, and a flight bag. Teacher: staff lanyard, then shirt and tie with glasses, then a department cardigan with a textbook, then a principal's blazer with a crest pin and a folder.
- Titles: the student's shown title is the highest level they hold in their dream job, else their highest level anywhere.

## Cup

- Teams of 4 per class. The teacher picks them; rotate so different students play.
- Round 1, team round: each member answers 3 questions in turn. 100 per correct answer.
- Round 2, buzzer: 6 questions. First correct answer from either team gets 150. A wrong buzz locks that team out of that question.
- Crowd bonus: classmates who are not on the team answer the same 9 questions on their own phones; the class's crowd accuracy times 100 is added to the team.
- Tie: sudden death questions until one team is right and the other is wrong.
- Formats: class Cup (4 or 8 classes, knockout), school Cup (8 schools, knockout, both teachers approve each match), friendly (one match, no bracket).
- A Cup win gives class points (+50), a trophy to each team member's profile, and nothing that changes RP.

## Checkpoint tests (pilot measurement)

- Two parallel forms, A and B, built from the same topic list with matched difficulty. Counterbalance: half the pilot class and half the comparison class take A in week 0 and B in week 8; the other halves do the reverse.
- 20 to 30 questions, no timer, no explanations, no points, no streaks, no sound, no race lanes.
- Questions come only from the teacher's past tests and CSEC-style items the teacher checked. Never AI-written.
- The device gets the question text and options only. The server scores.
- Store each answer, the time taken and the form. Export per student: total, by topic, form, group (pilot or comparison).

## AI question drafts (teacher packs)

Server only. Model and key come from environment variables. Prompt rules:

- Use only facts in the teacher's notes; if the notes do not support a question, do not write it.
- 4 options (true/false allowed), exactly one correct, the wrong options believable.
- Explanation of one or two short sentences a 12 year old can read.
- Tag each question with a topic name taken from the notes.
- Reading level: short sentences, everyday Jamaican context where it fits (farming, markets, taxis, church, cricket), no slang that would confuse a test marker.
- Output JSON that matches the `QuestionDraft` Zod schema. Retry once on invalid JSON, then show the teacher what failed.

Every draft is `status = 'draft'` until a teacher approves it.

## Context for St. Elizabeth packs

Questions should sound like the students' lives, not only farm lessons: family farms and markets, Black River and Santa Cruz, taxis and buses, prices in J$, weather and drought, hurricanes, church, sports, phones and data plans. Keep numbers realistic for 2027.
