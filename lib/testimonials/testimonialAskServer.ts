import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { decideAsk, type AppSubmission, type AskOutcome, type AskRow, type MilestoneId } from "./testimonialAsk.ts";

/**
 * The testimonial ask on the server (supabase/testimonials.sql + testimonial_asks.sql; project_specs.md "Feature:
 * Testimonial collector", Part 2). Service role only; callers check who's signed in first. Before the SQL is run the ask
 * answers "nothing to ask" and a submit answers "not_installed", so the app never shows a broken slide-up.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205"]);
const today = () => new Date().toISOString().slice(0, 10);

/** Who to ask and about what, without recording anything. `fromPending`: the push already went out for it. Any problem = null. */
export async function pickAsk(profileId: string): Promise<{ milestone: MilestoneId; fullName: string; fromPending: boolean } | null> {
  try {
    const service = db();
    const { data: asks, error } = await service.from("testimonial_asks").select("milestone, asked_at, outcome").eq("profile_id", profileId);
    if (error) return null; // not installed yet, or a hiccup: never break the app
    const history: AskRow[] = (asks ?? []).map((a) => ({ milestone: a.milestone as MilestoneId, askedAt: String(a.asked_at), outcome: a.outcome as AskOutcome }));
    const pending = history.find((a) => a.outcome === "pending");
    if (pending) {
      const { data: owner } = await service.from("profiles").select("display_name").eq("id", profileId).maybeSingle();
      return owner ? { milestone: pending.milestone, fullName: String(owner.display_name ?? ""), fromPending: true } : null;
    }
    // Cheap exit first: people who already can't be asked don't need the counts.
    if (decideAsk({ rounds: 99, finishedTrips: 1, endedTourneys: 1, endedLeagues: 1, joinedAt: "2000-01-01T00:00:00Z", now: new Date() }, history) === null) return null;
    const [profile, rounds, trips, tourneys, leagues] = await Promise.all([
      service.from("profiles").select("display_name, created_at").eq("id", profileId).maybeSingle(),
      service.from("player_rounds").select("id", { count: "exact", head: true }).eq("profile_id", profileId).neq("source", "history"),
      service.from("golf_trip_members").select("golf_trip_id, golf_trips!inner(end_date)", { count: "exact", head: true }).eq("profile_id", profileId).eq("invitation_status", "accepted").lt("golf_trips.end_date", today()),
      service.from("code_tournament_players").select("tournament_id, code_tournaments!inner(status)", { count: "exact", head: true }).eq("profile_id", profileId).eq("code_tournaments.status", "ended"),
      service.from("league_players").select("league_id, leagues!inner(status)", { count: "exact", head: true }).eq("profile_id", profileId).eq("leagues.status", "ended"),
    ]);
    if (!profile.data) return null;
    const milestone = decideAsk({
      rounds: rounds.count ?? 0, finishedTrips: trips.count ?? 0, endedTourneys: tourneys.count ?? 0, endedLeagues: leagues.count ?? 0,
      joinedAt: String(profile.data.created_at), now: new Date(),
    }, history);
    return milestone ? { milestone, fullName: String(profile.data.display_name ?? ""), fromPending: false } : null;
  } catch { return null; }
}

/** The milestone to ask about now (and the name to prefill), recording that it was shown. Any problem = no ask. */
export async function nextAsk(profileId: string): Promise<{ milestone: MilestoneId; fullName: string } | null> {
  const pick = await pickAsk(profileId);
  if (!pick) return null;
  const service = db();
  // A pushed ask is already on file as "pending": it now becomes "shown". Otherwise remember it fresh.
  const { error } = pick.fromPending
    ? await service.from("testimonial_asks").update({ outcome: "shown" }).eq("profile_id", profileId).eq("milestone", pick.milestone).eq("outcome", "pending")
    : await service.from("testimonial_asks").insert({ profile_id: profileId, milestone: pick.milestone, outcome: "shown" });
  if (error) return null; // couldn't remember it: better to skip than to ask again and again
  return { milestone: pick.milestone, fullName: pick.fullName };
}

/** The person closed the slide-up ("not now"). Only moves a "shown" ask. */
export async function dismissAsk(profileId: string, milestone: MilestoneId): Promise<void> {
  await db().from("testimonial_asks").update({ outcome: "dismissed" }).eq("profile_id", profileId).eq("milestone", milestone).eq("outcome", "shown");
}

export type SubmitResult = { status: "ok" } | { status: "not_installed" } | { status: "too_many" } | { status: "failed" };

/** Save a review from the app as Pending (an admin approves it), and mark the ask as answered. */
export async function submitTestimonial(profileId: string, input: AppSubmission): Promise<SubmitResult> {
  const service = db();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const recent = await service.from("testimonials").select("id", { count: "exact", head: true }).eq("profile_id", profileId).gte("created_at", since);
  if (recent.error) return MISSING.has(recent.error.code ?? "") ? { status: "not_installed" } : { status: "failed" };
  if ((recent.count ?? 0) >= 3) return { status: "too_many" };
  // The account's own name is always kept, so an admin can see who wrote an Anonymous one.
  const { data: profile } = await service.from("profiles").select("display_name").eq("id", profileId).maybeSingle();
  const accountName = String(profile?.display_name ?? "").trim() || "Balata golfer";
  const { error } = await service.from("testimonials").insert({
    profile_id: profileId, display_name: (input.anonymous ? accountName : input.name).slice(0, 60), quote: input.quote, rating: input.rating,
    anonymous: input.anonymous, permission: true, status: "pending", source: "app", milestone: input.milestone,
  });
  if (error) return MISSING.has(error.code ?? "") ? { status: "not_installed" } : { status: "failed" };
  await service.from("testimonial_asks").upsert({ profile_id: profileId, milestone: input.milestone, outcome: "submitted" }, { onConflict: "profile_id,milestone" });
  return { status: "ok" };
}
