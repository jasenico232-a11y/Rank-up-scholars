/**
 * Builds the inner markup of a player SVG from a resolved config.
 *
 * Ported from the demo's `avatar()` with the doc 03 upgrades: rim light and
 * far side shading, metal shine on gold pieces, poses, and hooks for the
 * idle breathing loop (CSS classes `av-breathe` and `av-bob`, which
 * globals.css switches off under reduced motion).
 *
 * Callers must pass a config from `resolveConfig`; this function trusts it.
 */
import { shade } from "@/lib/color";
import { PANTS, SHOES, TOPS, type AvatarConfig } from "./catalogue";
import { backHair, frontHair } from "./parts-hair";
import { chestExtra, heldExtra, pilotInsignia, topDetail } from "./parts-gear";
import { earrings, eyes, faceMarks, headgear, mouth } from "./parts-head";

export type AvatarCrop = "full" | "head" | "face";
export type AvatarPose = "stand" | "celebrate" | "think";

export const VIEWBOX: Record<AvatarCrop, string> = {
  full: "0 0 200 400",
  head: "50 4 100 126",
  face: "68 66 64 56",
};

const TORSO = "M62 150 Q100 134 138 150 L147 262 Q100 274 53 262 Z";
const RIM = "#3ee0c8";

type Arms = { left: string; right: string; leftCuff: [number, number]; rightCuff: [number, number]; leftHand: [number, number]; rightHand: [number, number] };

const ARMS: Record<Exclude<AvatarPose, "think">, Arms> = {
  stand: {
    left: "M64 152 Q47 160 43 200 L39 244 L57 247 L62 206 L72 178 Z",
    right: "M136 152 Q153 160 157 200 L161 244 L143 247 L138 206 L128 178 Z",
    leftCuff: [38, 238], rightCuff: [142, 238], leftHand: [48, 256], rightHand: [152, 256],
  },
  celebrate: {
    left: "M66 158 Q48 150 42 124 L36 84 L54 80 L60 118 L76 146 Z",
    right: "M134 158 Q152 150 158 124 L164 84 L146 80 L140 118 L124 146 Z",
    leftCuff: [35, 76], rightCuff: [145, 76], leftHand: [45, 66], rightHand: [155, 66],
  },
};

const THINK_UPPER = "M136 152 Q153 160 157 196 L154 222 L136 216 L134 188 L128 178 Z";

const sanitizeUid = (uid: string) => uid.replace(/[^a-zA-Z0-9_-]/g, "") || "av";

function defs(u: string, c: AvatarConfig, pantsColour: string, top: { a: string; b: string }): string {
  const sk = c.skin;
  const hc = c.hairColour;
  return `<defs>
<radialGradient id="${u}s" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${shade(sk, 0.2)}"/><stop offset=".55" stop-color="${sk}"/><stop offset="1" stop-color="${shade(sk, -0.3)}"/></radialGradient>
<linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${top.a}"/><stop offset="1" stop-color="${top.b}"/></linearGradient>
<linearGradient id="${u}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="${u}p" x1="0" x2="1"><stop offset="0" stop-color="${pantsColour}"/><stop offset="1" stop-color="${shade(pantsColour, -0.45)}"/></linearGradient>
<linearGradient id="${u}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hc, 0.25)}"/><stop offset=".5" stop-color="${hc}"/></linearGradient>
<linearGradient id="${u}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe38a"/><stop offset=".5" stop-color="#ffc93c"/><stop offset="1" stop-color="#c98a0c"/></linearGradient>
<clipPath id="${u}c"><path d="${TORSO}"/></clipPath></defs>`;
}

