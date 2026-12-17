import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { joinResultFromJson, tripJoinValue, type JoinPreview } from "@/lib/platform/golfTripJoinLinks";
import { joinPageState } from "@/lib/platform/joinPageState";
import { joinPlayersFromJson, type JoinPlayer } from "@/lib/platform/joinPlayers";
import { destinationFromJson, type DestinationSnapshot } from "@/lib/platform/destinations";
import { JoinInvitePage } from "~/components/join/JoinInvitePage.tsx";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useJoinMe } from "~/lib/joinMe.ts";
import { joinDestination, joinPagePlayers, openDestination, openJoinPlayer, tripJoinInvite } from "~/lib/joinInvite.ts";

type Look = { status: "loading" } | { status: "ready"; preview: JoinPreview | null; players: JoinPlayer[]; destination?: DestinationSnapshot | null } | { status: "error"; message: string };
const openTrip = (tripId: string, name?: string) => router.replace({ pathname: "/trips/[id]", params: { id: tripId, ...(name ? { name } : {}) } });

/**
 * Join a trip with its Trip link (spec "Invites cleanup" 2026-12-06; GET/POST /api/golf-trips/join/<TRIPID>-<key>).
 * The page states come from the shared joinPageState (the app is always signed in). Look = JoinInvitePage (the Start
 * Round look, owner 2026-12-12; "You've been invited to" + Who's in + my card, spec "Join pages" 2026-12-16).
 */
export default function JoinTrip() {
  useLightStatusBar();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = tripJoinValue(params.code);
  const [look, setLook] = useState<Look>(code ? { status: "loading" } : { status: "ready", preview: null, players: [] });
  const me = useJoinMe();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!code) return;
    let live = true;
    apiJson<{ preview?: JoinPreview | null; players?: unknown; destination?: unknown }>(`/api/golf-trips/join/${encodeURIComponent(code)}`).then((reply) => {
      if (!live) return;
      setLook(reply.ok ? { status: "ready", preview: reply.body.preview ?? null, players: joinPlayersFromJson(reply.body.players), destination: destinationFromJson(reply.body.destination) } : { status: "error", message: reply.error });
    });
    return () => { live = false; };
  }, [code]);

  async function join() {
    if (!code) return;
    setBusy(true);
    setError(null);
    const reply = await apiRaw<{ error?: string }>(`/api/golf-trips/join/${encodeURIComponent(code)}`, { method: "POST" });
    setBusy(false);
    const result = joinResultFromJson(reply.body);
    if (reply.status >= 200 && reply.status < 300 && (result.status === "joined" || result.status === "already_member")) { openTrip(result.tripId); return; }
    if (result.status === "expired") { setExpired(true); return; }
    setError(reply.status === 0 ? "We couldn't reach the server. Check your connection and try again." : reply.body?.error ?? "This invite link isn't working anymore.");
  }

  const preview = look.status === "ready" ? look.preview : null;
  const shown = expired ? "expired" : look.status === "ready" ? joinPageState(preview, true) : null;
  const goTrips = { label: "Go to Golf Trips", onPress: () => router.navigate("/golf-trips") };

  const action = look.status === "loading" ? null
    : look.status === "error" || shown === "invalid" || shown === "expired" ? goTrips
    : shown === "member" && preview ? { label: "Open Trip", onPress: () => openTrip(preview.tripId, preview.tripName) }
    : { label: "Join Trip", onPress: join };

  const notice = look.status === "error" ? { title: "Something went wrong", text: look.message }
    : shown === "invalid" ? { title: "This trip link isn't working", text: "The organizer may have reset it. Ask them to send you the new trip link." }
    : shown === "expired" ? { title: "This trip isn't taking new players", text: "Ask the organizer if they can still add you." }
    : shown === "member" ? { title: "You're already in this trip" }
    : null;

  const invite = preview && shown !== "invalid" ? tripJoinInvite(preview) : null;
  const players = look.status === "ready" && invite ? joinPagePlayers(look.players) : null;

  return <JoinInvitePage kind="trip" invited invite={invite} loading={look.status === "loading"} notice={notice} action={action} busy={busy} problem={error}
    onBack={() => router.canGoBack() ? router.back() : router.navigate("/golf-trips")} me={me} players={players} onOpenPlayer={openJoinPlayer}
    destination={invite && look.status === "ready" ? joinDestination(look.destination) : null}
    onOpenDestination={look.status === "ready" && look.destination ? () => openDestination(look.destination!.slug) : undefined} />;
}
