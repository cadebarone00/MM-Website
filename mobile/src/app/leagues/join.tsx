import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { formatCode } from "@/lib/platform/codeTournaments";
import { joinPlayersFromJson, type JoinPlayer } from "@/lib/platform/joinPlayers";
import type { LeagueLookup } from "@/lib/platform/leagues";
import { JoinInvitePage } from "~/components/join/JoinInvitePage.tsx";
import { apiJson } from "~/lib/api.ts";
import { joinPagePlayers, leagueJoinInvite, openJoinPlayer, typedHandicap } from "~/lib/joinInvite.ts";
import { useJoinMe } from "~/lib/joinMe.ts";
import { typedJoinCode } from "~/lib/play.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Look = { status: "loading" } | { status: "found"; league: LeagueLookup; players: JoinPlayer[] } | { status: "missing" } | { status: "error"; message: string };

/**
 * Join a league by code, from the Leagues tab's code card or a shared link. Look = the Join page (spec "Join pages",
 * owner 2026-12-16): the league · Who's in · my card · Join League. Like before, my handicap (optional, −10 to 54) sits
 * above the button (net skins / pairs use it too). Already in → Open League; ended or no such code → says so.
 */
export default function JoinLeague() {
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
    apiJson<{ league?: LeagueLookup | null; players?: unknown }>(`/api/leagues/lookup?code=${encodeURIComponent(code)}`, { messages: { not_installed: "Leagues aren't set up in the database yet." } }).then((r) => {
      if (!live) return;
      if (!r.ok) setLook({ status: "error", message: r.error });
      else setLook(r.body.league ? { status: "found", league: r.body.league, players: joinPlayersFromJson(r.body.players) } : { status: "missing" });
    });
    return () => { live = false; };
  }, [code]);

  const open = (id: string) => router.replace({ pathname: "/leagues/[id]", params: { id } });
  const goLeagues = { label: "Go to Leagues", onPress: () => router.navigate("/leagues") };
  async function join(league: LeagueLookup) {
    const typed = typedHandicap(handicap);
    if (!typed.ok) { setError("Enter a handicap from -10 to 54, or leave it blank."); return; }
    setBusy(true); setError(null);
    const r = await apiJson<{ id?: string }>("/api/leagues/join", { method: "POST", body: { code, handicap: typed.value } });
    setBusy(false);
    if (r.ok && r.body.id) { open(r.body.id); return; }
    setError(r.ok ? `Couldn't join ${league.name}. Try again.` : r.error);
  }

  const league = look.status === "found" ? look.league : null;
  const canJoin = !!league && !league.member && league.status !== "ended";
  const action = look.status === "loading" ? null
    : !league || league.status === "ended" && !league.member ? goLeagues
    : league.member ? { label: "Open League", onPress: () => open(league.id) }
    : { label: "Join League", onPress: () => void join(league) };
  const notice = look.status === "error" ? { title: "Something went wrong", text: look.message }
    : look.status === "missing" ? { title: code.length === 6 ? `No league has the code ${formatCode(code)}` : "This league link isn't working", text: "Check the code with your organizer and try again." }
    : league?.member ? { title: "You're already in this league" }
    : league?.status === "ended" ? { title: "This league has ended", text: "Ask the organizer about the next season." }
    : null;

  return <JoinInvitePage kind="league" invited invite={league ? leagueJoinInvite(league) : null} loading={look.status === "loading"} notice={notice} action={action}
    busy={busy} problem={error} onBack={() => router.canGoBack() ? router.back() : router.navigate("/leagues")} me={me}
    players={look.status === "found" ? joinPagePlayers(look.players) : null} onOpenPlayer={openJoinPlayer}
    handicap={canJoin ? { value: handicap, onChange: (v) => { setHandicap(v); setError(null); }, note: "Used for anything net. Leave it blank if you don't have one." } : null} />;
}
