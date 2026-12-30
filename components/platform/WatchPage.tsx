"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { GolfTripHome } from "./GolfTripHome";
import { CodeTournamentHome } from "./CodeTournamentHome";
import { LeagueHome } from "./LeagueHome";
import { SavedTripSetupProvider } from "./SavedTripSetupProvider";
import { tapInStats } from "@/lib/platform/tapInStats";
import { savedTripPresentation } from "@/lib/platform/savedTripPresentation";
import { roundScoringFrom } from "@/lib/platform/teamPoints";
import type { RoundCompSettings } from "@/lib/platform/roundCompetition";
import type { SpectatorTrip, WatchView } from "@/lib/platform/watchView";
import homeStyles from "./GolfTripHome.module.css";
import styles from "./CodeTournament.module.css";
import tapStyles from "./TripTapIn.module.css";
import { LiveLoading } from "../tap-in/LiveLoading";

/** How often a watched trip checks for new scores (a watched tournament refreshes itself). */
const POLL_MS = 10_000;

/**
 * Watch with a code (/watch/<code>), no sign-in: a tournament's header and leaderboard, or a golf trip's Golf tab
 * (Leaderboard, Matches, Stats), read only and refreshing on their own. Everything private was removed on the server.
 * `sample` (the dev simulator): show this watcher's view, or "missing" for the unavailable message; nothing is loaded.
 * `toolbar`: shown under the top bar (The Maroon Live's Board | TV mode pills, owner 2026-11-23).
 * `brand`: the small word over a trip's name (Balata Live: "Balata", or "The Maroon" for its own events).
 */
/** `chrome: false` (a computer, owner 2026-12-14): the event's own header sits above (LiveHeader), so the page drops its top bar, switch and name block. */
export function WatchPage({ code, sample, toolbar, brand = "The Maroon", chrome = true }: { code: string; sample?: WatchView | "missing"; toolbar?: ReactNode; brand?: string; chrome?: boolean }) {
  const [view, setView] = useState<WatchView | null>(sample && sample !== "missing" ? sample : null);
  const [problem, setProblem] = useState<string | null>(sample === "missing" ? "This event isn't available." : null);
  const load = useCallback(async () => {
    if (sample) return;
    const reply = await fetch(`/api/watch/${encodeURIComponent(code)}`, { cache: "no-store" })
      .then((r) => r.json() as Promise<{ ok: boolean; code?: string } & Partial<WatchView>>).catch(() => null);
    if (reply?.ok && reply.kind) { setView(reply as WatchView); setProblem(null); return; }
    setProblem(reply === null ? "No connection. Scores will refresh when you're back online."
      : reply.code === "missing" ? "This event isn't available." : "Couldn't load this event. Trying again…");
  }, [code, sample]);
  useEffect(() => {
    const first = window.setTimeout(load, 0);
    // A watched tournament or league refreshes itself; a trip reloads here.
    const timer = window.setInterval(() => { if (document.visibilityState === "visible" && view?.kind !== "tournament" && view?.kind !== "league") void load(); }, POLL_MS);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [load, view?.kind]);

  // The Maroon Live: every live page (trip or tournament) has the same top bar, back to the directory.
  if (view?.kind === "tournament") return <div className={tapStyles.spectator}>{chrome && <><LiveTopBar />{toolbar}</>}{sample ? <CodeTournamentHome id="sample" meId={null} sample={{ tournament: view.tournament, spectator: true }} />
    : <CodeTournamentHome id="" meId={null} watchCode={code} />}</div>;
  if (view?.kind === "trip") return <SpectatorTrip trip={view.trip} problem={problem} toolbar={toolbar} brand={brand} chrome={chrome} />;
  if (view?.kind === "league") return <div className={tapStyles.spectator}>{chrome && <><LiveTopBar />{toolbar}</>}{sample ? <LeagueHome sample={{ league: view.league, meId: "", spectator: true }} /> : <LeagueHome watchCode={code} />}</div>;
  return <div className={tapStyles.spectator}>{chrome && <><LiveTopBar />{toolbar}</>}<main className={homeStyles.page}>{problem ? <p className={styles.status} role="alert">{problem}</p> : <LiveLoading />}</main></div>;
}

/** The top of every live page: back to The Maroon Live directory, and the brand. */
function LiveTopBar() {
  return <nav className={tapStyles.topBar} aria-label="Balata Live">
    <Link href="/balata-live" prefetch={false} className={tapStyles.topBack}><ChevronLeft size={18} aria-hidden="true" /> All events</Link>
    <span className={tapStyles.pill}>Balata Live</span>
  </nav>;
}

/** A trip's Golf tab for spectators: the same leaderboard and matches members see, built the same way. */
function SpectatorTrip({ trip, problem, toolbar, brand, chrome }: { trip: SpectatorTrip; problem: string | null; toolbar?: ReactNode; brand: string; chrome: boolean }) {
  const { savedTrip, scoring, setup, draft } = trip;
  const values = setup.values;
  const types = values.localCompetitionType as { individual: string | null; team: string | null } | undefined;
  const previewMatch = trip.match ?? { ...savedTripPresentation(savedTrip, scoring, undefined, values.teamNames),
    roundScoring: roundScoringFrom(savedTrip.rounds.map((r) => ({ number: r.roundNumber, dayNumber: r.dayNumber })), values.compFormats as Record<string, RoundCompSettings> | undefined,
      values.compRounds as Record<string, boolean> | undefined, Number(values.playerTotal) || savedTrip.members.length) };
  return <SavedTripSetupProvider tripId={savedTrip.trip.id} snapshot={setup} editable={false}>
    <div className={tapStyles.spectator}>
      {chrome && <><LiveTopBar />{toolbar}</>}
      {chrome && <header className={tapStyles.masthead}>
        <p className={tapStyles.brand}>{brand}</p>
        <h1 className={tapStyles.tripName}>{savedTrip.trip.name}</h1>
        <p className={tapStyles.summary}>{savedTrip.members.length} players{scoring ? ` / Round ${scoring.roundNumber}` : ""}</p>
        <p className={tapStyles.following}>Follow the scores. Know the story.</p>
      </header>}
      {problem &&<p className={tapStyles.notice} role="status">{problem}</p>}
    {/* Desktop (owner 2026-12-14): the board and stats controls on the left, a dashboard on the right. Phones just get the board. */}
    <div className={tapStyles.watchLayout}>
      <div className={tapStyles.watchBoard}>
        <GolfTripHome tripStats={tapInStats(trip)} spectator preview={draft} settingsHref="" previewMatch={previewMatch} competitionKey={savedTrip.trip.id}
          savedCompetitionType={types} savedTeamColors={values.teamColors as (string | null)[] | undefined} />
      </div>
      <aside className={tapStyles.watchDashboard} aria-label="Live dashboard"><p>Live rounds</p><span>Pick a player to follow their round. Coming soon.</span></aside>
    </div>
    </div>
  </SavedTripSetupProvider>;
}
