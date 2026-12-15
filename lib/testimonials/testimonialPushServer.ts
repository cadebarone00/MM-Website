import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sendPush } from "@/lib/notifications/pushServer";
import { PUSH_WORDS } from "./testimonialAsk.ts";
import { pickAsk } from "./testimonialAskServer.ts";

/**
 * The milestone push (project_specs.md "Feature: Testimonial collector", Part 2b): a daily run finds golfers who hit a
 * milestone and have the app on a phone, sends the milestone's words, and marks the ask "pending". Tapping the push (or
 * just opening the app) shows the "Share a Review!" slide-up, which turns "pending" into "shown". Only a push that was
 * really delivered is marked, so a person with no working phone is never skipped for good. Same rules as the slide-up
 * (one ask per 90 days, never the same milestone twice, nothing after a review or two "not now"s).
 */
const MAX_PER_RUN = 150;

export type TestimonialPushRun = { checked: number; sent: number };

export async function runTestimonialPushes(): Promise<TestimonialPushRun | "not_installed" | "failed"> {
  const service = createSupabaseServiceRoleClient();
  const { data, error } = await service.from("push_devices").select("profile_id").limit(2000);
  if (error) return ["42P01", "PGRST205"].includes(error.code ?? "") ? "not_installed" : "failed";
  const people = [...new Set((data ?? []).map((d) => String((d as { profile_id: string }).profile_id)))];
  let checked = 0, sent = 0;
  for (const id of people) {
    if (sent >= MAX_PER_RUN) break;
    checked++;
    const pick = await pickAsk(id);
    if (!pick || pick.fromPending) continue; // nothing to ask, or the push already went out
    const result = await sendPush({ to: [id], kind: "testimonialAsk", values: {}, words: PUSH_WORDS[pick.milestone] });
    if (result.status !== "ok" || result.sent < 1) continue; // notifications off or no phone: try again another day
    const { error: saveError } = await service.from("testimonial_asks").insert({ profile_id: id, milestone: pick.milestone, outcome: "pending" });
    if (!saveError) sent++;
  }
  return { checked, sent };
}