function legs(u: string, shorts: string | undefined, shoe: { a: string; s: string; tall?: boolean }): string {
  const fill = shorts ? `url(#${u}s)` : `url(#${u}p)`;
  let s = `<path d="M76 252 L99 254 L98 368 L80 368 Z" fill="${fill}"/><path d="M101 254 L124 252 L120 368 L102 368 Z" fill="${fill}"/>`;
  s += `<path d="M101 254 L124 252 L120 368 L111 368 Z" fill="#000" opacity=".15"/>`;
  s += shorts
    ? `<path d="M73 248 L127 248 L125 302 L102 302 L100 282 L98 302 L75 302Z" fill="${shorts}"/><path d="M75 290 L98 290 M102 290 L125 290" stroke="#1f9a52" stroke-width="3"/>`
    : `<path d="M88 300 L90 340" stroke="#0a121b" stroke-width="2" opacity=".45"/><path d="M112 300 L110 340" stroke="#0a121b" stroke-width="2" opacity=".45"/><path d="M80 262 Q90 266 99 262" stroke="#fff" stroke-width="1.5" opacity=".12" fill="none"/>`;
  s += `<path d="M77 258 L80 366" stroke="${RIM}" stroke-opacity=".25" stroke-width="2" fill="none"/>`;
  if (shoe.tall) {
    s += `<rect x="78" y="312" width="22" height="58" rx="3" fill="${shoe.a}"/><rect x="101" y="312" width="21" height="58" rx="3" fill="${shade(shoe.a, -0.08)}"/><path d="M78 322 h22 M101 322 h21" stroke="#000" stroke-width="2" opacity=".2"/>`;
  }
  s += `<path d="M66 386 Q64 368 82 364 L100 364 L100 386 Z" fill="${shoe.a}"/><rect x="62" y="382" width="40" height="7" rx="3.5" fill="${shoe.s}"/><path d="M72 372 Q84 366 96 368" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>`;
  s += `<path d="M134 386 Q136 368 118 364 L100 364 L100 386 Z" fill="${shade(shoe.a, -0.08)}"/><rect x="98" y="382" width="40" height="7" rx="3.5" fill="${shoe.s}"/>`;
  return s;
}

function sleeveFills(u: string, c: AvatarConfig) {
  const top = TOPS[c.top] ?? TOPS.coral;
  const skD = shade(c.skin, -0.3);
  return top.bare
    ? { near: `url(#${u}s)`, far: skD, cuffNear: "", cuffFar: "" }
    : {
        near: `url(#${u}t)`,
        far: top.b,
        cuffNear: top.k === "bomber" ? "#c9952a" : shade(top.b, -0.15),
        cuffFar: top.k === "bomber" ? "#a87a1c" : shade(top.b, -0.2),
      };
}

function arms(u: string, c: AvatarConfig, pose: AvatarPose): string {
  const f = sleeveFills(u, c);
  const skD = shade(c.skin, -0.3);
  const set = ARMS[pose === "think" ? "stand" : pose];
  const right = pose === "think" ? THINK_UPPER : set.right;
  let s = `<path d="${set.left}" fill="${f.near}"/><path d="${right}" fill="${f.far}"/>`;
  const rim = pose === "celebrate" ? "M62 154 Q47 146 42 122 L37 88" : "M60 156 Q46 166 43 200 L40 238";
  s += `<path d="${rim}" stroke="${RIM}" stroke-opacity=".25" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  if (f.cuffNear) {
    s += `<rect x="${set.leftCuff[0]}" y="${set.leftCuff[1]}" width="20" height="10" rx="4" fill="${f.cuffNear}"/>`;
    if (pose !== "think") s += `<rect x="${set.rightCuff[0]}" y="${set.rightCuff[1]}" width="20" height="10" rx="4" fill="${f.cuffFar}"/>`;
  }
  const [lx, ly] = set.leftHand;
  s += `<circle cx="${lx}" cy="${ly}" r="10" fill="url(#${u}s)"/><ellipse cx="${lx + 5}" cy="${ly - 4}" rx="4" ry="5.5" fill="${c.skin}"/>`;
  if (pose !== "think") s += `<circle cx="${set.rightHand[0]}" cy="${set.rightHand[1]}" r="10" fill="${skD}"/>`;
  return s;
}

/** Forearm and hand on chin, drawn over the face for the think pose. */
function thinkHand(u: string, c: AvatarConfig): string {
  const f = sleeveFills(u, c);
  return `<path d="M146 214 L116 134" stroke="${f.far}" stroke-width="17" stroke-linecap="round"/>` +
    `<circle cx="112" cy="126" r="9.5" fill="${shade(c.skin, -0.18)}"/><path d="M106 120 Q112 116 118 120" stroke="${shade(c.skin, -0.35)}" stroke-width="1.5" fill="none"/>`;
}

function headAndFace(u: string, c: AvatarConfig): string {
  const sk = c.skin;
  const skD = shade(sk, -0.3);
  const blush = c.face === "blush" ? 0.35 : 0.13;
  return `<ellipse cx="69" cy="88" rx="5.5" ry="9" fill="${skD}"/><ellipse cx="131" cy="88" rx="5.5" ry="9" fill="${skD}"/><ellipse cx="69.5" cy="88" rx="2.4" ry="4.5" fill="#000" opacity=".15"/><ellipse cx="130.5" cy="88" rx="2.4" ry="4.5" fill="#000" opacity=".15"/>` +
    `<path d="M69 80 Q69 44 100 44 Q131 44 131 80 Q131 112 113 120 Q100 126 87 120 Q69 112 69 80Z" fill="url(#${u}s)"/>` +
    `<path d="M71 92 Q72 110 86 119" stroke="${RIM}" stroke-opacity=".25" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<path d="M75 66 Q80 52 94 47" stroke="#fff" stroke-width="3" opacity=".13" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="80" cy="100" rx="6" ry="4" fill="#ff6a6a" opacity="${blush}"/><ellipse cx="120" cy="100" rx="6" ry="4" fill="#ff6a6a" opacity="${blush}"/>` +
    `<path d="M80 75 Q88 70.5 95 74.5" stroke="${shade(c.hairColour, -0.1)}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M105 74.5 Q112 70.5 120 75" stroke="${shade(c.hairColour, -0.1)}" stroke-width="3.2" fill="none" stroke-linecap="round"/>` +
    eyes(c.eyes) +
    `<path d="M100 89 Q97.5 99 94.5 101.5 Q100 105 105.5 101.5" stroke="${skD}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="101.5" cy="97" r="1.3" fill="#fff" opacity=".25"/>` +
    mouth(c.mouth) + faceMarks(c.face, sk) + earrings(c.ear);
}

