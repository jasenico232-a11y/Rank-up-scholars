import { cn } from "@/lib/cn";

type Props = { value: number; max?: number; colour?: string; label: string; className?: string; thick?: boolean };

/** A rounded bar. `label` names it for screen readers. */
export function ProgressBar({ value, max = 100, colour = "var(--color-cyan)", label, className, thick }: Props) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      className={cn("w-full overflow-hidden rounded-full bg-bg/70 ring-1 ring-line", thick ? "h-4" : "h-2.5", className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-[var(--ease-arrive)]"
        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${colour}, color-mix(in srgb, ${colour} 70%, white))` }}
      />
    </div>
  );
}
