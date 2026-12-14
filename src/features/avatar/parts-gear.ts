/**
 * Outfit detail drawings: torso details per career top, worn and held
 * extras, and headgear. Pure SVG strings with fixed colours, so nothing
 * here depends on user input beyond picking which entry to use.
 */
import type { AvatarConfig, TopKind } from "./catalogue";

export const LANYARD =
  `<path d="M86 146 L95 200 M114 146 L105 200" stroke="#3d8bff" stroke-width="2.5"/><rect x="90" y="198" width="20" height="26" rx="2" fill="#fff" stroke="#3d8bff" stroke-width="1.5"/><rect x="94" y="202" width="12" height="9" rx="1" fill="#9cc2c2"/><path d="M94 215 h12 M94 219 h8" stroke="#9aa4ad" stroke-width="1.2"/>`;

/** Gold that shines: used on high level pieces (doc 03, upgrade 2). */
export const metal = (uid: string) => `url(#${uid}m)`;

export function topDetail(kind: TopKind | undefined, uid: string): string {
  const skin = `url(#${uid}s)`;
  switch (kind) {
    case "robe":
      return `<path d="M89 140 L111 140 L114 270 L86 270Z" fill="#f2f2ef"/><path d="M89 140 L84 270 M111 140 L116 270" stroke="#000" stroke-width="3" opacity=".6"/><path d="M70 160 Q72 200 66 262 M130 160 Q128 200 134 262" stroke="#000" stroke-width="2" opacity=".35"/>`;
    case "vest":
      return `<path d="M58 146 Q76 140 91 147 L89 270 Q70 272 50 266Z" fill="#ff8a1f"/><path d="M142 146 Q124 140 109 147 L111 270 Q130 272 150 266Z" fill="#ff8a1f"/>` +
        [204, 232].map((y) => `<rect x="48" y="${y}" width="43" height="8" fill="#e8eef2"/><rect x="109" y="${y}" width="43" height="8" fill="#e8eef2"/>`).join("");
    case "scrubs":
      return `<path d="M87 140 L100 170 L113 140Z" fill="${skin}"/><path d="M86 146 L100 172 L114 146" stroke="#14627b" stroke-width="3" fill="none"/><rect x="68" y="182" width="18" height="16" rx="2" fill="#000" opacity=".15"/>`;
    case "coat":
      return `<path d="M90 140 L110 140 L108 272 L92 272Z" fill="#7fb3e8"/><path d="M90 140 L99 192 L94 272 M110 140 L101 192 L106 272" stroke="#aab6c1" stroke-width="3" fill="none"/><rect x="114" y="184" width="18" height="14" rx="2" fill="#000" opacity=".1"/><path d="M118 176 L118 190" stroke="#2f6fd0" stroke-width="3"/>`;
    case "dev":
      return `<path d="M88 214 L80 222 L88 230 M112 214 L120 222 L112 230 M104 210 L96 234" stroke="#3ee0c8" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "chef":
      return `<path d="M84 142 L118 150 L118 272" stroke="#c3cad1" stroke-width="2.5" fill="none"/>` +
        [176, 202, 228].map((y) => `<circle cx="90" cy="${y}" r="3.2" fill="#9aa4ad"/><circle cx="110" cy="${y}" r="3.2" fill="#9aa4ad"/>`).join("");
    case "pilot":
      return `<path d="M96.5 146 L103.5 146 L105.5 206 L100 216 L94.5 206Z" fill="#1d2b4a"/><path d="M88 140 L100 152 L112 140" stroke="#c6d0dc" stroke-width="3" fill="none"/><rect x="70" y="180" width="16" height="13" rx="2" fill="#000" opacity=".08"/>`;
    case "teach":
      return `<path d="M86 141 L100 154 L95 161 L84 148Z M114 141 L100 154 L105 161 L116 148Z" fill="#f4f9ff"/><path d="M97 153 L103 153 L105 208 L100 216 L95 208Z" fill="#1d2b4a"/>${LANYARD}`;
    case "cardigan":
      return `<path d="M89 140 L111 140 L109 272 L91 272Z" fill="#d6e8f8"/><path d="M97.5 146 L102.5 146 L104 200 L100 206 L96 200Z" fill="#1d2b4a"/><path d="M89 140 L91 272 M111 140 L109 272" stroke="#3b1219" stroke-width="2.5"/>` +
        [188, 212, 236].map((y) => `<circle cx="93.5" cy="${y}" r="2.4" fill="#e0c38a"/>`).join("") + LANYARD;
    case "blazer":
      return `<path d="M90 140 L110 140 L104 200 L96 200Z" fill="#fff"/><path d="M97.5 146 L102.5 146 L104 194 L100 200 L96 194Z" fill="#8b1e2d"/><path d="M90 140 L83 178 L96 202 M110 140 L117 178 L104 202" stroke="#0a0f1e" stroke-width="2.5" fill="none"/><circle cx="100" cy="224" r="3" fill="${metal(uid)}"/><circle cx="100" cy="244" r="3" fill="${metal(uid)}"/><path d="M72 170 l6 -3 l6 3 v6 q-6 5 -12 0Z" fill="${metal(uid)}"/><path d="M110 188 h20" stroke="#0a0f1e" stroke-width="2"/>`;
    case "agri":
      return `<path d="M84 141 L100 150 L116 141 L113 153 L100 157 L87 153Z" fill="#247044"/><path d="M100 155 V184" stroke="#174a2f" stroke-width="2.5"/><circle cx="100" cy="166" r="1.8" fill="#fff"/><circle cx="100" cy="176" r="1.8" fill="#fff"/><path d="M70 182 q10 -12 18 -2 q-10 10 -18 2Z" fill="#ffc93c"/>`;
    case "overalls":
      return [160, 186, 212, 238].map((y) => `<path d="M50 ${y} H150" stroke="#000" stroke-width="2" opacity=".18"/>`).join("") +
        [78, 100, 122].map((x) => `<path d="M${x} 140 V270" stroke="#000" stroke-width="2" opacity=".18"/>`).join("") +
        `<rect x="77" y="182" width="46" height="92" rx="4" fill="#3c6aa8"/><path d="M80 184 L68 146 M120 184 L132 146" stroke="#3c6aa8" stroke-width="8"/><circle cx="82" cy="188" r="3.4" fill="#ffc93c"/><circle cx="118" cy="188" r="3.4" fill="#ffc93c"/><rect x="88" y="200" width="24" height="18" rx="3" fill="#2f5a92"/>`;
    case "track":
      return `<path d="M58 150 L54 270 M142 150 L146 270" stroke="#ffc93c" stroke-width="7"/><rect x="80" y="190" width="40" height="30" rx="3" fill="#fff"/><path d="M94 198 H107 L99 214" stroke="#11643a" stroke-width="4" fill="none" stroke-linejoin="round"/>`;
    case "bomber":
      return `<rect x="50" y="252" width="100" height="14" fill="#c9952a"/><path d="M100 146 V256" stroke="#c9952a" stroke-width="3"/><path d="M78 146 Q100 160 122 146" stroke="#c9952a" stroke-width="6" fill="none"/>`;
    default:
      return "";
  }
}

/** Pilot stripes and wings, sat on the shoulders. */
export function pilotInsignia(stripes: number, wings: boolean, uid: string): string {
  const bars = (x0: number, dir: number) =>
    Array.from({ length: stripes }, (_, i) => `<rect x="${(x0 + dir * i * 4.2).toFixed(1)}" y="147" width="2.2" height="5.5" fill="${metal(uid)}"/>`).join("");
  let s = `<g transform="rotate(-8 72 150)"><rect x="60" y="146" width="24" height="7.5" rx="2" fill="#1d2b4a"/>${bars(62, 1)}</g>` +
    `<g transform="rotate(8 128 150)"><rect x="116" y="146" width="24" height="7.5" rx="2" fill="#1d2b4a"/>${bars(135.8, -1)}</g>`;
  if (wings) {
    s += `<ellipse cx="72" cy="172" rx="8" ry="2.4" fill="${metal(uid)}"/><ellipse cx="86" cy="172" rx="8" ry="2.4" fill="${metal(uid)}"/><circle cx="79" cy="172" r="3.2" fill="#e09a12"/>`;
  }
  return s;
}

/** Extras worn on the chest. Held extras come from `heldExtra`. */
export function chestExtra(extra: AvatarConfig["extra"]): string {
  switch (extra) {
    case "medal":
      return `<path d="M82 148 Q100 186 118 148" stroke="#ffc93c" stroke-width="3.5" fill="none"/><circle cx="100" cy="186" r="9" fill="#ffc93c"/><circle cx="100" cy="186" r="5" fill="#e09a12"/>`;
    case "stetho":
      return `<path d="M82 146 Q80 188 100 194 Q120 188 118 146" stroke="#2a2f36" stroke-width="3.2" fill="none"/><path d="M100 194 L100 210" stroke="#2a2f36" stroke-width="3.2"/><circle cx="100" cy="215" r="6.5" fill="#c4cbd2" stroke="#2a2f36" stroke-width="2.5"/>`;
    case "pack":
      return `<path d="M74 150 L80 236 M126 150 L120 236" stroke="#b97a15" stroke-width="6" stroke-linecap="round"/>`;
    case "lanyard":
      return LANYARD;
    default:
      return "";
  }
}

export function heldExtra(extra: AvatarConfig["extra"], uid: string): string {
  switch (extra) {
    case "crate":
      return `<rect x="64" y="226" width="72" height="42" rx="4" fill="#b07a3c"/><path d="M64 240 H136 M64 254 H136" stroke="#8a5a26" stroke-width="2"/><circle cx="76" cy="224" r="7" fill="#e0412f"/><circle cx="90" cy="221" r="7" fill="#e0412f"/><circle cx="106" cy="223" r="7" fill="#3a9a3f"/><circle cx="122" cy="222" r="7" fill="#f2b31b"/>`;
    case "clipboard":
      return `<rect x="146" y="232" width="30" height="40" rx="3" fill="#8a5a2b"/><rect x="150" y="238" width="22" height="30" fill="#fff"/><rect x="154" y="229" width="14" height="6" rx="2" fill="#c0c6cc"/><path d="M153 246 h16 M153 252 h16 M153 258 h12" stroke="#9aa4ad" stroke-width="1.5"/>`;
    case "book":
      return `<rect x="22" y="238" width="30" height="38" rx="3" fill="#b8323a"/><rect x="26" y="238" width="4" height="38" fill="#8a2028"/><path d="M34 250 h13 M34 256 h13" stroke="#ffd7a0" stroke-width="2"/>`;
    case "folder":
      return `<rect x="146" y="236" width="32" height="40" rx="3" fill="#1f2d4d"/><path d="M156 250 l6 -3 l6 3 v6 q-6 5 -12 0Z" fill="${metal(uid)}"/>`;
    case "flightbag":
      return `<rect x="142" y="262" width="38" height="44" rx="5" fill="#1d2430"/><path d="M152 262 v-8 h18 v8" stroke="#1d2430" stroke-width="3" fill="none"/><rect x="146" y="272" width="30" height="3" fill="#3a4556"/>`;
    default:
      return "";
  }
}
