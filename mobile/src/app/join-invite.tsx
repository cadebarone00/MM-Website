import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";
import { isEventKind, type EventKind } from "@/lib/platform/eventInvites";
import { joinPlayersFromJson, type InviteJoinView } from "@/lib/platform/joinPlayers";
import { destinationFromJson } from "@/lib/platform/destinations";
import { JoinInvitePage, type JoinInvite } from "~/components/join/JoinInvitePage.tsx";
import { apiJson } from "~/lib/api.ts";
import { joinDestination, joinPagePlayers, openDestination, leagueJoinInvite, openJoinPlayer, tourneyJoinInvite, tripJoinInvite, typedHandicap } from "~/lib/joinInvite.ts";
import { useJoinMe } from "~/lib/joinMe.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Look = { status: "loading" } | { status: "ready"; view: InviteJoinView | null } | { status: "error"; message: string } | { status: "declined" };

const NOUN: Record<EventKind, string> = { trip: "Trip", tourney: "Tourney", league: "League" };
const HOME: Record<EventKind, { label: string; path: "/golf-trips" | "/tourneys" | "/leagues" }> = {
  trip: { label: "Go to Golf Trips", path: "/golf-trips" }, tourney: { label: "Go to Tourneys", path: "/tourneys" }, league: { label: "Go to Leagues", path: "/leagues" },
};

function openEvent(kind: EventKind, id: string) {
  if (kind === "trip") router.replace({ pathname: "/trips/[id]", params: { id } });
  else if (kind === "league") router.replace({ pathname: "/leagues/[id]", params: { id } });
  else router.replace({ pathname: "/tourneys", params: { open: id } });
}

function eventBox(view: InviteJoinView): JoinInvite | null {
  const box = view.trip ? tripJoinInvite(view.trip) : view.tournament ? tourneyJoinInvite(view.tournament) : view.league ? leagueJoinInvite(view.league) : null;
  // A friend's invite says who sent it when that wasn't the organizer (their own line, first).
  return box && view.inviterName && !box.subtitle?.includes(view.inviterName) ? { ...box, lines: [{ icon: "person.fill", text: `Invited by ${view.inviterName}` }, ...box.lines] } : box;
}

/**
 * A friend's Trip / Tourney / League invite (Messages invite card, Activity; spec "Join pages", owner 2026-12-16):
 * GET /api/app/invites/<kind>/<inviteId> for the event + Who's in, POST the same to accept (Join) or decline.
 * Net events with no handicap on file ask for one (−10 to 54) before joining.
 */
export default function JoinInviteScreen() {
  useLightStatusBar();
  const params = useLocalSearchParams<{ kind?: string; id?: string }>();
  const kind: EventKind = isEventKind(params.kind) ? params.kind : "trip";
  const valid = isEventKind(params.kind) && typeof params.id === "string" && params.id.length > 0;
  const [look, setLook] = useState<Look>(valid ? { status: "loading" } : { status: "ready", view: null });
  const [handicap, setHandicap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const me = useJoinMe();
  const noun = NOUN[kind];

  useEffect(() => {
    if (!valid) return;
    let live = true;
    apiJson<{ view?: InviteJoinView | null }>(`/api/app/invites/${kind}/${encodeURIComponent(params.id!)}`).then((r) => {
      if (!live) return;
      if (!r.ok) { setLook({ status: "error", message: r.error }); return; }
      const view = r.body.view ?? null;
      setLook({ status: "ready", view: view ? { ...view, players: joinPlayersFromJson(view.players), destination: destinationFromJson(view.destination) } : null });
    });
    return () => { live = false; };
  }, [valid, kind, params.id]);

  const view = look.status === "ready" ? look.view : null;

  async function answer(accept: boolean) {
    if (!view) return;
    let value: number | null = null;
    if (accept && view.needsHandicap) {
      const typed = typedHandicap(handicap);
      if (!typed.ok || typed.value === null) { setError("Enter a handicap index from -10 to 54."); return; }
      value = typed.value;
    }
    setBusy(true); setError(null);
    const r = await apiJson<{ eventId?: string | null }>(`/api/app/invites/${kind}/${encodeURIComponent(view.inviteId)}`, { method: "POST", body: { accept, handicap: value } });
    setBusy(false);
    if (!r.ok) { setError(r.error || "Couldn't answer. Try again."); return; }
    if (!accept) { setLook({ status: "declined" }); return; }
    openEvent(kind, r.body.eventId ?? view.eventId);
  }
  const confirmDecline = () => Alert.alert("Decline this invite?", undefined, [
    { text: "Back", style: "cancel" },
    { text: "Decline", style: "destructive", onPress: () => void answer(false) },
  ]);

  const home = { label: HOME[kind].label, onPress: () => router.navigate(HOME[kind].path) };
  const action = look.status === "loading" ? null
    : view?.status === "member" ? { label: `Open ${noun}`, onPress: () => openEvent(kind, view.eventId) }
    : view?.status === "open" ? { label: `Join ${noun}`, onPress: () => void answer(true) }
    : home;
  const notice = look.status === "error" ? { title: "Something went wrong", text: look.message }
    : look.status === "declined" ? { title: "Invite declined", text: "If you change your mind, ask them to invite you again." }
    : look.status === "loading" ? null
    : !view ? { title: "This invite isn't working", text: "It may have been cancelled. Ask them to send it again." }
    : view.status === "member" ? { title: `You're already in this ${noun.toLowerCase()}` }
    : view.status === "closed" ? { title: "This invite is no longer open", text: "It was already answered, cancelled, or the event has moved on." }
    : null;
  const open = view?.status === "open" && look.status === "ready";

  return <JoinInvitePage kind={kind} invited invite={view && look.status === "ready" ? eventBox(view) : null} loading={look.status === "loading"} notice={notice}
    action={action} busy={busy} problem={error} onBack={() => router.canGoBack() ? router.back() : router.navigate(HOME[kind].path)} me={me}
    players={view && look.status === "ready" ? joinPagePlayers(view.players) : null} onOpenPlayer={openJoinPlayer}
    handicap={open && view.needsHandicap ? { value: handicap, onChange: (v) => { setHandicap(v); setError(null); }, note: `This ${noun.toLowerCase()} is Net. Used for your net scores.` } : null}
    decline={open ? { onPress: confirmDecline } : null}
    destination={view && look.status === "ready" ? joinDestination(view.destination) : null}
    onOpenDestination={view?.destination ? () => openDestination(view.destination!.slug) : undefined} />;
}
