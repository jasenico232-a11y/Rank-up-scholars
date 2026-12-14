"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/play", label: "Play", icon: "play" },
  { href: "/ranks", label: "Ranks", icon: "ranks" },
  { href: "/cup", label: "Cup", icon: "cup" },
  { href: "/careers", label: "Careers", icon: "careers" },
  { href: "/locker", label: "Locker", icon: "locker" },
];

/** Bottom tab bar on phones, top bar from 820 px. No backdrop-filter (doc 03). */
export function StudentNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className={cn(
        "no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[#0c222b] pb-[env(safe-area-inset-bottom)]",
        "min-[820px]:sticky min-[820px]:top-0 min-[820px]:bottom-auto min-[820px]:border-t-0 min-[820px]:border-b",
      )}
    >
      <div className="mx-auto flex max-w-5xl items-stretch min-[820px]:items-center min-[820px]:gap-2 min-[820px]:px-4">
        <Link href="/play" className="hidden pr-6 font-display text-2xl min-[820px]:block">
          Rank<span className="text-coral">Up</span>
        </Link>
        {TABS.map((t) => {
          const active = path === t.href || path.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-extrabold",
                "min-[820px]:min-h-12 min-[820px]:flex-none min-[820px]:flex-row min-[820px]:gap-2 min-[820px]:rounded-btn min-[820px]:px-4 min-[820px]:text-base",
                active ? "text-gold" : "text-mute hover:text-ink",
                active && "min-[820px]:bg-panel-2",
              )}
            >
              <Icon name={t.icon} size={24} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
