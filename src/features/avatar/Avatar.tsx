/**
 * The player. Renders the avatar SVG for any stored config.
 *
 * The stored config is resolved against the catalogue first, so only known
 * shapes and colours reach the markup. That is why injecting the string is
 * safe here; see avatar.test.ts for the check.
 */
import { useId } from "react";
import { resolveConfig } from "./catalogue";
import { VIEWBOX, renderAvatar, type AvatarCrop, type AvatarPose } from "./render";

type AvatarProps = {
  config: unknown;
  crop?: AvatarCrop;
  pose?: AvatarPose;
  /** Idle breathing loop. Off by default; reduced motion always stops it. */
  idle?: boolean;
  className?: string;
  /** Accessible name. Leave empty when a nickname sits beside the avatar. */
  label?: string;
};

export function Avatar({ config, crop = "full", pose = "stand", idle = false, className, label }: AvatarProps) {
  const uid = useId();
  const markup = renderAvatar(resolveConfig(config), { crop, pose, uid });
  return (
    <svg
      viewBox={VIEWBOX[crop]}
      className={[idle ? "av-idle" : "", className ?? ""].join(" ").trim() || undefined}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
