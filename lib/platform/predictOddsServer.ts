import "server-only";
import { dayMarks } from "@/lib/platform/tripFlow";
import { after } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTripForProfile, type GolfTripLoad } from "@/lib/platform/golfTripsServer";
import type { CurrentProfile } from "@/lib/profile/currentProfile";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { readLiveTripScoring, tripToday } from "@/lib/platform/tripScoringServer";
import { predictSettingsFrom, tripGolfView } from "@/lib/platform/tripHome";
import { tripSetupFromPreview } from "@/lib/platform/predictFromPreview";
import { savedTeamStrokes, savedTripMatchesByName, startedRounds } from "@/lib/platform/predictFromSaved";
import { predictStamp, runPredictServer, SERVER_SIMS, shortStamp } from "@/lib/platform/predictRun";
import { roundsDone, type Market } from "@/lib/platform/predictBets";
import { daySettled } from "@/lib/platform/predictResults";
import { loadRoundsFinished } from "@/lib/platform/roundState/server";
import { tripHasCompetition } from "@/lib/platform/tripCompetition";
import { predictShadow } from "@/lib/platform/predictSettle/server";
import { todaysTripRounds } from "@/lib/platform/tripScoring";
import { headlineKeys, holePrices, matchupPrices, poolByKey, poolsFor } from "@/lib/platform/predictPools";
import { alignBook, heldKeys } from "@/lib/platform/predictPicks";
import { predictMatchChances } from "@/lib/platform/tripCard";
import { modelPrice } from "@/lib/platform/predictMarket";
import { loadPredictProfiles, newestRoundDates } from "@/lib/platform/predictProfilesServer";
import { changeWallets, lastRealPrices, recordCandles, savedModelVersion, serverOdds, tripWallets, upToDate, REAL_MOVE } from "@/lib/platform/predictBookServer";
import { MODEL_KEY } from "@/lib/platform/predictMovers";
import { forgetHistory } from "@/lib/platform/tripCardOddsServer";
import { oddsUpToDateRule, waitBeforeRun, WAIT_BUDGET_MS, type RefreshRow } from "@/lib/platform/predictRefreshRules";
import { notifyPredictChanged } from "@/lib/platform/tripLiveSignal";
import { pushPredictMoves } from "@/lib/notifications/predictMovesServer";
import { pushPredictResults } from "@/lib/notifications/predictResultsServer";

/**
 * The server's own Predict odds (owner 2026-12-07: "the odds need to change after every round is entered … Biggest Movers
 * after each new round … the charts need to change accordingly, or there is no point"). Whenever a score or a round is
 * saved for anyone on a trip, the server works out the trip's odds exactly as the phones do (same trip data, player
 * profiles and matches → runPredict), moves them by everyone's bets (the house price) and adds every bet's main-line
 * prices to its chart, marked as a real move. Biggest Movers and the charts no longer depend on a phone having Predict
 * open. Hole-by-hole saves refresh at most every 30 seconds per trip (a save inside that waits for it, so the last hole
 * always lands); a finished card or a saved round refreshes straight away.
 */
const lastRun = new Map<string, number>();
/**
 * The odds model's version: raise it whenever a change to the model shifts prices on its own (2 = each player's own random
 * numbers, owner 2026-12-07). The first refresh on a new version resets the charts' starting point instead of counting the
 * shift as moves; today's moves are re-worked with the new model (midnight → now) when the phone sends its midnight.
 */
const MODEL_VERSION = 11; // 11 = each player's and everyone's birdies / doubles for the trip, hole 1 in Hole Bets (owner 2026-12-30); 10 = lists in a fixed order, past trips count 2x, Top 3 Finish carries Bottom 3 (owner 2026-12-29); 9 = Team Winner carries each team's average final points, the team box's PROJECTED (owner 2026-12-21); 8 = no rounds counts as the trip's average, not an 18 (owner 2026-12-20); 3 = the stats bets' own random numbers too; 4 = random pairings for unpaired players; 5 = 8,000 simulated trips on the server; 6 = Day and Session versions of every bet; 7 = 1,000 simulated trips on the server (owner 2026-12-16)
const SPACING_MS = 30_000;

