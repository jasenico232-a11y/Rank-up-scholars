"use client";

import { Icon } from "@/components/ui/Icon";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/cn";

/** A round speaker button that reads `text` aloud. */
export function ReadAloud({ text, className, label = "Read aloud" }: { text: string; className?: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      aria-label={label}
      title={label}
      className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line bg-panel-2 text-cyan hover:border-cyan", className)}
    >
      <Icon name="speaker" size={22} />
    </button>
  );
}
