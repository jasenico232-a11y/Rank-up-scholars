import { Avatar } from "@/features/avatar/Avatar";
import type { AvatarPose } from "@/features/avatar/render";
import { cn } from "@/lib/cn";

/** The player on a round lit stage with a spotlight. */
export function PlayerStage({ config, pose = "stand", className, label }: { config: unknown; pose?: AvatarPose; className?: string; label?: string }) {
  return (
    <div className={cn("relative flex justify-center", className)}>
      <div className="pointer-events-none absolute inset-x-6 top-0 bottom-6 bg-[conic-gradient(from_180deg_at_50%_0%,transparent_160deg,rgba(255,236,170,.16)_175deg,rgba(255,236,170,.22)_180deg,rgba(255,236,170,.16)_185deg,transparent_200deg)]" aria-hidden="true" />
      <div className="absolute bottom-1 h-10 w-56 rounded-[50%] bg-[radial-gradient(closest-side,#2c6f7e,#173c47_70%,transparent)] ring-2 ring-cyan/20" aria-hidden="true" />
      <Avatar config={config} pose={pose} idle className="relative h-[300px] w-[150px]" label={label} />
    </div>
  );
}