/** A hole saved within 30 seconds of the last refresh waits for them to pass, then runs once for everything saved meanwhile. */
const waiting = new Set<string>();
/** When each trip's midnight odds were last worked out (at most once an hour). Only used before
 *  supabase/golf_trip_predict_refresh_spacing.sql is run: after that the database remembers it for every server. */
const morningRun = new Map<string, number>();
const MORNING_MINUTES = 60;
/** True = this server works out the trip's midnight odds now (none worked out in the last hour, on any server). */
async function morningDue(tripId: string): Promise<boolean> {
  const claim = await createSupabaseServiceRoleClient().rpc("claim_predict_morning", { p_trip: tripId, p_minutes: MORNING_MINUTES });
  if (!claim.error) return claim.data === true;
  // The SQL isn't run yet: this server's own memory (the old way).
  if (Date.now() - (morningRun.get(tripId) ?? 0) <= MORNING_MINUTES * 60_000) return false;
  morningRun.set(tripId, Date.now());
  return true;
}

/** `startOfDay`: the phone's local midnight + date, so a trip with no saved history yet starts from the odds as of then. */
type StartOfDay = { asOf: Date; day: string };

/**
 * `load` gives the trip as the signed-in caller sees it. It's worked out while the request is still open (the background
 * part after the reply can't always tell who's signed in), so callers pass `tripLoader(tripId, current)`.
 */
