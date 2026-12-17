import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { formatCode, type CodeTournamentLookup } from "@/lib/platform/codeTournaments";
import { joinPlayersFromJson, type JoinPlayer } from "@/lib/platform/joinPlayers";
import { JoinInvitePage } from "~/components/join/JoinInvitePage.tsx";
import { apiJson } from "~/lib/api.ts";
import { joinPagePlayers, openJoinPlayer, tourneyJoinInvite, typedHandicap } from "~/lib/joinInvite.ts";
import { useJoinMe } from "~/lib/joinMe.ts";
import { typedJoinCode } from "~/lib/play.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Look = { status: "loading" } | { status: "found"; tournament: CodeTournamentLookup; players: JoinPlayer[] } | { status: "missing" } | { status: "error"; message: string };

/** The tourney itself opens on the Tourneys tab (its sheet): /tourneys?open=<id>. */
const openTourney = (id: string) => router.replace({ pathname: "/tourneys", params: { open: id } });

/**
 * Join a tourney by code (the Tourneys tab's code box, a scanned QR or a shared link). Look = the Join page (spec "Join
 * pages", owner 2026-12-16): the tourney · Who's in · my card · Join Tourney. Net asks for my handicap first (required,
 * −10 to 54, as before). Already in → Open Tourney; ended or no such code → says so.
 */
export default function JoinTourney() {
  useLightStatusBar();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = typedJoinCode(params.code ?? "");
  const [look, setLook] = useState<Look>({ status: "loading" });
  const [handicap, setHandicap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const me = useJoinMe();

  useEffect(() => {
    if (code.length !== 6) { setLook({ status: "missing" }); return; }
    let live = true;
    apiJson<{ tournament?: CodeTournamentLookup | null; players?: unknown }>(`/api/app/code-tournaments/lookup?code=${encodeURIComponent(code)}`).then((r) => {
      if (!live) return;
      if (!r.ok) setLook({ status: "error", message: r.error });
      else setLook(r.body.tournament ? { status: "found", tournament: r.body.tournament, players: joinPlayersFromJson(r.body.players) } : { status: "missing" });
    });
    return () => { live = false; };
  }, [code]);

  async function join(t: CodeTournamentLookup) {
    const typed = typedHandicap(handicap);
    if (t.scoring === "Net" && (!typed.ok || typed.value === null)) { setError("Enter a handicap index from -10 to 54."); return; }
    setBusy(true); setError(null);
    const r = await apiJson<{ id?: string }>("/api/app/code-tournaments/join", { method: "POST", body: { code, handicap: t.scoring === "Net" && typed.ok ? typed.value : null } });
    setBusy(false);
    if (r.ok && r.body.id) { openTourney(r.body.id); return; }
    setError(r.ok ? `Couldn't join ${t.name}. Try again.` : r.error);
  }

  const t = look.status === "found" ? look.tournament : null;
  const goTourneys = { label: "Go to Tourneys", onPress: () => router.navigate("/tourneys") };
  const canJoin = !!t && !t.member && t.status !== "ended";
  const action = look.status === "loading" ? null
    : !t || t.status === "ended" && !t.member ? goTourneys
    : t.member ? { label: "Open Tourney", onPress: () => openTourney(t.id) }
    : { label: "Join Tourney", onPress: () => void join(t) };
  const notice = look.status === "error" ? { title: "Something went wrong", text: look.message }
    : look.status === "missing" ? { title: code.length === 6 ? `No tourney has the code ${formatCode(code)}` : "This tourney link isn't working", text: "Check the code with your organizer and try again." }
    : t?.member ? { title: "You're already in this tourney" }
    : t?.status === "ended" ? { title: "This tourney has ended", text: "Ask the organizer if there's another one coming up." }
    : null;

  return <JoinInvitePage kind="tourney" invited invite={t ? tourneyJoinInvite(t) : null} loading={look.status === "loading"} notice={notice} action={action}
    busy={busy} problem={error} onBack={() => router.canGoBack() ? router.back() : router.navigate("/tourneys")} me={me}
    players={look.status === "found" ? joinPagePlayers(look.players) : null} onOpenPlayer={openJoinPlayer}
    handicap={canJoin && t!.scoring === "Net" ? { value: handicap, onChange: (v) => { setHandicap(v); setError(null); }, note: "This tourney is Net. Used for your net scores." } : null} />;
}
