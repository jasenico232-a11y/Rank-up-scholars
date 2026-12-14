/**
 * Face features (eyes, mouth, marks, earrings) and headgear.
 */
import { shade } from "@/lib/color";
import type { AvatarConfig } from "./catalogue";
import { metal } from "./parts-gear";

export function eyes(kind: AvatarConfig["eyes"]): string {
  switch (kind) {
    case "round":
      return `<ellipse cx="88" cy="86" rx="6.2" ry="4.6" fill="#fff"/><ellipse cx="112" cy="86" rx="6.2" ry="4.6" fill="#fff"/><circle cx="88.6" cy="86.4" r="3.6" fill="#2a1609"/><circle cx="112.6" cy="86.4" r="3.6" fill="#2a1609"/><circle cx="89.8" cy="85" r="1.3" fill="#fff"/><circle cx="113.8" cy="85" r="1.3" fill="#fff"/><path d="M81.5 83 Q88 79.6 94.5 83" stroke="#1a0e06" stroke-width="1.6" fill="none"/><path d="M105.5 83 Q112 79.6 118.5 83" stroke="#1a0e06" stroke-width="1.6" fill="none"/>`;
    case "almond":
      return `<path d="M81.5 86.5 Q88 80.5 95 85.5 Q88 90.5 81.5 86.5Z" fill="#fff"/><path d="M105 85.5 Q112 80.5 118.5 86.5 Q112 90.5 105 85.5Z" fill="#fff"/><circle cx="88.5" cy="86" r="3.2" fill="#2a1609"/><circle cx="111.5" cy="86" r="3.2" fill="#2a1609"/><circle cx="89.6" cy="84.9" r="1.1" fill="#fff"/><circle cx="112.6" cy="84.9" r="1.1" fill="#fff"/><path d="M81 86.5 Q88 79.5 95.5 85 M95.5 85 l2 -2 M104.5 85 Q112 79.5 119 86.5 M104.5 85 l-2 -2 M81 86.5 l-2.5 -1.2 M119 86.5 l2.5 -1.2" stroke="#1a0e06" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case "wide":
      return `<ellipse cx="88" cy="86" rx="7.2" ry="6" fill="#fff"/><ellipse cx="112" cy="86" rx="7.2" ry="6" fill="#fff"/><circle cx="88.6" cy="86.6" r="4.4" fill="#2a1609"/><circle cx="112.6" cy="86.6" r="4.4" fill="#2a1609"/><circle cx="90.2" cy="84.6" r="1.7" fill="#fff"/><circle cx="114.2" cy="84.6" r="1.7" fill="#fff"/><path d="M80.5 82 Q88 77.5 95.5 82" stroke="#1a0e06" stroke-width="1.8" fill="none"/><path d="M104.5 82 Q112 77.5 119.5 82" stroke="#1a0e06" stroke-width="1.8" fill="none"/>`;
    case "happy":
      return `<path d="M82 88 Q88 81.5 94 88" stroke="#1a0e06" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M106 88 Q112 81.5 118 88" stroke="#1a0e06" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  }
}

export function mouth(kind: AvatarConfig["mouth"]): string {
  switch (kind) {
    case "smile":
      return `<path d="M89 109 Q100 118 111 109 Q100 113 89 109Z" fill="#6e2f27"/><path d="M93 111.5 Q100 115 107 111.5" stroke="#fff" stroke-width="1.6" opacity=".8" fill="none"/>`;
    case "grin":
      return `<path d="M87 107 Q100 123 113 107 Z" fill="#5a221c"/><path d="M89 108 Q100 112 111 108 L110.4 110.4 Q100 114 89.6 110.4Z" fill="#fff"/><path d="M94 116 Q100 119 106 116" stroke="#ff8a8a" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>`;
    case "calm":
      return `<path d="M93 111 Q100 114.5 107 111" stroke="#6e2f27" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    case "smirk":
      return `<path d="M91 111.5 Q101 115.5 110.5 107.5" stroke="#6e2f27" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M110.5 107.5 l2 1.5" stroke="#6e2f27" stroke-width="2" stroke-linecap="round"/>`;
  }
}

export function faceMarks(face: AvatarConfig["face"], skin: string): string {
  if (face === "freckles") {
    return [[82, 96], [86, 99], [79, 99.5], [118, 96], [114, 99], [121, 99.5], [84, 94], [116, 94]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="${shade(skin, -0.45)}"/>`).join("");
  }
  if (face === "mark") return `<circle cx="109" cy="104" r="1.4" fill="#2a1609"/>`;
  return "";
}

export function earrings(ear: AvatarConfig["ear"]): string {
  if (ear === "studs") {
    return `<circle cx="67.5" cy="97" r="2.4" fill="#ffd54a" stroke="#b37400" stroke-width=".8"/><circle cx="132.5" cy="97" r="2.4" fill="#ffd54a" stroke="#b37400" stroke-width=".8"/>`;
  }
  if (ear === "hoops") {
    return `<circle cx="67" cy="102" r="5" fill="none" stroke="#ffc93c" stroke-width="2"/><circle cx="133" cy="102" r="5" fill="none" stroke="#ffc93c" stroke-width="2"/>`;
  }
  return "";
}

const PEAK = `<path d="M64 63 Q100 58 136 63 Q132 75 100 72 Q68 75 64 63Z" fill="#0c0f14"/>`;
const CAP_BRIM = (fill: string) => `<path d="M66 68 Q100 60 134 68 Q142 76 130 77 Q100 70 70 77 Q58 76 66 68Z" fill="${fill}"/>`;

export function headgear(head: AvatarConfig["head"], uid: string): string {
  switch (head) {
    case "cap":
      return `<path d="M66 68 Q66 34 100 33 Q134 34 134 68 Z" fill="#ff5d4a"/>${CAP_BRIM("#d23f2e")}<circle cx="100" cy="50" r="7" fill="#fff"/><path d="M96 50 h8 M100 46 v8" stroke="#ff5d4a" stroke-width="2.5"/>`;
    case "phones":
      return `<path d="M64 86 Q62 28 100 28 Q138 28 136 86" stroke="#1a2430" stroke-width="7" fill="none"/><rect x="56" y="74" width="15" height="28" rx="7" fill="#ff5d4a"/><rect x="129" y="74" width="15" height="28" rx="7" fill="#ff5d4a"/>`;
    case "visor":
      return `<rect x="73" y="77" width="54" height="17" rx="8.5" fill="#3ee0c8" opacity=".82"/><rect x="73" y="77" width="54" height="17" rx="8.5" fill="none" stroke="#0e3a40" stroke-width="2.5"/><path d="M79 82 h18" stroke="#fff" stroke-width="2.5" opacity=".7" stroke-linecap="round"/>`;
    case "crown":
      return `<path d="M72 44 L78 18 L89 33 L100 12 L111 33 L122 18 L128 44 Z" fill="${metal(uid)}" stroke="#b37400" stroke-width="2"/><circle cx="100" cy="34" r="4.5" fill="#ff5d4a"/><circle cx="84" cy="38" r="3" fill="#3ee0c8"/><circle cx="116" cy="38" r="3" fill="#3ee0c8"/>`;
    case "wig":
      return `<path d="M65 84 Q62 34 100 32 Q138 34 135 84 Q128 56 100 53 Q72 56 65 84Z" fill="#efebe2"/>` +
        [64, 76, 88, 100, 112].map((y) => `<ellipse cx="65" cy="${y}" rx="9" ry="6.2" fill="#e4dfd3" stroke="#b9b2a2" stroke-width="1.5"/><ellipse cx="135" cy="${y}" rx="9" ry="6.2" fill="#e4dfd3" stroke="#b9b2a2" stroke-width="1.5"/>`).join("") +
        `<path d="M74 46 Q100 36 126 46 M70 56 Q100 44 130 56" stroke="#c9c2b2" stroke-width="2" fill="none"/>`;
    case "hardhat":
      return `<path d="M64 72 Q64 30 100 28 Q136 30 136 72Z" fill="#ffd21f"/><path d="M92 29 Q100 26 108 29 L108 72 L92 72Z" fill="#f0bf00"/><path d="M72 50 Q80 36 92 33" stroke="#fff" stroke-width="3" opacity=".5" fill="none"/><path d="M56 70 Q100 62 144 70 Q146 78 140 78 Q100 72 60 78 Q54 78 56 70Z" fill="#e6b400"/>`;
    case "scrubcap":
      return `<path d="M67 76 Q65 36 100 34 Q135 36 133 76 Q100 64 67 76Z" fill="#2fa7c9"/>` +
        [[82, 48], [100, 42], [118, 48], [90, 60], [110, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff" opacity=".6"/>`).join("");
    case "specs":
      return `<circle cx="88" cy="86" r="9.5" fill="#cfe9ff" fill-opacity=".22" stroke="#2b2b2b" stroke-width="2.4"/><circle cx="112" cy="86" r="9.5" fill="#cfe9ff" fill-opacity=".22" stroke="#2b2b2b" stroke-width="2.4"/><path d="M97.5 85 Q100 83 102.5 85 M78.5 84 L70 82 M121.5 84 L130 82" stroke="#2b2b2b" stroke-width="2.2" fill="none"/>`;
    case "headset":
      return `<path d="M66 86 Q64 32 100 32 Q136 32 134 86" stroke="#2a3440" stroke-width="5" fill="none"/><rect x="59" y="76" width="13" height="22" rx="6" fill="#2a3440"/><rect x="128" y="76" width="13" height="22" rx="6" fill="#2a3440"/><path d="M66 96 Q72 116 90 114" stroke="#2a3440" stroke-width="3" fill="none"/><circle cx="92" cy="114" r="3.5" fill="#3ee0c8"/>`;
    case "toque":
      return `<path d="M72 60 Q60 32 78 26 Q80 6 100 10 Q120 6 122 26 Q140 32 128 60Z" fill="#fff" stroke="#d6dbe0" stroke-width="2"/><path d="M88 22 Q92 40 90 56 M112 22 Q108 40 110 56" stroke="#e3e7eb" stroke-width="2" fill="none"/><rect x="70" y="52" width="60" height="15" rx="4" fill="#f1f3f5" stroke="#d6dbe0" stroke-width="2"/>`;
    case "captain":
      return `<path d="M62 62 Q58 32 100 30 Q142 32 138 62Z" fill="#1d2b4a"/><rect x="64" y="54" width="72" height="9" fill="${metal(uid)}"/><circle cx="100" cy="44" r="6" fill="${metal(uid)}"/><path d="M93 44 h14" stroke="#1d2b4a" stroke-width="2"/>${PEAK}<path d="M74 67 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0" stroke="#ffc93c" stroke-width="2" fill="none"/>`;
    case "pcap":
      return `<path d="M62 62 Q58 32 100 30 Q142 32 138 62Z" fill="#1d2b4a"/><rect x="64" y="54" width="72" height="9" fill="#111820"/><circle cx="100" cy="44" r="5.5" fill="#c9d2db"/>${PEAK}`;
    case "agricap":
      return `<path d="M66 68 Q66 34 100 33 Q134 34 134 68 Z" fill="#2e8b57"/>${CAP_BRIM("#1d5e3a")}<path d="M92 52 q8 -10 16 -2 q-8 8 -16 2Z" fill="#ffc93c"/>`;
    case "straw":
      return `<ellipse cx="100" cy="64" rx="58" ry="12" fill="#e6c06a" stroke="#b8923e" stroke-width="2"/><path d="M74 64 Q72 30 100 29 Q128 30 126 64Z" fill="#ecca78"/><rect x="74" y="52" width="52" height="8" fill="#b5452e"/><path d="M80 40 L120 40 M78 48 L122 48" stroke="#c9a352" stroke-width="1.5"/>`;
    case "headband":
      return `<path d="M68 64 Q100 52 132 64 L132 73 Q100 61 68 73Z" fill="#ffc93c"/><path d="M68 68.5 Q100 56.5 132 68.5" stroke="#1f9a52" stroke-width="2.5" fill="none"/>`;
    case "studio":
      return `<path d="M58 92 Q56 20 100 20 Q144 20 142 92" stroke="#1a1a1a" stroke-width="8" fill="none"/><rect x="48" y="72" width="22" height="36" rx="10" fill="#ffc93c" stroke="#8a6200" stroke-width="2"/><rect x="130" y="72" width="22" height="36" rx="10" fill="#ffc93c" stroke="#8a6200" stroke-width="2"/>`;
    default:
      return "";
  }
}