export async function refreshPredictOdds(tripId: string, load: () => Promise<GolfTripLoad>, force: boolean, startOfDay: StartOfDay | null = null, noWait = false): Promise<string> {
  const wait = SPACING_MS - (Date.now() - (lastRun.get(tripId) ?? 0));
  if (!force && wait > 0 && noWait) return "skipped: refreshed in the last 30 seconds";
  if (!force && wait > 0) {
    // Every hole counts (owner 2026-12-07: "a new candle for that minute the new info was added"): instead of dropping this
    // save, run once when the 30 seconds are up (one wait per trip; later saves in the meantime ride along).
    if (waiting.has(tripId)) return "skipped: a refresh is already waiting";
    waiting.add(tripId);
    await new Promise((resolve) => setTimeout(resolve, wait));
    waiting.delete(tripId);
  }
  lastRun.set(tripId, Date.now());
  const view = await load(); // the signed-in caller must be on the trip
  if (view.status !== "ok") return `skipped: trip ${view.status}`;
  if (view.trip.trip.imported) return "skipped: imported trip";
  const snapshot = await loadSavedTripSetup(view.trip);
  const values = snapshot.values as Record<string, unknown>;
  if (!predictSettingsFrom(values).on) return "skipped: Predict is off";
  // Today's live round as the phones see it (owner 2026-12-08): without it the server took Round 1 as "today", so from
  // Round 2 its Round-tab odds were off and its odds never matched a phone's.
  // Two rounds in one day (owner 2026-12-24): the trip's own round ("" = nobody's seat), the same whoever's save set
  // this off: the morning round until everyone who started it has submitted, then the afternoon one.
  const live = await readLiveTripScoring(view.trip, view.viewer.profileId, await tripToday(tripId), "").catch(() => null);
  const golf = tripGolfView(view.trip, values, live, view.viewer.profileId);
  const profiles = await loadPredictProfiles(view.trip, tripId);
  // Withdrawals (owner 2027-01-02): a withdrawal takes that player out of the math from the round they withdrew in.
  const withdrawals = view.trip.withdrawals ?? [];
  const saved = savedTripMatchesByName(values, snapshot.basis, view.trip.members, startedRounds(view.trip.rounds), withdrawals);
  const strokes = savedTeamStrokes(values, snapshot.basis, view.trip.members); // team wins by strokes (owner 2026-12-10)
  // Each round's golf day (owner 2026-12-08: Day bets), from the schedule: the slot key is "<day index>-<slot>".
  const days = [...tripSchedule(values, snapshot.basis).slots].sort((x, y) => x.number - y.number).map((slot) => Number(slot.key.split("-")[0]));
  // The odds snapshot every phone downloads (owner 2026-12-08): worked out again only when what they depend on changed
  // (a score, a round, a player, a pairing) or the model did; otherwise the saved odds are used as they are.
  // "Is the round finished?" is lib/platform/roundState's answer (owner 2026-12-30, one truth): a round's bets are decided only once its
  // cards are submitted, not when the last hole is typed in. (A round finished with holes missing still stays open: roundsDone.)
  // If it can't be read, nothing is worked out this time (owner 2027-01-01): the saved odds stay until the next look.
  // It used to fall back to the holes alone, and a match decided on the course then paid before the organizer ended
  // the round (found by the full-trip rehearsal, Round 7: one pick paid early while a read had failed).
  const finished = await loadRoundsFinished(view.trip, snapshot).catch(() => null);
  if (!finished) return "failed: couldn't read which rounds are ended; the saved odds stay until the next look";
  // The trip-long bets pay on the organizer's End Trip Comp (owner 2026-12-31), on a trip with a competition that ends
  // on or after the day that rule came in. Older trips and trips with no competition end with their last round, as before.
  const waitsForComp = tripHasCompetition(view.trip.trip.includes_tournament, values) && view.trip.trip.end_date >= "2026-12-31";
  // The ladder (owner 2027-01-01, lib/platform/tripFlow.ts): on a trip that ends on or after the day it came in, a Day
  // bet pays on the organizer's End Day. Older trips keep "the day is over when its rounds are".
  const onLadder = view.trip.trip.end_date >= "2027-01-01";
  const setup = { ...tripSetupFromPreview(golf.match, golf.structure, {}, profiles, saved, days, strokes), ...(finished ? { finished } : {}),
    ...(finished && waitsForComp ? { tripFinal: values.compEnded === true } : {}),
    // Predict's players are named by their trip name; a round number here is the round's index there.
    ...(withdrawals.length ? { withdrawn: Object.fromEntries(withdrawals.map((w) => [w.name, w.round - 1])) } : {}),
    ...(finished && onLadder ? { daysFinal: Object.fromEntries([...new Set(days)].map((day) => [day, dayMarks(values).ended[String(day)] === true])) } : {}) };
  const kept = await loadOddsSnapshot(tripId);
  // Odds from before lists had a fixed order: tie every open bet to who it's on now, before those odds are replaced
  // (owner 2026-12-29). If that can't be saved, the old odds stay until it can.
  if (kept && kept.modelVersion !== MODEL_VERSION) {
    const old = serverOdds(kept.markets), tied = await changeWallets(tripId, (book) => alignBook(book, old.pools, old.h2h));
    if (!tied.ok) return "failed: couldn't tie the open bets to their picks; the odds were left as they were";
  }
  // The lines people hold stay priced until they're decided, so every bet pays (owner 2026-12-29). A held line the saved
  // odds don't have (a bet placed while they were being worked out) means working them out again, once.
  const held = heldKeys(((await tripWallets(tripId)) ?? []).map((w) => w.book));
  const unpriced = (list: Market[]) => { if (!held.length) return ""; const pools = serverOdds(list).pools, gone = held.filter((k) => !poolByKey(pools, k)); return gone.length ? `~${shortStamp(gone.join("|"))}` : ""; };
  const base = predictStamp(setup);
  const reuse = kept && kept.modelVersion === MODEL_VERSION && kept.stamp === `${base}${unpriced(kept.markets)}`;
  const markets = reuse ? kept.markets : runPredictServer({ ...setup, held });
  const stamp = reuse ? kept.stamp : `${base}${unpriced(markets)}`;
  // Odds saved before Team Winner was kept on its own (owner 2026-12-08: the team bars showed nothing): fill it in.
  const needsTeam = reuse && markets.some((m) => m.bet === "teamWinner" && !m.span && !m.variant) && await teamMissing(tripId);
  const snapshotError = reuse && !needsTeam ? null : await saveOddsSnapshot(tripId, stamp, markets);
  if (snapshotError) return `failed: ${snapshotError}`; // no bet is paid from odds nobody can see
  // Decided bets pay out here, from the real scores (owner 2026-12-29). The wallets as they stood just before are kept for
  // the results notifications below.
  const odds = serverOdds(markets), walletsBefore = reuse ? null : await tripWallets(tripId);
  const paid = await changeWallets(tripId, (book) => upToDate(book, odds, setup.rounds));
  if (paid.changed) notifyPredictChanged(tripId, "market");
  // New odds saved: every open Predict on the trip downloads them now (owner 2026-12-16: told, not asking on a timer).
  if (!reuse && !snapshotError) notifyPredictChanged(tripId, "odds");
  const heads = new Set(markets.flatMap(headlineKeys));
  // Today's earlier changes (owner 2026-12-07: "why can't we see the changes from rounds from today"): with nothing saved
  // from before today, the odds as of the phone's midnight (rounds played before today, holes entered before then) are
  // saved as a real candle at midnight, so the charts and Biggest Movers show what today's rounds moved.
  const errors: string[] = snapshotError ? [`snapshot: ${snapshotError}`] : [];
  let morningSaved = 0;
  const fresh = markets.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
    p.chances.map((chance, outcome) => ({ key: p.key, outcome, price: Math.round(modelPrice(chance) * 10000) / 10000 })));
  // Worked out on opening Predict at most once an hour per trip (re-saving the same midnight prices is harmless), and
  // logged: the day it counts as "today", the newest round it sees, and how many bets differ from now.
  let morningNote = "";
  if (startOfDay && await morningDue(tripId)) {
    const morning = await loadPredictProfiles(view.trip, tripId, startOfDay.asOf, startOfDay.day);
    const early = runPredictServer(tripSetupFromPreview(golf.match, golf.structure, {}, morning, saved, days, strokes));
    const rows = early.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
      p.chances.map((chance, outcome) => ({ key: p.key, outcome, price: Math.round(modelPrice(chance) * 10000) / 10000, volume: REAL_MOVE })));
    const nowOf = new Map(fresh.map((r) => [`${r.key}#${r.outcome}`, r.price]));
    const diffs = rows.map((r) => Math.abs((nowOf.get(`${r.key}#${r.outcome}`) ?? r.price) - r.price));
    const newest = (await newestRoundDates(view.trip)).join(", ");
    morningNote = `; morning day ${startOfDay.day}, newest rounds ${newest || "none"}, ${diffs.filter((d) => d >= 0.005).length} bets differ (max ${(Math.max(0, ...diffs) * 100).toFixed(1)} pts)`;
    for (let i = 0; i < rows.length; i += 400) { const e = await recordCandles(tripId, rows.slice(i, i + 400), startOfDay.asOf.getTime()); if (e) errors.push(`midnight: ${e}`); }
    morningSaved = rows.length;
  }
  // A new model version: save today's prices fresh (with the new model's midnight odds before them when known) and the
  // version marker, so Biggest Movers starts over from here instead of showing the model's one-time shift.
  if ((await savedModelVersion(tripId)) !== MODEL_VERSION) {
    let starts = 0;
    if (startOfDay) {
      const morning = await loadPredictProfiles(view.trip, tripId, startOfDay.asOf, startOfDay.day);
      const early = runPredictServer(tripSetupFromPreview(golf.match, golf.structure, {}, morning, saved, days, strokes));
      const rows = early.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
        p.chances.map((chance, outcome) => ({ key: p.key, outcome, price: Math.round(modelPrice(chance) * 10000) / 10000, volume: 0 })));
      for (let i = 0; i < rows.length; i += 400) { const e = await recordCandles(tripId, rows.slice(i, i + 400)); if (e) errors.push(`model start: ${e}`); }
      starts = rows.length;
    }
    for (let i = 0; i < fresh.length; i += 400) { const e = await recordCandles(tripId, fresh.slice(i, i + 400).map((r) => ({ ...r, volume: REAL_MOVE }))); if (e) errors.push(`model: ${e}`); }
    const e = await recordCandles(tripId, [{ key: MODEL_KEY, outcome: 0, price: MODEL_VERSION / 100, volume: REAL_MOVE }]);
    if (e) errors.push(`marker: ${e}`);
    return `model updated to v${MODEL_VERSION}: saved ${fresh.length} prices (${starts} midnight starts)${errors.length ? ` ERRORS: ${errors.slice(0, 3).join(" | ")}` : ""}`;
  }
  // Only prices that changed (a quarter of a cent or more) since the last real price saved, each with the price before it
  // (so the candle opens at the old price and closes at the new one: the chart shows the jump, Biggest Movers reads it).
  // A first-ever price is saved as it is. Keeps the history small during a live round (owner 2026-12-07: "slow down?").
  const last = await lastRealPrices(tripId);
  const changed = fresh.filter((r) => { const was = last.get(`${r.key}#${r.outcome}`); return was === undefined || Math.abs(was - r.price) >= 0.0025; });
  const before = changed.flatMap((r) => { const was = last.get(`${r.key}#${r.outcome}`); return was === undefined ? [] : [{ key: r.key, outcome: r.outcome, price: was, volume: 0 }]; });
  for (let i = 0; i < before.length; i += 400) { const e = await recordCandles(tripId, before.slice(i, i + 400)); if (e) errors.push(`before: ${e}`); }
  const after = changed.map((r) => ({ ...r, volume: REAL_MOVE }));
  for (let i = 0; i < after.length; i += 400) { const e = await recordCandles(tripId, after.slice(i, i + 400)); if (e) errors.push(`after: ${e}`); }
  // Head To Head's and Hole Bets' charts (owner 2026-12-29 / 30): each one's chart line, when it moved a full point or more. Kept apart
  // from `changed`, so they never set off price alerts (Biggest Movers leaves them out too, in loadMovers).
  const matchups = [...matchupPrices(markets), ...holePrices(markets)].map((r) => ({ key: r.key, outcome: r.outcome, price: Math.round(modelPrice(r.chance) * 10000) / 10000, volume: REAL_MOVE }))
    .filter((r) => { const was = last.get(`${r.key}#${r.outcome}`); return was === undefined || Math.abs(was - r.price) >= 0.01; });
  for (let i = 0; i < matchups.length; i += 400) { const e = await recordCandles(tripId, matchups.slice(i, i + 400)); if (e) errors.push(`matchups: ${e}`); }
  // The notifications a price move sets off (Predict notifications Part 2, owner 2026-12-21), after the reply; only when
  // something changed. Not on a model update above (a one-time shift, not a move). `round` = the live round, if any.
  if (changed.length) pushPredictMoves({ trip: view.trip, pools: markets.flatMap(poolsFor), changed, round: live?.roundNumber ?? null });
  // How picks turned out (Part 3, owner 2026-12-21): whenever the odds were worked out again, changed prices or not.
  if (!reuse) {
    // Biggest Winner of the Day goes out with this run once every round dated today is finished (owner 2026-12-24).
    const today = await tripToday(tripId).catch(() => null);
    const todays = today ? todaysTripRounds(view.trip.rounds, today).map((r) => r.roundNumber) : [];
    // On the ladder the day is settled once the organizer has ended it (End Day), not with its last round.
    const settled = !!today && daySettled(roundsDone(setup), todays) && (!setup.daysFinal || todays.every((round) => setup.daysFinal![days[round - 1]] === true));
    pushPredictResults({ trip: view.trip, oldPools: kept ? kept.markets.flatMap(poolsFor) : null, pools: markets.flatMap(poolsFor), wallets: walletsBefore?.map((w) => ({ ...w, book: alignBook(w.book, odds.pools, odds.h2h) })) ?? null, daySettled: settled });
    // The settler in shadow (owner 2026-12-30, predictSettle/server.ts): logs where grading the finished bets from the
    // real submitted cards would differ from the grading above. It pays nothing and changes nothing; it never throws.
    if (today) { const note = await predictShadow({ trip: view.trip, snapshot, viewerId: view.viewer.profileId, today, live, finished, markets, pars: setup.rounds.map((r) => r.course.par), net: setup.net }); if (note) console.log(note); }
  }
  // One log line with everything needed to see what happened (owner 2026-12-07: charts / movers not showing).
  return `${reuse ? "odds unchanged" : "odds worked out"}; recorded ${changed.length} changed prices and ${matchups.length} matchups and holes (${fresh.length} prices, ${last.size} saved before, ${before.length} befores, midnight ${morningSaved}${morningNote})${errors.length ? ` ERRORS: ${errors.slice(0, 3).join(" | ")}` : ""}`;
}

