/**
 * Avatar catalogue: every look a player can wear, ported from the demo.
 *
 * Avatar configs are stored as JSON on the student row and drawn on
 * classmates' screens, so they are untrusted. `resolveConfig` maps every
 * field onto a value from these tables and drops anything else. The
 * renderer only ever sees resolved values, which is what keeps a tampered
 * config from injecting markup.
 */

export const SKINS = [
  "#4a2e1f", "#5b3a26", "#6e4430", "#7b4b2f",
  "#8f5a37", "#a0663e", "#c68a5c", "#e5b791",
] as const;

export const HAIR_COLOURS = [
  "#1b120c", "#3a2416", "#6b3f22", "#c9902f",
  "#ecd08a", "#b5402f", "#3a62d6", "#d64fa0",
] as const;

export const HAIRS = {
  fade: "Fade", buzz: "Buzz cut", curls: "Curls", afro: "Big afro",
  puffs: "Puffs", bun: "Top bun", ponytail: "Ponytail", locs: "Locs",
  braids: "Braids", twists: "Twists",
} as const;

export const EYES = { round: "Round", almond: "Almond", wide: "Wide", happy: "Happy" } as const;
export const MOUTHS = { smile: "Smile", grin: "Big grin", calm: "Calm", smirk: "Smirk" } as const;
export const FACES = { none: "Clean", freckles: "Freckles", mark: "Beauty mark", blush: "Rosy cheeks" } as const;
export const EARS = { none: "None", studs: "Gold studs", hoops: "Gold hoops" } as const;

export const PANTS = {
  navy: "#2c3d52", black: "#1c2026", khaki: "#a08f63", denim: "#3c6aa8", grey: "#5d6772",
} as const;

/** Torso pieces. `k` picks the detail drawing; `a`/`b` are the fabric gradient. */
export type TopStyle = {
  a: string;
  b: string;
  /** Detail kind. Plain hoodies have none. */
  k?: TopKind;
  /** Cross stripe colour (the yaad hoodie). */
  x?: string;
  /** Pilot shoulder stripes. */
  st?: number;
  /** Pilot wings. */
  wg?: boolean;
  /** Fixed trouser colour that comes with the outfit. */
  pants?: string;
  /** Bare arms (track kit). */
  bare?: boolean;
  /** Shorts colour (track kit). */
  shorts?: string;
};

export type TopKind =
  | "robe" | "vest" | "scrubs" | "coat" | "dev" | "chef" | "pilot" | "agri"
  | "teach" | "cardigan" | "blazer" | "overalls" | "track" | "bomber";

export const TOPS: Record<string, TopStyle> = {
  coral: { a: "#ff6a52", b: "#cf3c2b" },
  teal: { a: "#2fc9b4", b: "#157f71" },
  gold: { a: "#ffcf4a", b: "#de9612" },
  white: { a: "#f4f6f8", b: "#bfc8d1" },
  night: { a: "#33475f", b: "#152131" },
  yaad: { a: "#1f9a52", b: "#11643a", x: "#ffc93c" },
  robe: { a: "#2a2f38", b: "#0b0e13", k: "robe" },
  vest: { a: "#3b5f86", b: "#24405f", k: "vest" },
  scrubs: { a: "#2fa7c9", b: "#1b7a99", k: "scrubs" },
  coat: { a: "#f7f9fb", b: "#c9d2db", k: "coat" },
  dev: { a: "#1d2733", b: "#0e141c", k: "dev" },
  chef: { a: "#fbfbfb", b: "#d0d6dc", k: "chef" },
  pilot: { a: "#f4f7fb", b: "#c6d0dc", k: "pilot", st: 4, wg: true },
  pilot2: { a: "#f4f7fb", b: "#c6d0dc", k: "pilot", st: 2 },
  pilot3: { a: "#f4f7fb", b: "#c6d0dc", k: "pilot", st: 3, wg: true },
  agri: { a: "#2e8b57", b: "#1d5e3a", k: "agri" },
  teach: { a: "#d6e8f8", b: "#a5c0dc", k: "teach" },
  cardigan: { a: "#7a2e3b", b: "#4f1b26", k: "cardigan" },
  blazer: { a: "#22325a", b: "#101a33", k: "blazer" },
  overalls: { a: "#c8463a", b: "#8f2c24", k: "overalls", pants: "#3c6aa8" },
  track: { a: "#1f9a52", b: "#11643a", k: "track", bare: true, shorts: "#ffc93c" },
  bomber: { a: "#23272e", b: "#0b0d11", k: "bomber" },
};