const RIGHT_HAND_HELD = new Set(["clipboard", "folder", "flightbag"]);

export function renderAvatar(c: AvatarConfig, opts: { crop?: AvatarCrop; pose?: AvatarPose; uid: string }): string {
  const crop = opts.crop ?? "full";
  const pose = opts.pose ?? "stand";
  const u = sanitizeUid(opts.uid);
  const full = crop === "full";
  const top = TOPS[c.top] ?? TOPS.coral;
  const shoe = SHOES[c.shoe] ?? SHOES.white;
  const pantsColour = top.pants ?? PANTS[c.pants];
  const hc = c.hairColour;
  const hl = shade(hc, 0.25);
  const hood = !top.k || top.k === "dev";
  const wig = c.head === "wig";

  let s = defs(u, c, pantsColour, top);
  if (full) s += `<ellipse cx="100" cy="388" rx="56" ry="9" fill="#000" opacity=".35"/>`;
  if (c.extra === "pack") s += `<rect x="52" y="156" width="96" height="100" rx="22" fill="#e3a21f"/><rect x="60" y="200" width="80" height="40" rx="10" fill="#c4861a"/>`;
  if (!wig) s += backHair(c.hair, hc, hl);
  if (full) s += legs(u, top.shorts, shoe);

  let upper = full ? arms(u, c, pose) : "";
  upper += `<path d="${TORSO}" fill="url(#${u}t)"/>`;
  if (top.x) upper += `<g clip-path="url(#${u}c)"><path d="M48 136 L152 276 M152 136 L48 276" stroke="${top.x}" stroke-width="15"/></g>`;
  upper += `<g clip-path="url(#${u}c)">${topDetail(top.k, u)}</g>`;
  upper += `<path d="${TORSO}" fill="url(#${u}g)"/><path d="M62 152 L54 258" stroke="${RIM}" stroke-opacity=".25" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  upper += `<path d="M90 112 h20 v34 q-10 7 -20 0z" fill="${shade(c.skin, -0.3)}"/><path d="M90 116 Q100 128 110 116 L110 124 Q100 133 90 124Z" fill="#000" opacity=".16"/>`;
  if (top.k === "robe") upper += `<rect x="95" y="146" width="4.5" height="22" rx="1" fill="#fff"/><rect x="100.5" y="146" width="4.5" height="22" rx="1" fill="#fff"/>`;
  if (hood) {
    upper += `<path d="M76 222 h48 v22 q-24 7 -48 0z" fill="#000" opacity=".16"/><path d="M72 146 Q100 172 128 146 Q100 158 72 146z" fill="#000" opacity=".22"/>` +
      `<path d="M93 156 L91 190 M107 156 L109 190" stroke="${top.x ?? "#fff"}" stroke-width="2.5" stroke-linecap="round" opacity=".85"/><circle cx="91" cy="192" r="2.6" fill="#fff"/><circle cx="109" cy="192" r="2.6" fill="#fff"/>`;
  }
  upper += chestExtra(c.extra);
  if (top.k === "pilot") upper += pilotInsignia(top.st ?? 4, Boolean(top.wg), u);
  const showHeld = full && pose !== "celebrate" && !(pose === "think" && RIGHT_HAND_HELD.has(c.extra));
  if (showHeld) upper += heldExtra(c.extra, u);

  let headPart = headAndFace(u, c);
  if (!wig) headPart += frontHair(c.hair, hc, hl, `url(#${u}h)`);
  headPart += headgear(c.head, u);
  if (full && pose === "think") headPart += thinkHand(u, c);

  s += `<g class="av-breathe">${upper}<g class="av-bob">${headPart}</g></g>`;
  return s;
}