/** The trip's saved odds snapshot (null = none yet, or the table isn't set up: supabase/golf_trip_predict_odds.sql). */
export type OddsSnapshot = { stamp: string; modelVersion: number; markets: Market[]; computedAt: string };
export async function loadOddsSnapshot(tripId: string): Promise<OddsSnapshot | null> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_predict_odds")
    .select("stamp, model_version, markets, computed_at").eq("golf_trip_id", tripId).maybeSingle();
  if (error || !data) return null;
  const row = data as { stamp: string; model_version: number; markets: Market[]; computed_at: string };
  return Array.isArray(row.markets) ? { stamp: row.stamp, modelVersion: row.model_version, markets: row.markets, computedAt: row.computed_at } : null;
}
/** When the trip's snapshot was saved, without its odds (for "anything newer?"). */
export async function oddsSnapshotTime(tripId: string): Promise<string | null> {
  const { data } = await createSupabaseServiceRoleClient().from("golf_trip_predict_odds").select("computed_at").eq("golf_trip_id", tripId).maybeSingle();
  return (data as { computed_at?: string } | null)?.computed_at ?? null;
}
/** True when the trip's saved odds have no Team Winner part yet (false when the column isn't added: nothing to fill). */
async function teamMissing(tripId: string): Promise<boolean> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_predict_odds").select("team").eq("golf_trip_id", tripId).maybeSingle();
  return !error && !!data && (data as { team?: unknown }).team == null;
}
async function saveOddsSnapshot(tripId: string, stamp: string, markets: Market[]): Promise<string | null> {
  const row = { golf_trip_id: tripId, stamp, model_version: MODEL_VERSION, sims: SERVER_SIMS, markets, computed_at: new Date().toISOString() };
  // Team Winner (the whole trip) on its own, for the My Trips cards and the trip board (owner 2026-12-08).
  const teamMarket = markets.find((m) => m.bet === "teamWinner" && !m.span && !m.variant);
  const team = teamMarket ? poolsFor(teamMarket)[0] : null;
  // `expected` (owner 2026-12-21): each team's average final points, for PROJECTED on the team box and My Trips cards.
  const expected = teamMarket?.kind === "outcomes" ? teamMarket.expected : undefined;
  const withTeam = { ...row, team: team ? { outcomes: team.outcomes, chances: team.chances, matches: predictMatchChances(markets), ...(expected ? { expected } : {}) } : null };
  let { error } = await createSupabaseServiceRoleClient().from("golf_trip_predict_odds").upsert(withTeam);
  // The team column isn't added yet (supabase/golf_trip_predict_odds.sql): save without it.
  if (error && ["42703", "PGRST204"].includes(error.code ?? "")) ({ error } = await createSupabaseServiceRoleClient().from("golf_trip_predict_odds").upsert(row));
  return error ? error.message : null;
}

