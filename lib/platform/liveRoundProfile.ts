import { parLabel } from "./golfTab.ts";
import { rankLeaderboard } from "./golfLeaderboardOrder.ts";
import type { GolfLeaderboardEntry, GolfMatchPreview, GolfMatchSide } from "./golfTripPreviewFixture.ts";
import { cardOf, leaderboard, type League } from "./leagues.ts";
import { previewFromWatch } from "./liveTvFromWatch.ts";
import { buildLiveRound, toParLabel, type LiveRound } from "./liveRounds.ts";
import type { ProfileHistoryRound } from "./playerRoundsRows.ts";
import { PLAYER_STAT_DEFS, playerStats, type PlayerStat, type TripRound } from "./tripInsights.ts";
import type { WatchView } from "./watchView.ts";

/**
 * The live round sheet as a player profile (project_specs.md "Live round profile", owner 2026-12-07): the Trip player
 * card is fed a GolfMatchPreview. Play (or an event the viewer can't see) = this one round on its own; a Trip / Tourney /
 * League the viewer may see = that event's preview (the same one the website's Balata Live uses), every round included.
 */
const NO_SIDE: GolfMatchSide = { name: "", winPct: 0, fairwayPct: "—", greenPct: "—", putts: "—", score: "—" };

/** The round's holes by hole index (hole 1 = 0), 18 long. */
function byHole<T>(round: LiveRound, pick: (h: LiveRound["holes"][number]) => T, empty: T): T[] {
  const out: T[] = Array(18).fill(empty);
  for (const h of round.holes) out[h.hole - 1] = pick(h);
  return out;
}

/** Play, or an event the viewer can't look inside: just this round. */
export function soloPreview(round: LiveRound): GolfMatchPreview {
  const done = round.status === "final" || (round.thru > 0 && round.thru === round.holes.length);
  const toPar = round.thru ? toParLabel(round.toPar) : "—";
  const row: GolfLeaderboardEntry = {
    position: "—", total: toPar, today: toPar, netTotal: toPar, netToday: toPar, thru: done ? "F" : String(round.thru),
    holes: byHole(round, (h) => h.strokes, null),
    golfer: { name: round.player.name, hcp: 0, thru: done ? "F" : round.thru ? `Thru ${round.thru}` : "", score: toPar, teeTime: "", course: round.course, avatarUrl: round.player.photoUrl, username: round.player.username },
  };
  return { round: 1, roundCount: 1, course: round.course, roundDate: round.startedAt.slice(0, 10), format: "Stroke Play", handicap: false, scoring: "Gross",
    par: byHole(round, (h) => h.par, 4), parIsReference: true, sides: [NO_SIDE, NO_SIDE], matches: [], leaderboard: [row] };
}

/** A league round as a preview (a league is one round): its leaderboard, gross or net as the league scores it. */
export function leaguePreview(league: League): GolfMatchPreview {
  const net = league.scoring === "Net";
  const rows = leaderboard(league, league.scoring).map((r): GolfLeaderboardEntry => {
    const label = r.toPar === null ? "—" : toParLabel(r.toPar);
    const thru = r.thru === 0 ? "—" : r.thru >= league.course.par.length ? "F" : String(r.thru);
    return { position: "—", total: net ? "—" : label, today: net ? "—" : label, netTotal: label, netToday: label, thru, holes: cardOf(league, r.profileId),
      golfer: { name: r.name, hcp: 0, thru, score: label, teeTime: "", course: league.course.name } };
  });
  return { round: 1, roundCount: 1, course: league.course.name, roundDate: league.date, format: "Stroke Play", handicap: net, scoring: league.scoring,
    par: league.course.par, parIsReference: false, sides: [NO_SIDE, NO_SIDE], matches: [], leaderboard: rows };
}

/** An event the viewer may see, as the player card reads it (trip and tourney from the shared Balata Live builder). */
export function eventPreview(view: WatchView, today: string): GolfMatchPreview | null {
  return view.kind === "league" ? leaguePreview(view.league) : previewFromWatch(view, today);
}

/**
 * Saved trips' Balata Live rows have no running to-par total yet (savedTripPresentation gap): fill the shown round's
 * gross total from the holes and par, so positions work. Rows that already have a total are left alone.
 */
export function withHoleTotals(match: GolfMatchPreview): GolfMatchPreview {
  const fill = (row: GolfLeaderboardEntry): GolfLeaderboardEntry => {
    if (row.total !== "—" && row.total.trim() !== "") return row;
    const played = row.holes.map((s, i) => (s === null ? null : s - (match.par[i] ?? 4))).filter((d): d is number => d !== null);
    if (!played.length) return row;
    const label = toParLabel(played.reduce((a, b) => a + b, 0));
    return { ...row, total: label, today: row.today === "—" || !row.today.trim() ? label : row.today };
  };
  return { ...match, leaderboard: match.leaderboard.map(fill) };
}

