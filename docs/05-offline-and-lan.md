# 05 Offline and classroom network play

Rural St. Elizabeth means patchy data and shared lab computers. The game must keep working with no internet and sync later without losing or double-counting anything.

## Three ways to play

| Mode | When | How it works |
| --- | --- | --- |
| Online | Phone with data, school Wi-Fi with internet | Talks to Supabase directly. Live class matches and Cup use Supabase Realtime. |
| Offline | No signal at home or on the bus | Plays from the cached packs. Answers queue on the device and sync when the signal returns. |
| Classroom hub (LAN) | Lab or classroom with Wi-Fi but no internet | The teacher's laptop runs the hub. Student devices on the same Wi-Fi play live matches and checkpoint tests through it. The hub syncs to Supabase when it gets internet. |

Build Online first, then Offline, then the Hub (see `06-build-plan.md`). The hub is a stretch goal for the pilot; offline is not.

## Offline (every student device)

- Service worker (Serwist) precaches the app shell, fonts and avatar code on first visit. The title screen's progress bar shows this real download.
- After sign-in, the app stores in IndexedDB (Dexie):
  - the student's profile, stats, inventory, career progress, topic stats
  - every approved question the student may play: core packs, career levels they can reach, assigned teacher packs
  - the class settings
- A match played offline is scored locally with the same `src/lib/rules` code so the student sees their result at once, marked "Saving when you're back online".
- Each finished match goes into an `outbox` table: `{client_id, payload, created_at, tries}`. `client_id` is a UUID made when the match starts.
- Sync runs when the app starts, when the browser fires `online`, and every 60 seconds while online. It sends each outbox item to `submit_match` in order, oldest first. The server result replaces the local estimate. If the server's numbers differ (for example, the daily RP cap), the server wins and the lobby updates quietly.
- If a call fails with a network error, keep it and back off (1, 2, 5, 15 minutes). If it fails with a rule error (for example, "skill gate not met"), drop it from the outbox, keep XP and coins out, and log it for the teacher. Never retry rule errors forever.
- Career promotions earned offline show as "Promotion pending" until the server confirms, so a student is never told they earned something and then lose it.
- Checkpoint tests never run offline (they need the server or the hub to keep keys off the device).

## Classroom hub (teacher laptop)

A small Node app (`hub/`) the teacher starts from a desktop shortcut. Keep it simple:

- Serves the same Next.js static build plus a tiny API on `http://<laptop-ip>:8080`. Shows a QR code and a short address on screen for students to open.
- Before class (with internet) the teacher presses "Get ready": the hub downloads the class roster, packs, checkpoint form and current stats from Supabase using the teacher's login (not the service role key).
- During class it runs live matches and checkpoint tests in memory with WebSockets, using the shared rules code. Students sign in with the class code and picture PIN as usual; the hub checks PINs against hashes it downloaded for this class only.
- After class, when internet returns, the hub uploads with the teacher's login through one new function, `submit_hub_results(class_id, results)`. It checks the caller teaches that class and that every student in the batch belongs to it, then runs the same scoring code as `submit_match` for each match (move that code into a shared internal function, `app.score_match(student_id, payload)`, so the two can never drift). Results carry `client_id`s so re-uploading is safe.
- Data on the laptop is encrypted at rest (a key derived from the teacher's password) and wiped after a successful upload.

If the hub is not ready by January, run live matches only when the lab has internet, and run checkpoint tests online. Note this in the pilot report.

## Sync conflicts

| Case | Rule |
| --- | --- |
| Same match uploaded twice | `client_id` makes the second call return the stored result |
| Student played on two devices offline | Both matches count; daily RP cap applied in arrival order |
| Teacher retired a question the student answered offline | The answer is rejected with "question not available"; drop that match from the outbox and tell the student "Your teacher changed this lesson" |
| Clock wrong on the device | Server uses its own time for daily caps and weeks; `played_at` is capped at now |