/** The trip as this caller sees it, loaded later with the service role only (no request needed). */
export const tripLoader = (tripId: string, current: CurrentProfile) => () => getGolfTripForProfile(tripId, current);

/**
 * One calculation per trip at a time, always with the newest scores (owner 2026-12-08: "the most optimal way for heavy
 * amounts of hole inputs … and a lot of rounds finishing at the same time"; supabase/golf_trip_predict_refresh.sql).
 * The server runs on many instances at once, so an in-memory wait can't stop two of them working out the same trip: the
 * database notes each save, one worker claims the trip and works the odds out, then goes again if saves came in meanwhile
 * (so the last hole always lands); every other save finishes straight away. Before the SQL is run: the old way (a 30 s
 * wait per instance). Null = not set up.
 */
async function coalescedRefresh(tripId: string, run: () => Promise<string>): Promise<string | null> {
  const db = createSupabaseServiceRoleClient();
  const asked = await db.rpc("request_predict_refresh", { p_trip: tripId });
  if (asked.error) return ["PGRST202", "42883", "42P01"].includes(asked.error.code ?? "") ? null : `failed: ${asked.error.message}`;
  const notes: string[] = [], started = Date.now();
  let lastStart = await lastRunStart(tripId);
  // Inside the request's 120 s (waiting uses no CPU): one run a minute per trip; a save after this worker stops starts its own.
  for (let last = false; ;) {
    // A moment for a burst of saves (a group finishing a hole) to land, and a minute since the trip's last run started on
    // any server (owner 2026-12-16: a live round's hole saves were working the odds out non-stop). Waiting workers all wake
    // at the same moment; one claims the trip, the rest finish (their saves are in its run).
    let wait = waitBeforeRun(notes.length === 0, lastStart, Date.now());
    // No time left to wait a full minute: run straight away once more, so the last save always gets its odds, then stop.
    if (Date.now() - started + wait > WAIT_BUDGET_MS) { wait = 0; last = true; }
    await new Promise((resolve) => setTimeout(resolve, wait));
    const claim = await db.rpc("claim_predict_refresh", { p_trip: tripId, p_seconds: 55 });
    if (claim.error || claim.data !== true) return notes.length ? notes.join(" | ") : "skipped: another worker is on it (it picks this save up)";
    lastStart = Date.now();
    try { notes.push(await run()); } catch (e) { notes.push(`failed: ${e instanceof Error ? e.message : e}`); }
    const released = await db.rpc("release_predict_refresh", { p_trip: tripId });
    if (released.error || released.data !== true || last) break; // nothing new came in meanwhile (or out of time)
  }
  return notes.join(" | ");
}