export type ShoeStyle = { a: string; s: string; tall?: boolean };

export const SHOES: Record<string, ShoeStyle> = {
  white: { a: "#f4f4f4", s: "#ff5d4a" },
  red: { a: "#ff5d4a", s: "#fff" },
  glow: { a: "#3ee0c8", s: "#0b1c22" },
  gold: { a: "#ffc93c", s: "#7a4b00" },
  boots: { a: "#2f5a3a", s: "#1d3524", tall: true },
};

export const HEADS = [
  "none", "cap", "phones", "visor", "crown", "wig", "hardhat", "scrubcap", "specs",
  "headset", "toque", "captain", "pcap", "agricap", "straw", "headband", "studio",
] as const;

export const EXTRAS = [
  "none", "pack", "medal", "stetho", "lanyard", "crate", "clipboard", "book", "folder", "flightbag",
] as const;

export type AvatarConfig = {
  skin: (typeof SKINS)[number];
  hair: keyof typeof HAIRS;
  hairColour: (typeof HAIR_COLOURS)[number];
  eyes: keyof typeof EYES;
  mouth: keyof typeof MOUTHS;
  face: keyof typeof FACES;
  ear: keyof typeof EARS;
  top: string;
  pants: keyof typeof PANTS;
  shoe: string;
  head: (typeof HEADS)[number];
  extra: (typeof EXTRAS)[number];
};

export const DEFAULT_CONFIG: AvatarConfig = {
  skin: SKINS[3],
  hair: "fade",
  hairColour: HAIR_COLOURS[0],
  eyes: "round",
  mouth: "smile",
  face: "none",
  ear: "none",
  top: "coral",
  pants: "navy",
  shoe: "white",
  head: "none",
  extra: "none",
};

const own = (table: object, key: unknown): key is string =>
  typeof key === "string" && Object.prototype.hasOwnProperty.call(table, key);

function pickFrom<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  const lower = value.toLowerCase();
  return list.find((item) => item === lower) ?? fallback;
}

function pickKey<T extends object>(table: T, value: unknown, fallback: keyof T & string): keyof T & string {
  return own(table, value) ? (value as keyof T & string) : fallback;
}

/**
 * Turns any stored value into a safe config. Unknown or malformed fields fall
 * back to the default. Accepts the demo's `hairC` key as an alias.
 */
export function resolveConfig(input: unknown): AvatarConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const d = DEFAULT_CONFIG;
  return {
    skin: pickFrom(SKINS, raw.skin, d.skin),
    hair: pickKey(HAIRS, raw.hair, d.hair),
    hairColour: pickFrom(HAIR_COLOURS, raw.hairColour ?? raw.hairC, d.hairColour),
    eyes: pickKey(EYES, raw.eyes, d.eyes),
    mouth: pickKey(MOUTHS, raw.mouth, d.mouth),
    face: pickKey(FACES, raw.face, d.face),
    ear: pickKey(EARS, raw.ear, d.ear),
    top: pickKey(TOPS, raw.top, d.top),
    pants: pickKey(PANTS, raw.pants, d.pants),
    shoe: pickKey(SHOES, raw.shoe, d.shoe),
    head: pickFrom(HEADS, raw.head, d.head),
    extra: pickFrom(EXTRAS, raw.extra, d.extra),
  };
}

export { shade } from "@/lib/color";
