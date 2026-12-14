/**
 * Hair layers. Back hair draws behind the body, front hair over the head.
 * Every colour passed in comes from the resolved catalogue.
 */
import { shade } from "@/lib/color";
import type { AvatarConfig } from "./catalogue";

export const CAP_TOP = "M69 76 Q68 41 100 39 Q132 41 131 76 Q127 56 100 55 Q73 56 69 76Z";

const curl = (x: number, y: number, r: number, hc: string, hl: string, hr: number, o: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}"/><circle cx="${x - 3}" cy="${y - 4}" r="${hr}" fill="${hl}" opacity="${o}"/>`;

export function backHair(hair: AvatarConfig["hair"], hc: string, hl: string): string {
  switch (hair) {
    case "curls":
      return `<ellipse cx="100" cy="66" rx="45" ry="38" fill="${hc}"/>` +
        [[60, 72], [63, 52], [75, 36], [91, 27], [109, 27], [125, 36], [137, 52], [140, 72]]
          .map(([x, y]) => curl(x, y, 13, hc, hl, 4, 0.5)).join("");
    case "afro":
      return `<ellipse cx="100" cy="60" rx="55" ry="47" fill="${hc}"/>` +
        Array.from({ length: 14 }, (_, i) => {
          const a = Math.PI * (0.95 + (i * 1.1) / 13);
          const x = +(100 + 52 * Math.cos(a)).toFixed(1);
          const y = +(62 + 46 * Math.sin(a)).toFixed(1);
          return `<circle cx="${x}" cy="${y}" r="12" fill="${hc}"/><circle cx="${(x - 3).toFixed(1)}" cy="${(y - 4).toFixed(1)}" r="3.5" fill="${hl}" opacity=".45"/>`;
        }).join("");
    case "puffs":
      return [[70, 42], [130, 42]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="${hc}"/><circle cx="${x - 6}" cy="${y - 7}" r="6" fill="${hl}" opacity=".45"/>`)
        .join("");
    case "ponytail":
      return `<path d="M118 44 Q156 50 152 104 Q149 140 134 158 Q142 112 126 74Z" fill="${hc}"/><path d="M140 70 Q148 100 140 136" stroke="${hl}" stroke-width="2.5" fill="none" opacity=".5"/>`;
    case "locs":
      return [60, 69, 78, 122, 131, 140]
        .map((x, i) => `<rect x="${x - 4.5}" y="56" width="9" height="${92 + (i % 3) * 10}" rx="4.5" fill="${i % 2 ? hc : shade(hc, 0.08)}"/>`)
        .join("");
    case "braids":
      return [68, 132].map((x) =>
        Array.from({ length: 9 }, (_, i) => `<circle cx="${x + (i % 2 ? 1.5 : -1.5)}" cy="${84 + i * 11}" r="6.5" fill="${hc}"/>`).join("") +
        `<circle cx="${x}" cy="${84 + 9 * 11}" r="4" fill="#ffc93c"/>`,
      ).join("");
    default:
      return "";
  }
}

export function frontHair(hair: AvatarConfig["hair"], hc: string, hl: string, gradient: string): string {
  switch (hair) {
    case "fade":
      return `<path d="${CAP_TOP}" fill="${gradient}"/><path d="M70 74 Q71 62 76 58 L74 80Z" fill="${hc}" opacity=".5"/><path d="M130 74 Q129 62 124 58 L126 80Z" fill="${hc}" opacity=".5"/>`;
    case "buzz":
      return `<path d="M70 74 Q69 44 100 42 Q131 44 130 74 Q127 59 100 58 Q73 59 70 74Z" fill="${hc}" opacity=".8"/><path d="M78 52 Q100 44 122 52" stroke="${hl}" stroke-width="1.5" fill="none" opacity=".4"/>`;
    case "curls":
      return `<path d="M67 80 Q65 46 100 44 Q135 46 133 80 Q124 60 100 60 Q76 60 67 80Z" fill="${hc}"/>` +
        [[73, 64], [85, 58], [100, 56], [115, 58], [127, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${hc}"/>`).join("");
    case "afro":
      return `<path d="M66 82 Q63 44 100 42 Q137 44 134 82 Q124 60 100 60 Q76 60 66 82Z" fill="${hc}"/>` +
        [[72, 64], [84, 57], [100, 55], [116, 57], [128, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${hc}"/>`).join("");
    case "puffs":
      return `<path d="${CAP_TOP}" fill="${gradient}"/><path d="M100 40 L100 55" stroke="${shade(hc, -0.4)}" stroke-width="2"/>`;
    case "bun":
      return `<circle cx="100" cy="28" r="15" fill="${hc}"/><circle cx="95" cy="23" r="5" fill="${hl}" opacity=".45"/><path d="${CAP_TOP}" fill="${gradient}"/><rect x="88" y="38" width="24" height="6" rx="3" fill="#ff5d4a"/>`;
    case "ponytail":
      return `<path d="${CAP_TOP}" fill="${gradient}"/><path d="M78 56 Q96 44 126 52" stroke="${hl}" stroke-width="2" fill="none" opacity=".5"/><circle cx="124" cy="48" r="4" fill="#3ee0c8"/>`;
    case "locs":
      return `<path d="M66 82 Q64 41 100 39 Q136 41 134 82 Q126 58 100 57 Q74 58 66 82Z" fill="${gradient}"/><rect x="63" y="58" width="9" height="50" rx="4.5" fill="${hc}"/><rect x="128" y="58" width="9" height="50" rx="4.5" fill="${hc}"/><path d="M76 46 Q86 52 84 60 M100 40 Q102 50 98 57 M124 46 Q114 52 116 60" stroke="${hl}" stroke-width="2" fill="none" opacity=".45"/>`;
    case "braids":
      return `<path d="${CAP_TOP}" fill="${gradient}"/><path d="M84 56 Q84 46 90 41 M100 55 L100 39 M116 56 Q116 46 110 41 M74 66 Q74 52 80 45 M126 66 Q126 52 120 45" stroke="${shade(hc, -0.45)}" stroke-width="1.8" fill="none"/>`;
    case "twists":
      return `<path d="${CAP_TOP}" fill="${hc}"/>` +
        Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI * (1.08 + i * 0.105);
          const x = (100 + 32 * Math.cos(a)).toFixed(1);
          const y = (62 + 26 * Math.sin(a)).toFixed(1);
          const deg = ((a * 180) / Math.PI + 90).toFixed(0);
          return `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="8" fill="${i % 2 ? hc : hl}" transform="rotate(${deg} ${x} ${y})"/>`;
        }).join("");
  }
}