/** When the trip's last odds run started (0 = never / unknown). */
async function lastRunStart(tripId: string): Promise<number> {
  const { data } = await createSupabaseServiceRoleClient().from("golf_trip_predict_refresh").select("started_at").eq("golf_trip_id", tripId).maybeSingle();
  const at = Date.parse((data as { started_at?: string | null } | null)?.started_at ?? "");
  return Number.isFinite(at) ? at : 0;
}

/**
 * Opening Predict (POST predict-refresh, owner 2026-12-16): only does real work when something is out of date. True =
 * nothing to do: the saved odds are on today's model, no score came in since the last run started (and none is running),
 * and the midnight odds were worked out in the last hour. Anything unknown (the SQL not run, a read failing) = false.
 */
export async function oddsUpToDate(tripId: string): Promise<boolean> {
  const db = createSupabaseServiceRoleClient();
  const [refresh, odds] = await Promise.all([
    db.from("golf_trip_predict_refresh").select("requested_at, started_at, running_until, morning_at").eq("golf_trip_id", tripId).maybeSingle(),
    db.from("golf_trip_predict_odds").select("model_version").eq("golf_trip_id", tripId).maybeSingle(),
  ]);
  if (refresh.error || odds.error || !refresh.data || !odds.data) return false;
  return oddsUpToDateRule(refresh.data as RefreshRow, (odds.data as { model_version: number }).model_version === MODEL_VERSION, Date.now(), MORNING_MINUTES);
}

