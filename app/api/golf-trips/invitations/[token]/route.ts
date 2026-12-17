import { NextResponse } from "next/server";
import { refreshPredictOddsForPlayerAfter } from "@/lib/platform/predictOddsServer";
import { golfTripUrl } from "@/lib/platform/golfTripCreate";
import { isInviteToken } from "@/lib/platform/golfTripInvitations";
import { acceptGolfTripInvitation, getGolfTripInvitation } from "@/lib/platform/golfTripsServer";
import { pushTripLinkInviteAccepted } from "@/lib/notifications/acceptPushes";
import { tripProfileId } from "@/lib/profile/currentProfile";
import { enforcementEnabled } from "@/lib/account/accessPolicy";
import { getAccountLifecycleForRequest } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { privateJson, selfServiceCaller } from "@/lib/account/selfServiceRequest";
import { eventPlayers } from "@/lib/platform/joinPlayersServer";
import { tripDestination } from "@/lib/platform/destinationsServer";

const notFound = () => privateJson({ ok: false, error: "This invitation isn't valid anymore." }, 404);

/** Enforcement on: Pending accounts hold the invitation instead of joining. Null = not Pending, accept as normal. */
async function holdForPendingAccount(request: Request, token: string): Promise<NextResponse | null> {
  let lifecycle;
  try {
    lifecycle = await getAccountLifecycleForRequest(request);
  } catch {
    return privateJson({ ok: false, error: "We couldn't check your account. Try again." }, 503);
  }
  if (lifecycle.state === "unavailable") return privateJson({ ok: false, error: "We couldn't check your account. Try again." }, 503);
  if (lifecycle.state !== "pending") return null;
  const { data, error } = await createSupabaseServiceRoleClient().rpc("hold_golf_trip_invitation", { p_account: lifecycle.account.id, p_token: token });
  if (error) {
    console.error("hold_golf_trip_invitation failed:", error.code ?? "unknown");
    return privateJson({ ok: false, error: "We couldn't save this invitation. Try again." }, 500);
  }
  if ((data as { status?: string } | null)?.status !== "held") return notFound();
  return privateJson({ ok: true, status: "held", tripId: (data as { tripId?: string }).tripId ?? null,
    message: "Finish setting up your account and you'll join this trip." });
}

/** GET: what this invite link shows (trip, invited name, status) — never the invited email. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isInviteToken(token)) return notFound();
  const invitation = await getGolfTripInvitation(token);
  if (!invitation) return notFound();
  // Who's in, for the app's Join page (spec "Join pages", 2026-12-16): only for someone holding this working invite.
  const [players, destination] = await Promise.all([eventPlayers("trip", invitation.tripId, null), tripDestination(invitation.tripId)]);
  return NextResponse.json({ ok: true, invitation, players, destination });
}

/**
 * POST: the signed-in golfer accepts — their profile is attached to the invited member row. Safe to repeat.
 * With account enforcement on (Pending accounts Phase 5) a PENDING account's accept only HOLDS the invitation
 * (hold_golf_trip_invitation: no membership); Finish accepts it once the account is Active. Ineligible, restricted and
 * closed accounts are refused (middleware.ts / lib/account/accessPolicy.ts "invite", and selfServiceCaller wherever the
 * lifecycle foundation is installed). Website cookie or app Bearer token (Phase 7B); the answer is private.
 */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isInviteToken(token)) return notFound();
  const caller = await selfServiceCaller(request);
  if ("error" in caller) return caller.error;
  if (enforcementEnabled()) {
    const held = await holdForPendingAccount(request, token);
    if (held) return held;
  }
  try {
    const result = await acceptGolfTripInvitation(token, caller.current);
    if (result.status === "signed-out") return privateJson({ ok: false, error: "Log in or sign up to accept this invitation." }, 401);
    if (result.status === "no-profile") return privateJson({ ok: false, error: "Finish setting up your profile first." }, 409);
    if (result.status === "claimed") return privateJson({ ok: false, error: "Someone else already accepted this invitation." }, 409);
    if (result.status !== "accepted" && result.status !== "already_member") return notFound();
    const accepter = tripProfileId(caller.current);
    // Imported rounds landed on a profile (owner 2026-12-15): re-work the odds of every trip this player is on.
    if (result.status === "accepted" && accepter) refreshPredictOddsForPlayerAfter(accepter);
    if (result.status === "accepted" && accepter) pushTripLinkInviteAccepted(accepter, result.tripId); // "accepted" (in-app friend invites) + "joined" to the organizers
    return privateJson({ ok: true, status: result.status, tripId: result.tripId, url: golfTripUrl(result.tripId) });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "PGRST202" || code === "42883") return privateJson({ ok: false, error: "Trip invitations aren't switched on yet." }, 503);
    console.error(error instanceof Error ? error.message : error);
    return privateJson({ ok: false, error: "We couldn't accept this invitation. Try again." }, 500);
  }
}
