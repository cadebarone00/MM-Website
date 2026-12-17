import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";
import { isInviteToken, type InvitationPreview } from "@/lib/platform/golfTripInvitations";
import { joinPlayersFromJson, type JoinPlayer } from "@/lib/platform/joinPlayers";
import { destinationFromJson, type DestinationSnapshot } from "@/lib/platform/destinations";
import { JoinInvitePage } from "~/components/join/JoinInvitePage.tsx";
import { apiJson } from "~/lib/api.ts";
import { joinDestination, joinPagePlayers, openDestination, openJoinPlayer, tripJoinInvite } from "~/lib/joinInvite.ts";
import { useJoinMe } from "~/lib/joinMe.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Look = { status: "loading" } | { status: "ready"; invitation: InvitationPreview | null; players: JoinPlayer[]; destination?: DestinationSnapshot | null } | { status: "declined" };

/**
 * Accept or decline a trip invitation (website GolfTripInviteResponse; GET /api/golf-trips/invitations/<token>,
 * POST …/<token> to accept, …/<token>/decline). The app is always signed in. Look = the Join page (spec "Join pages",
 * owner 2026-12-16): "You've been invited to" · the trip · Who's in · my card · Join Trip, Decline under it.
 */
export default function TripInvite() {
  useLightStatusBar();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const valid = isInviteToken(token);
  const [look, setLook] = useState<Look>(valid ? { status: "loading" } : { status: "ready", invitation: null, players: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const me = useJoinMe();

  useEffect(() => {
    if (!valid) return;
    let live = true;
    apiJson<{ invitation?: InvitationPreview; players?: unknown; destination?: unknown }>(`/api/golf-trips/invitations/${encodeURIComponent(token!)}`).then((reply) => {
      if (live) setLook({ status: "ready", invitation: reply.ok ? reply.body.invitation ?? null : null, players: reply.ok ? joinPlayersFromJson(reply.body.players) : [], destination: reply.ok ? destinationFromJson(reply.body.destination) : null });
    });
    return () => { live = false; };
  }, [valid, token]);

  async function respond(action: "accept" | "decline") {
    setBusy(true);
    setError(null);
    const reply = await apiJson<{ tripId?: string }>(`/api/golf-trips/invitations/${encodeURIComponent(token!)}${action === "decline" ? "/decline" : ""}`, { method: "POST" });
    setBusy(false);
    if (!reply.ok) { setError(reply.error); return; }
    if (action === "decline") { setLook({ status: "declined" }); return; }
    if (reply.body.tripId) router.replace({ pathname: "/trips/[id]", params: { id: reply.body.tripId } });
  }
  const confirmDecline = () => Alert.alert("Decline this invitation?", "The link will stop working.", [
    { text: "Back", style: "cancel" },
    { text: "Decline", style: "destructive", onPress: () => void respond("decline") },
  ]);

  const invitation = look.status === "ready" ? look.invitation : null;
  const goTrips = { label: "Go to Golf Trips", onPress: () => router.navigate("/golf-trips") };
  const open = invitation?.status === "open";
  const inTrip = invitation?.status === "yours" || invitation?.status === "already_member";

  const action = look.status === "loading" ? null
    : look.status === "declined" || !invitation || invitation.status === "claimed" ? goTrips
    : inTrip ? { label: "Open Trip", onPress: () => router.replace({ pathname: "/trips/[id]", params: { id: invitation.tripId, name: invitation.tripName } }) }
    : { label: "Join Trip", onPress: () => void respond("accept") };

  const notice = look.status === "declined" ? { title: "Invitation declined", text: "You said no to this trip. If you change your mind, ask the organizer for a new invite." }
    : look.status === "loading" ? null
    : !invitation ? { title: "This invitation isn't valid anymore", text: "It may have been cancelled, replaced by a newer link, or already answered. Ask the trip organizer to send you a new invite." }
    : invitation.status === "claimed" ? { title: "Invitation already used", text: "Someone already used this invite. If it was meant for you, ask the organizer for a new one." }
    : inTrip ? { title: "You're already in this trip" }
    : null;

  const invite = invitation && look.status === "ready" ? tripJoinInvite(invitation) : null;
  const players = look.status === "ready" && invite ? joinPagePlayers(look.players) : null;

  return <JoinInvitePage kind="trip" invited invite={invite} loading={look.status === "loading"} notice={notice} action={action} busy={busy} problem={error}
    onBack={() => router.canGoBack() ? router.back() : router.navigate("/golf-trips")} me={me} players={players} onOpenPlayer={openJoinPlayer}
    decline={open ? { onPress: confirmDecline } : null}
    destination={invite && look.status === "ready" ? joinDestination(look.destination) : null}
    onOpenDestination={look.status === "ready" && look.destination ? () => openDestination(look.destination!.slug) : undefined} />;
}
