import { privateJson, selfServiceCaller } from "@/lib/account/selfServiceRequest";
import { roundsVisibilityFromBody } from "@/lib/platform/playerRoundsPrivacy";
import { setMyRoundsVisibility } from "@/lib/platform/playerRoundsServer";
import { myEngagementSetting, setMyEngagementSetting } from "@/lib/platform/liveRoundEngagementServer";

/** Settings → Privacy: PUT { visibility: "public" | "private" } for the signed-in golfer's profile (its Rounds).
 *  Website cookie or app Bearer token (Phase 7B, lib/account/selfServiceRequest.ts); private, never cached. */
export async function PUT(request: Request) {
  const caller = await selfServiceCaller(request);
  if ("error" in caller) return caller.error;
  const { current } = caller;
  if (current.status === "signed-out") return privateJson({ ok: false, error: "Log in to change your privacy." }, 401);
  if (current.status !== "ok") return privateJson({ ok: false, error: "Finish setting up your profile first." }, 409);

  const body = await request.json().catch(() => null) as { liveEngagement?: unknown } | null;
  // Live reactions & comments (owner 2026-12-07): { liveEngagement: "everyone" | "friends" | "off" }.
  if (body && "liveEngagement" in body) {
    const saved = await setMyEngagementSetting(current.profile.profileId, body.liveEngagement);
    if (saved.ok) return privateJson({ ok: true, liveEngagement: saved.value });
    const message = saved.code === "refused" ? saved.message : saved.code === "not_installed" ? "Reactions and comments aren't switched on yet." : "We couldn't save that. Try again.";
    return privateJson({ ok: false, error: message }, saved.code === "refused" ? 400 : saved.code === "not_installed" ? 503 : 500);
  }
  const visibility = roundsVisibilityFromBody(body);
  if (!visibility) return privateJson({ ok: false, error: "Choose Public or Private." }, 400);

  const result = await setMyRoundsVisibility(current.profile.profileId, visibility);
  if (result === "not-installed") return privateJson({ ok: false, error: "Privacy settings aren't switched on yet." }, 503);
  if (result === "failed") return privateJson({ ok: false, error: "We couldn't save that. Try again." }, 500);
  return privateJson({ ok: true, visibility });
}

/** GET: my Live reactions & comments setting and the choices my profile allows (Private: Friends only / Off). */
export async function GET(request: Request) {
  const caller = await selfServiceCaller(request);
  if ("error" in caller) return caller.error;
  const { current } = caller;
  if (current.status !== "ok") return privateJson({ ok: false, error: "Log in first." }, 401);
  const found = await myEngagementSetting(current.profile.profileId);
  return found ? privateJson({ ok: true, liveEngagement: found.setting, choices: found.choices }) : privateJson({ ok: false, error: "Profile not found." }, 404);
}