/** After the reply (Next's `after`): never slows down or breaks the save that triggered it. */
export function refreshPredictOddsAfter(tripId: string, load: () => Promise<GolfTripLoad>, force: boolean, startOfDay: StartOfDay | null = null, noWait = false) {
  const task = async () => {
    try {
      // One worker per trip (no in-memory wait needed); the old way when the SQL isn't run yet.
      const coalesced = await coalescedRefresh(tripId, () => refreshPredictOdds(tripId, load, true, startOfDay));
      console.log(`predict odds refresh ${tripId}: ${coalesced ?? await refreshPredictOdds(tripId, load, force, startOfDay, noWait)}`);
    }
    catch (e) { console.error("predict odds refresh failed:", e instanceof Error ? e.message : e); }
  };
  try { after(task); } catch { void task(); }
}

/** A saved round (Play, import, league…): refresh the odds of every trip this golfer is on (their form changed). */
export function refreshPredictOddsForPlayerAfter(profileId: string) {
  forgetHistory(profileId); // their rounds just changed: never work the odds from the cached copy
  // The saver's verified profile id (saveMyPlayerRound's callers take it from the signed-in session): loads the trip as them.
  const current = { status: "incomplete", account: null, profileId, displayName: null } as unknown as CurrentProfile;
  const task = async () => {
    try {
      const { data } = await createSupabaseServiceRoleClient().from("golf_trip_members").select("golf_trip_id")
        .eq("profile_id", profileId).or("invitation_status.eq.accepted,role.eq.organizer").limit(50);
      for (const row of (data ?? []) as { golf_trip_id: string }[]) {
        const load = tripLoader(row.golf_trip_id, current);
        // Many rounds finishing together: each just notes it; one worker per trip works the odds out with all of them.
        const result = await (async () => (await coalescedRefresh(row.golf_trip_id, () => refreshPredictOdds(row.golf_trip_id, load, true))) ?? await refreshPredictOdds(row.golf_trip_id, load, true))()
          .catch((e) => `failed: ${e instanceof Error ? e.message : e}`);
        console.log(`predict odds refresh ${row.golf_trip_id} (round saved): ${result}`);
      }
    } catch (e) { console.error("predict odds refresh (player) failed:", e instanceof Error ? e.message : e); }
  };
  try { after(task); } catch { void task(); }
}
