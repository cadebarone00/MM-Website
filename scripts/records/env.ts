import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
/** The database from a local script only; the key never leaves this computer except to our own database. */
export function database() {
  const env: Record<string, string> = {};
  for (const file of [".env", ".env.local"]) try { for (const line of readFileSync(file, "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*)$/.exec(line); if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, ""); } } catch { /* not there */ }
  return createClient(env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}
