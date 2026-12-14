import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "coral" | "cyan" | "gold" | "ghost" | "panel";
type Size = "md" | "lg";

const TONES: Record<Tone, string> = {
  coral: "bg-coral text-[#2a0a05] hover:brightness-105",
  cyan: "bg-cyan text-[#04201c] hover:brightness-105",
  gold: "bg-gold text-[#2a1c00] hover:brightness-105",
  panel: "bg-panel-2 text-ink border-2 border-line hover:border-mute/60",
  ghost: "bg-transparent text-ink border-2 border-line shadow-none hover:bg-panel-2",
};

const SIZES: Record<Size, string> = {
  md: "min-h-11 px-5 text-base",
  lg: "min-h-14 px-7 text-xl",
};

/** Chunky, pressable button. Pushes down 3 px on press. */
export const buttonClass = (tone: Tone = "coral", size: Size = "md", block = false) =>
  cn(
    "inline-flex items-center justify-center gap-2 rounded-btn font-display tracking-wide select-none",
    "shadow-btn transition-[transform,box-shadow,filter] duration-[120ms] active:translate-y-[3px] active:shadow-btn-down",
    "disabled:opacity-50 disabled:pointer-events-none",
    TONES[tone],
    SIZES[size],
    block && "w-full",
  );

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: Size; block?: boolean };

export function Button({ tone, size, block, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={cn(buttonClass(tone, size, block), className)} {...rest} />;
}

type LinkButtonProps = { href: string; tone?: Tone; size?: Size; block?: boolean; className?: string; children: ReactNode };

export function LinkButton({ href, tone, size, block, className, children }: LinkButtonProps) {
  return (
    <Link href={href} className={cn(buttonClass(tone, size, block), className)}>
      {children}
    </Link>
  );
}
