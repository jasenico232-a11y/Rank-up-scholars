/**
 * Dresses the student's own player in a career's gear, so every career card
 * shows "you, as a nurse". The result still goes through resolveConfig in
 * <Avatar>, so unknown gear ids are dropped there.
 */
export function wearGear(avatar: unknown, gear: Record<string, string> | undefined): unknown {
  const base = avatar && typeof avatar === "object" && !Array.isArray(avatar) ? (avatar as Record<string, unknown>) : {};
  return { ...base, ...(gear ?? {}) };
}
