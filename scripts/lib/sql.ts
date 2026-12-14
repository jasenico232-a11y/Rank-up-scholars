/** SQL literal helpers for the seed scripts (trusted repo content only). */
export const lit = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("bad number");
    return String(v);
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return "'" + s.replace(/'/g, "''") + "'";
};
export const jsonb = (v: unknown) => `${lit(JSON.stringify(v))}::jsonb`;
