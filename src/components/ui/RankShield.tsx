import { useId } from "react";
import { shade } from "@/lib/color";
import { rankOf } from "@/lib/rules/ranks";
import { cn } from "@/lib/cn";

/** The rank shield: metallic gradient per tier, star, division numeral. */
export function RankShield({ rp, size = 74, className }: { rp: number; size?: number; className?: string }) {
  const r = rankOf(rp);
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const c = r.colour;
  return (
    <svg viewBox="0 0 74 84" width={size} height={(size * 84) / 74} className={cn("shrink-0", className)} role="img" aria-label={r.label}>
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c, 0.35)} />
          <stop offset=".55" stopColor={c} />
          <stop offset="1" stopColor={shade(c, -0.3)} />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".4" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M37 2 70 14v26c0 20-15 33-33 42C19 73 4 60 4 40V14Z" fill={`url(#${id}f)`} stroke={shade(c, -0.5)} strokeWidth="3" />
      <path d="M37 7 65 17.5v22c0 17-12.5 28.5-28 36.5" fill="none" stroke={`url(#${id}g)`} strokeWidth="3" />
      <path d="M37 16l5.6 11.5 12.6 1.8-9.1 8.9 2.1 12.5L37 44.8l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8Z" fill="#fff" opacity=".92" />
      <text x="37" y="72" textAnchor="middle" fontFamily="var(--font-display)" fontSize={r.division ? 15 : 12} fill="#1a1205">
        {r.division ?? "MAX"}
      </text>
    </svg>
  );
}
