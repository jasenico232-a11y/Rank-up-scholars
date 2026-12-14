# 03 Visual design: how it looks, moves and sounds

The demo already has the right mood. The real build keeps it and pushes it further: it should feel like a game lobby a teenager would screenshot, not a school website.

## Art direction: "Caribbean night match"

- A deep teal night sky as the base, with warm sunrise accents (gold, coral) that mean reward, and cool cyan that means correct or progress.
- Bold, chunky headings like a game title card. Friendly rounded body text that is easy to read for weak readers.
- Players are full-body characters on a lit stage, always the hero of the screen.
- Local, not generic: backgrounds, question context and names come from Jamaica (St. Elizabeth hills, a red-dirt farm road, a Kingston classroom, Norman Manley airport at night). No stock-photo people. No flags or crests of real schools without permission.
- Every reward is a moment: rank-ups, promotions and Cup wins get a short celebration. Everything else stays calm and fast.

## Tokens

```css
:root {
  color-scheme: dark;
  --bg: #091820;        /* page */
  --panel: #14323b;     /* cards */
  --panel-2: #1b414c;   /* raised rows, inputs */
  --line: #265663;      /* borders */
  --ink: #f1f8f7;       /* main text */
  --mute: #a3c6c6;      /* secondary text, min 4.5:1 on --panel */
  --gold: #ffc93c;      /* rewards, next step, dream job */
  --coral: #ff5d4a;     /* primary action, live */
  --cyan: #3ee0c8;      /* correct, progress, done */
  --violet: #a78bff;    /* titles, cosmetics */
  --bad: #ff7b8a;       /* wrong, errors (never the only signal) */
  --radius-card: 22px;
  --radius-btn: 14px;
  --shadow-btn: 0 4px 0 rgba(0,0,0,.35);   /* chunky "pressable" buttons */
}
```

Answer option colours A to D: coral, gold, cyan, violet, always with the letter too so colour-blind students can follow.

Tier colours are in `02-game-rules.md`. Career colours are in `content/careers.json`.

## Type

- Display: Lilita One (headings, numbers on the results screen, rank labels).
- Body: Nunito 500, 700, 800, 900.
- Self-host both with `next/font/local` so they work offline. Do not load from Google at runtime.
- Sizes (mobile first): h1 34 to 40 px, h2 24 px, body 17 px, small 14 px. Never below 14 px. Line height 1.45 for body.
- Question text 20 to 22 px on phones. Weak readers need room.

## Layout

- Mobile first at 360 px wide. Two columns from 820 px (player panel left, content right), three where the demo has them.
- One primary action per screen, in coral or cyan, bottom of the card on phones and within thumb reach.
- Bottom tab bar on phones (Play, Ranks, Cup, Careers, Locker). Top bar on desktop. Do not use `backdrop-filter` on the header (it broke fixed positioning in the demo).
- No sub-headers that only repeat what the content already says. Let the content explain itself.

## The player (avatar system)

Port the demo's SVG avatar to React components. It is the heart of the game.

- Canvas: `viewBox="0 0 200 400"`. Head crop `50 4 100 126`, face crop `68 66 64 56` for the style picker.
- Layers, back to front: shadow, back hair, legs and pants, shoes, torso and top, arms, top details (stripes, badges, lanyards), neck, head, ears and earrings, face (eyes, mouth, marks), front hair, headgear, extras held or worn.
- Config shape: `{ skin, hair, hairColour, eyes, mouth, face, ear, top, pants, shoe, head, extra }`, each an id from the catalogue. Keep it a plain JSON object stored on the student.
- Upgrades over the demo, in this order:
  1. Soft shading: one darker shade on the far side of each limb and the torso (multiply at 15%), one rim light on the near edge (cyan at 25% on the night stage). This alone makes them look less flat.
  2. Fabric detail by career level: level 1 pieces are simple shapes; levels 3 and 4 add seams, buttons, embroidery, metal shine (a two-stop gradient on gold parts). The jump in detail is how students feel the level.
  3. Idle animation: a 3 s breathing loop (torso scale 1.0 to 1.01, head bob 1 px). Off under reduced motion.
  4. Poses: stand (default), celebrate (arms up) for results and promotions, think (hand on chin) for the brief screen. Swap arm paths, not new characters.
  5. Hair and skin: keep the 8 skin tones and 10 hairstyles; add 2 more styles students ask for in the ideas box.
- Every career outfit must be recognisable from its silhouette at 52 px wide (the ladder thumbnail). Check this.

## Screens that carry the feel

| Screen | Visual must-haves |
| --- | --- |
| Title / loader | Night sky with slow light rays, rank shield, the player's head as the runner on a race-track progress bar with a flag at 100%, rotating career tips. Under 1.5 s on repeat visits. |
| Lobby | Player on a round stage with a spotlight, rank shield beside them, the dream job card showing the player in that career's current outfit. |
| Match | Big question, four chunky options, a timer bar that turns gold then coral in the last 5 s, a "+125" pop on correct answers, a 3-streak flame. |
| Results | Podium or personal score card, rewards counting up (RP gold, XP cyan, coins white), rank bar filling. Rank-up: shield flips to the new tier with a burst. |
| Promotion | Player in the new outfit on stage, pieces "drop in" one by one (150 ms each), title banner "Promoted to Captain". Confetti in the career's colour. 2.5 s, skippable. |
| Career guide | A numbered path down the page; the current step glows gold; ladder rows show the outfit at each level, locked levels greyed. |
| Cup | Bracket like a sports broadcast: team colour bars, "LIVE" chip in coral, buzzer screen with a giant button. |

## Motion

- Durations: taps 120 ms, panels 200 ms, celebrations 600 ms to 2.5 s.
- Easing: `cubic-bezier(.2,.8,.2,1)` for things arriving, `ease-in` for things leaving.
- Animate `transform` and `opacity` only.
- Respect `prefers-reduced-motion`: no confetti, no breathing, instant transitions; celebrations become a static banner.

## Sound

- Short and optional: correct (rising tone), wrong (soft low tone), promotion (3-note fanfare), Cup buzzer.
- Off by default on lab computers, on by default on phones, toggle on every screen header.
- Read-aloud uses the device's speech voice (Web Speech API) with an English (Jamaica or UK) voice where available.

## Accessibility

- Contrast 4.5:1 for text, 3:1 for large text and icons.
- Right and wrong always shown with an icon and words, not only colour.
- Every interactive element reachable by keyboard on lab computers, visible focus ring in gold.
- Read-aloud on every question, brief and explanation.
- Calm mode (no timer, no race lanes) available to any student, and teachers can make it the class default.

## Performance budget

- Student routes: under 300 KB JS gzipped, under 1.2 s to interactive on a mid Android over 3G after the first visit.
- Avatars are inline SVG, no images. Backgrounds are CSS gradients plus one optional WebP under 60 KB per scene.
- No animation library heavier than what CSS and the Web Animations API can do.
