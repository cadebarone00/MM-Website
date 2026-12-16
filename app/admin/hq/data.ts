import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

export type HqMetric = {
  key: string;
  label: string;
  value: number | null;
  state: "available" | "unavailable";
  source: string;
  note: string;
};

export type HqOverview = { generatedAt: string; metrics: HqMetric[] };

/** Aggregate-only operational reads. Never returns a profile, trip, or round row. */
export async function loadHqOverview(): Promise<HqOverview> {
  const generatedAt = new Date().toISOString();
  try {
    const db = createSupabaseServiceRoleClient();
    const [profiles, trips, rounds] = await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }).is("deleted_at", null),
      db.from("golf_trips").select("id", { count: "exact", head: true }),
      db.from("player_rounds").select("id", { count: "exact", head: true }),
    ]);
    return {
      generatedAt,
      metrics: [
        metric("accounts", "Accounts", profiles.count, "profiles", profiles.error),
        metric("trips", "Golf trips", trips.count, "golf_trips", trips.error),
        metric("saved-rounds", "Saved player rounds", rounds.count, "player_rounds", rounds.error),
      ],
    };
  } catch {
    return {
      generatedAt,
      metrics: [
        metric("accounts", "Accounts", null, "profiles", true),
        metric("trips", "Golf trips", null, "golf_trips", true),
        metric("saved-rounds", "Saved player rounds", null, "player_rounds", true),
      ],
    };
  }
}

function metric(key: string, label: string, value: number | null, source: string, error: unknown): HqMetric {
  const available = !error && value !== null;
  return {
    key, label, value: available ? value : null,
    state: available ? "available" : "unavailable",
    source,
    note: available ? "Aggregate count from existing application records." : "Source unavailable; verify local database schema and connectivity.",
  };
}
