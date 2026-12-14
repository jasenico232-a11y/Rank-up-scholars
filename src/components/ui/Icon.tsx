/** Small line icons used in navigation and buttons. */
const PATHS = {
  play: <path d="M10 7v18l15-9Z" fill="currentColor" />,
  ranks: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M6 26V16h6v10M13 26V8h6v18M20 26V12h6v14" />
    </g>
  ),
  cup: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M10 6h12v6a6 6 0 0 1-12 0Z" />
      <path d="M10 9H6c0 4 2 6 5 6M22 9h4c0 4-2 6-5 6M16 18v4M11 26h10M13 22h6v4h-6z" />
    </g>
  ),
  careers: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
      <rect x="5" y="11" width="22" height="14" rx="3" />
      <path d="M12 11V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M5 17h22" />
    </g>
  ),
  locker: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M11 6l5 3 5-3 6 4-3 5-3-1v12H11V14l-3 1-3-5Z" />
    </g>
  ),
  speaker: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 13h5l6-5v16l-6-5H6Z" fill="currentColor" />
      <path d="M21 12a5 5 0 0 1 0 8M24 9a9 9 0 0 1 0 14" />
    </g>
  ),
  check: <path d="M7 17l6 6 12-13" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />,
  cross: <path d="M9 9l14 14M23 9L9 23" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />,
  coin: (
    <g>
      <circle cx="16" cy="16" r="11" fill="#ffc93c" stroke="#b37400" strokeWidth="2" />
      <path d="M16 10v12M12.5 13.5c0-2 7-2 7 0s-7 1.5-7 4 7 2 7 0" fill="none" stroke="#7a4b00" strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  flame: <path d="M16 4c1 6 8 8 8 15a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 5 3 5-1-5 0-9 1-12Z" fill="#ff8a3c" />,
  back: <path d="M19 7l-9 9 9 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
  lock: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
      <rect x="7" y="14" width="18" height="13" rx="3" />
      <path d="M11 14v-3a5 5 0 0 1 10 0v3" />
    </g>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
