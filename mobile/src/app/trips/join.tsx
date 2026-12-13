import { useEffect, useState } from "react";
import type { SFSymbol } from "expo-symbols";
import { router, useLocalSearchParams } from "expo-router";
import { tripDateRange } from "@/lib/platform/golfTripCreate";
import { joinResultFromJson, tripJoinValue, type JoinPreview } from "@/lib/platform/golfTripJoinLinks";
import { joinPageState } from "@/lib/platform/joinPageState";
import { JoinInvitePage } from "~/components/join/JoinInvitePage.tsx";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Look = { status: "loading" } | { status: "ready"; preview: JoinPreview | null } | { status: "error"; message: string };
const openTrip = (tripId: string, name?: string) => router.replace({ pathname: "/trips/[id]", params: { id: tripId, ...(name ? { name } : {}) } });

/**
 * Join a trip with its Trip link (spec "Invites cleanup" 2026-12-06; GET/POST /api/golf-trips/join/<TRIPID>-<key>).
 * The page states come from the shared joinPageState (the app is always signed in). Look = JoinInvitePage (the Start
 * Round look, owner 2026-12-12).
 */
export default function JoinTrip() {
  useLightStatusBar();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = tripJoinValue(params.code);
  const [look, setLook] = useState<Look>(code ? { status: "loading" } : { status: "ready", preview: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!code) return;
    let live = true;
    apiJson<{ preview?: JoinPreview | null }>(`/api/golf-trips/join/${encodeURIComponent(code)}`).then((reply) => {
      if (!live) return;
      setLook(reply.ok ? { status: "ready", preview: reply.body.preview ?? null } : { status: "error", message: reply.error });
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
  const dates = preview ? tripDateRange(preview.startDate, preview.endDate) : null;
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

  const invite = preview && shown !== "invalid" ? {
    title: preview.tripName,
    subtitle: preview.organizerName ? `Organized by ${preview.organizerName}` : "Golf Trip",
    lines: [
      ...(dates ? [{ icon: "calendar" as SFSymbol, text: dates }] : []),
      ...(preview.destination ? [{ icon: "mappin.and.ellipse" as SFSymbol, text: preview.destination }] : []),
    ],
  } : null;

  return <JoinInvitePage kind="trip" invite={invite} loading={look.status === "loading"} notice={notice} action={action} busy={busy} problem={error} />;
}
