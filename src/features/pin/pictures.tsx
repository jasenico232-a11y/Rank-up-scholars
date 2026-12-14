/**
 * The nine PIN pictures. A PIN is three of them in order, like 4-1-7.
 * Each picture has a bold, different shape and a name, so a card still
 * works printed in black and white and for students who read slowly.
 */
import type { ReactElement } from "react";

export type PinPicture = { name: string; colour: string; art: ReactElement };

const s = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const PIN_PICTURES: PinPicture[] = [
  {
    name: "Mango",
    colour: "#ffb02e",
    art: (
      <g>
        <path d="M34 18c10 2 16 12 14 24-2 11-12 16-21 14-9-2-14-11-12-21 2-11 10-19 19-17Z" fill="#ffb02e" />
        <path d="M22 26c3-5 8-7 12-7" stroke="#fff3c4" strokeWidth="3" fill="none" {...s} />
        <path d="M35 18c1-4 3-7 6-9" stroke="#6b3f22" strokeWidth="3" fill="none" {...s} />
        <path d="M38 13c6-4 12-3 15 0-5 4-11 4-15 0Z" fill="#3a9a3f" />
      </g>
    ),
  },
  {
    name: "Sun",
    colour: "#ffc93c",
    art: (
      <g>
        <circle cx="32" cy="32" r="12" fill="#ffc93c" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <path
              key={i}
              d={`M${32 + 17 * Math.cos(a)} ${32 + 17 * Math.sin(a)} L${32 + 25 * Math.cos(a)} ${32 + 25 * Math.sin(a)}`}
              stroke="#ffc93c"
              strokeWidth="5"
              {...s}
            />
          );
        })}
      </g>
    ),
  },
  {
    name: "Fish",
    colour: "#3ee0c8",
    art: (
      <g>
        <path d="M10 32c8-12 24-14 34-4l10-8v24l-10-8c-10 10-26 8-34-4Z" fill="#3ee0c8" />
        <circle cx="22" cy="30" r="3" fill="#0b2a2a" />
        <path d="M30 24c3 5 3 11 0 16" stroke="#0e8a7a" strokeWidth="2.5" fill="none" {...s} />
      </g>
    ),
  },
  {
    name: "Star",
    colour: "#a78bff",
    art: <path d="M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2Z" fill="#a78bff" />,
  },
  {
    name: "Drum",
    colour: "#ff5d4a",
    art: (
      <g>
        <ellipse cx="32" cy="22" rx="18" ry="7" fill="#ffd9c4" />
        <path d="M14 22v20c0 4 8 8 18 8s18-4 18-8V22c0 4-8 7-18 7s-18-3-18-7Z" fill="#ff5d4a" />
        <path d="M16 30l8 14M28 30l-6 16M38 30l6 16M48 30l-8 14" stroke="#ffd9c4" strokeWidth="2.5" {...s} />
        <path d="M40 8l-6 12M50 10l-12 10" stroke="#6b3f22" strokeWidth="3" {...s} />
      </g>
    ),
  },
  {
    name: "Bus",
    colour: "#ffd21f",
    art: (
      <g>
        <rect x="10" y="14" width="44" height="30" rx="6" fill="#ffd21f" />
        <rect x="14" y="19" width="10" height="9" rx="2" fill="#1b414c" />
        <rect x="27" y="19" width="10" height="9" rx="2" fill="#1b414c" />
        <rect x="40" y="19" width="10" height="9" rx="2" fill="#1b414c" />
        <circle cx="20" cy="46" r="5" fill="#1a2430" />
        <circle cx="44" cy="46" r="5" fill="#1a2430" />
        <path d="M10 34h44" stroke="#c98a0c" strokeWidth="2.5" />
      </g>
    ),
  },
  {
    name: "Bird",
    colour: "#2fc9b4",
    art: (
      <g>
        <path d="M16 36c0-10 8-16 16-16 6 0 10 3 12 7l10-1-8 6c0 10-8 14-16 14-8 0-14-4-14-10Z" fill="#2fc9b4" />
        <path d="M18 40c-6 6-10 14-10 18 6-4 12-8 16-14" fill="#157f71" />
        <path d="M24 34c6-2 12 0 14 4-6 2-11 1-14-4Z" fill="#157f71" />
        <circle cx="38" cy="28" r="2.5" fill="#0b2a2a" />
      </g>
    ),
  },
  {
    name: "Boat",
    colour: "#86bcff",
    art: (
      <g>
        <path d="M10 40h44l-7 12H17Z" fill="#86bcff" />
        <path d="M32 8v30" stroke="#f1f8f7" strokeWidth="3" {...s} />
        <path d="M34 10l16 26H34Z" fill="#f1f8f7" />
        <path d="M30 14L16 36h14Z" fill="#ff5d4a" />
      </g>
    ),
  },
  {
    name: "Ball",
    colour: "#f1f8f7",
    art: (
      <g>
        <circle cx="32" cy="32" r="20" fill="#f1f8f7" />
        <path d="M32 22l9 6-3 10H26l-3-10Z" fill="#1a2430" />
        <path d="M32 12v10M41 28l10-4M38 38l6 9M26 38l-6 9M23 28l-10-4" stroke="#1a2430" strokeWidth="2.5" {...s} />
      </g>
    ),
  },
];

export function PinArt({ index, size = 56, className }: { index: number; size?: number; className?: string }) {
  const p = PIN_PICTURES[index];
  if (!p) return null;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      {p.art}
    </svg>
  );
}

/** "4-1-7" to [4, 1, 7]. */
export const parsePin = (pin: string) => pin.split("-").map((n) => Number(n));