/** The player's row in a preview: by username first (names can repeat), then by name. */
export function playerRow(match: GolfMatchPreview, round: LiveRound): GolfLeaderboardEntry | null {
  const username = round.player.username;
  return (username && match.leaderboard.find((r) => r.golfer.username === username))
    || match.leaderboard.find((r) => r.golfer.name === round.player.name) || null;
}

export type ProfileCard = { match: GolfMatchPreview; name: string; net: boolean; holes: (number | null)[]; snapshot: { position: string; total: string; roundScore: string; thru: string }; solo: boolean };

/**
 * What the sheet shows: the event's card when there's an event preview with this player in it, else this round alone.
 * The event card's scores for the shown round come from the event; the solo card's from the live round.
 */
export function profileCard(round: LiveRound, eventMatch: GolfMatchPreview | null): ProfileCard {
  const event = eventMatch ? withHoleTotals(eventMatch) : null;
  const row = event ? playerRow(event, round) : null;
  if (event && row) {
    const net = event.scoring === "Net";
    const ranked = rankLeaderboard(event.leaderboard, { net }).find((r) => r.golfer.name === row.golfer.name) ?? row;
    return { match: event, name: row.golfer.name, net, holes: row.holes, solo: false,
      snapshot: { position: ranked.position, total: parLabel(net ? row.netTotal : row.total), roundScore: parLabel(net ? row.netToday : row.today), thru: row.thru } };
  }
  const solo = soloPreview(round);
  const only = solo.leaderboard[0];
  return { match: solo, name: only.golfer.name, net: false, holes: only.holes, solo: true, snapshot: { position: "—", total: only.total, roundScore: only.today, thru: only.thru } };
}

/** A live round's scored holes as a stats round (for "Today"). */
export function liveStatsRound(round: LiveRound): TripRound {
  const holes = round.holes.filter((h) => h.strokes !== null)
    .map((h) => ({ number: h.hole, par: h.par, strokes: h.strokes!, putts: h.putts, fairway: h.fairway, green: h.green }));
  return { profileId: round.player.profileId, course: { ref: null, name: round.course, place: "" }, holes, total: holes.reduce((t, h) => t + h.strokes, 0), holesPlayed: round.holes.length > 9 ? 18 : 9 };
}

/**
 * {Player}'s Stats on a Play round's sheet (owner 2026-12-07): each stat Overall (their saved rounds) vs Today (this round
 * so far) and the effect. Par 3s / 4s / 5s are shown as strokes (4.87), not to par. `better`: today beats their average
 * (green) or not (red); null when either side has no number yet.
 */
export type StatComparison = { id: string; label: string; unit: PlayerStat["unit"]; higher: boolean; par: 3 | 4 | 5 | null;
  overall: number | null; today: number | null; diff: number | null; better: boolean | null };
export function compareStats(saved: TripRound[], today: TripRound | null): StatComparison[] {
  const mine = (list: TripRound[], anySample: boolean) => {
    const stats = list.length ? playerStats(list.map((r) => ({ ...r, profileId: "me" })), () => "me", { anySample }) : [];
    return new Map(stats.map((s) => [s.id, s.ranking[0]?.value ?? null]));
  };
  const overall = mine(saved, false), now = mine(today && today.holes.length ? [today] : [], true);
  return PLAYER_STAT_DEFS.map((def) => {
    const par = def.id === "par3" ? 3 : def.id === "par4" ? 4 : def.id === "par5" ? 5 : null;
    const shift = (n: number | null | undefined) => (n == null ? null : par ? Math.round((n + par) * 100) / 100 : n);
    const o = shift(overall.get(def.id)), t = shift(now.get(def.id));
    const diff = o === null || t === null ? null : Math.round((t - o) * 100) / 100;
    return { id: def.id, label: def.label, unit: def.unit, higher: def.higher, par, overall: o, today: t, diff,
      better: diff === null || diff === 0 ? null : def.higher ? diff > 0 : diff < 0 };
  });
}

/**
 * A saved round as the live round page reads it (round posts, owner 2026-12-07): the same sheet, marked FINAL on the day
 * it was played. Shown as one round (the Play version), with its own scores and stats.
 */
export function savedRoundAsLive(round: ProfileHistoryRound, player: LiveRound["player"]): LiveRound {
  const holes = [...round.holes].sort((a, b) => a.number - b.number);
  const par: number[] = Array(18).fill(4);
  for (const h of holes) par[h.number - 1] = h.par;
  const tracked = { putts: holes.some((h) => h.putts !== null), fairways: holes.some((h) => h.fairway !== null), greens: holes.some((h) => h.green !== null) };
  const day = `${round.datePlayed}T12:00:00Z`;
  return buildLiveRound({
    kind: "play", sourceId: round.id, player, course: round.course.name, tee: round.tee?.name ?? null,
    order: holes.map((h) => h.number), par, yards: null,
    scores: holes.map((h) => ({ hole: h.number, strokes: h.strokes, putts: h.putts, fairway: h.fairway, green: h.green })),
    tracked, startedAt: day, finishedAt: day, event: null,
  });
}
