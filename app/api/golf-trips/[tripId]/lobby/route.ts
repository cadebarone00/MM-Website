import { randomBytes } from "node:crypto";
import { privateJson } from "@/lib/account/selfServiceRequest";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { pushPastTripInvite } from "@/lib/notifications/tripPushes";

/**
 * Import a trip → Lobby (owner 2026-12-14, supabase/imported_trip_claims.sql): the importer sees every player spot and
 * the trip's claim code. GET = the lobby; POST { memberId } = send that player's account their invite for the spot.
 */
type LobbyPlayer = { id: string; name: string; status: "me" | "joined" | "sent" | "open"; account: string | null; profileId: string | null };
type Lobby = { tripId: string; name: string; year: number; players: LobbyPlayer[] };

async function readLobby(profileId: string, tripId: string) {
  const db = createSupabaseServiceRoleClient();
  const [lobby, code] = await Promise.all([
    db.rpc("imported_trip_lobby", { p_profile: profileId, p_trip: tripId }),
    db.rpc("imported_trip_claim_code", { p_profile: profileId, p_trip: tripId }),
  ]);
  if (lobby.error?.code === "42501" || code.error?.code === "42501") return { status: "forbidden" as const };
  if (lobby.error || code.error || !lobby.data) throw new Error(lobby.error?.message ?? code.error?.message ?? "no lobby");
  return { status: "ok" as const, lobby: lobby.data as Lobby, code: code.data as string };
}

const UUID = /^[0-9a-f-]{36}$/i;

export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const current = await getCurrentProfile();
  if (current.status !== "ok") return privateJson({ ok: false, error: "Log in to see the lobby." }, 401);
  if (!UUID.test(tripId)) return privateJson({ ok: false, error: "Trip not found." }, 404);
  try {
    const read = await readLobby(current.profile.profileId, tripId);
    if (read.status === "forbidden") return privateJson({ ok: false, error: "Only the person who imported this trip can open its lobby." }, 403);
    // The account behind each spot stays on the server; the app only learns whether there is one.
    const players = read.lobby.players.map(({ profileId, ...p }) => ({ ...p, hasAccount: !!profileId || p.status === "me" || p.status === "joined" }));
    return privateJson({ ok: true, name: read.lobby.name, year: read.lobby.year, code: read.code, me: current.profile.displayName, players });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return privateJson({ ok: false, error: "Couldn't open the lobby. Try again." }, 500);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const current = await getCurrentProfile();
  if (current.status !== "ok") return privateJson({ ok: false, error: "Log in to send invites." }, 401);
  const body = (await request.json().catch(() => null)) as { memberId?: unknown } | null;
  const memberId = typeof body?.memberId === "string" ? body.memberId : "";
  if (!UUID.test(tripId) || !UUID.test(memberId)) return privateJson({ ok: false, error: "Pick a player." }, 400);
  try {
    const read = await readLobby(current.profile.profileId, tripId);
    if (read.status === "forbidden") return privateJson({ ok: false, error: "Only the person who imported this trip can send invites." }, 403);
    const player = read.lobby.players.find((p) => p.id === memberId);
    if (!player) return privateJson({ ok: false, error: "That player isn't on this trip." }, 404);
    if (player.status === "me" || player.status === "joined") return privateJson({ ok: false, error: `${player.name} already joined.` }, 409);
    if (!player.profileId) return privateJson({ ok: false, error: `${player.name} doesn't have the app yet. Text them the invite instead.` }, 409);
    const token = randomBytes(24).toString("base64url");
    const db = createSupabaseServiceRoleClient();
    const { error } = await db.rpc("link_imported_trip_player", { p_profile: current.profile.profileId, p_trip: tripId, p_member: memberId, p_user: player.profileId, p_token: token });
    if (error) return privateJson({ ok: false, error: error.code === "22023" || error.code === "42501" ? error.message : "Couldn't send the invite. Try again." }, error.code === "22023" || error.code === "42501" ? 409 : 500);
    pushPastTripInvite(tripId, current.profile.profileId, player.profileId, token, read.lobby.year);
    return privateJson({ ok: true, status: "sent" });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return privateJson({ ok: false, error: "Couldn't send the invite. Try again." }, 500);
  }
}
