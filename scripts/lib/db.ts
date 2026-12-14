/**
 * Database helpers for the seed scripts. They connect straight to Postgres
 * as the owner (DATABASE_URL), which skips row level security, so these
 * scripts never run in the browser or on Vercel.
 */
import { createHash } from "node:crypto";
import pg from "pg";

export function connect(): pg.Client {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Set DATABASE_URL (Supabase: Project Settings, Database, connection string).");
    process.exit(1);
  }
  const local = /localhost|127\.0\.0\.1|\/var\/tmp/.test(url);
  return new pg.Client({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });
}

/** A stable UUID from a name, so re-running a seed updates rows instead of duplicating them. */
export function stableId(name: string): string {
  const h = createHash("sha1").update("rankup:" + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
