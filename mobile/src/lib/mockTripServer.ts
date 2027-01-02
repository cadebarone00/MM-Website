import { SAMPLE_TRIP_ID, type LiveTripPage } from "@/lib/dev/sampleTripPage";
import { addMyItem } from "@/lib/platform/tripTravel";
import type { Place } from "@/lib/platform/venuePlaces";
import { setupPlan, validSetup } from "@/lib/platform/savedTripSetup";
import { validTripPars, type TripRoundPars } from "@/lib/platform/tripRoundPars";
import { matchDraftRounds } from "@/lib/platform/matchDraft";
import { applySelection, catchUpSelection, selectionResponse, selectionResults, type SelectionAction, type SelectionState } from "@/lib/platform/matchSelection";
import { resultsAsPositions, selectionRoomTeams, selectionRoundFrom, selectionRoundWithSavedLayout, selectionSourceRounds } from "@/lib/platform/matchSelectionSetup";
import type { BoxState } from "@/lib/platform/matchSelectionBox";
import { boxSessionFrom, runBoxRequest } from "@/lib/platform/matchSelectionBoxRun";
import { matchSelectionLockError, startedBoxes } from "@/lib/platform/matchSelectionBoxes";
import { holeEntriesFromBody, holeOpsFromBody, type TripRoundScoring } from "@/lib/platform/tripScoring";
import { pairsTripRounds, pairsTripStandings } from "@/lib/platform/pairsStandingsTrip";
import { tripFlow } from "@/lib/platform/tripFlow";
import { cardVersion, submissionCheck } from "@/lib/platform/tripSubmission";
import type { QueueScope, QueuedOp } from "@/lib/platform/scoringQueue";
import { groupCountsStarted } from "@/lib/platform/roundMoments";

/**
 * Trip simulator (project_specs.md "Trip simulator", 2026-11-30): a pretend server INSIDE the app for the made-up trip.
 * While the simulator is open, every call for SAMPLE_TRIP_ID is answered here from memory (lib/api.ts asks first), so the
 * real trip page works on it and nothing reaches the real database. Changes (Add Round, pars, Start round…) stay in
 * memory until the simulator resets. A call it doesn't know answers "Not in the simulator yet", never the real server.
 * Everything else (course search, profiles…) still goes to the real server.
 */
type Reply = { status: number; text: string };
type Store = { page: LiveTripPage; pars: Record<number, TripRoundPars>; selections: Record<string, SelectionState | null>; boxes: Record<string, { state: BoxState | null; rounds: string[] }>; edits: { golferProfileId: string; hole: number; editedAt: string; editedBy: string }[]; practice?: { comp: boolean; compEnded: boolean; day: boolean; ended: boolean; dayEnded: boolean } };
let store: Store | null = null;
const practiceQueue = new Map<string, QueuedOp[]>();
const queueKey = (scope: QueueScope) => `${scope.profileId}:${scope.tripId}:${scope.roundNumber}`;
export const mockScoringPractice = (tripId: string) => tripId === SAMPLE_TRIP_ID && !!store?.practice;
export const mockPracticeStorage = {
  async load(scope: QueueScope) { return structuredClone(practiceQueue.get(queueKey(scope)) ?? []); },
  async replace(scope: QueueScope, ops: QueuedOp[]) { practiceQueue.set(queueKey(scope), structuredClone(ops)); },
};

export function startMockTrip(page: LiveTripPage, scoringPractice = false): void {
  if (scoringPractice) practiceQueue.clear();
  store = { page: withSamplePlan(structuredClone(page)), pars: {}, selections: {}, boxes: {}, edits: [], ...(scoringPractice ? { practice: { comp: false, compEnded: false, day: false, ended: false, dayEnded: false } } : {}) };
  if (scoringPractice && store.page.scoring) {
    const scoring = store.page.scoring.scoring;
    store.page.scoring.scoring = { ...scoring, turnedOnAt: null, groups: scoring.groups.map((g) => ({ ...g, startedAt: null, startedBy: null, players: g.players.map((p) => ({ ...p, startedAt: null, submittedAt: null })) })), entries: [] };
  }
}
export function stopMockTrip(): void { store = null; practiceQueue.clear(); }

/** Simulator pick for the match boxes' comments row (project_specs.md "Match boxes — frosted glass look + comments row"). */
export type MockMatchComments = "many" | "few" | "none" | "off";
let matchComments: MockMatchComments = "many";
export function setMockMatchComments(mode: MockMatchComments): void { matchComments = mode; }
/** Simulator pick for Balata Live followers on Trip Home (project_specs.md "Balata Live — Follow"). */
export type MockFollowers = "none" | "few" | "many";
let followers: MockFollowers = "few";
export function setMockFollowers(mode: MockFollowers): void { followers = mode; }
/**
 * Simulator pick for how the live round is scored (owner 2026-12-30, docs/architecture/scoring-modes.md): "off" = as the
 * round is set (Attesting or Individual); "mine" = a Scorekeeper round where I keep my group's card; "theirs" = a
 * Scorekeeper round where another player of my group keeps it.
 */
export type MockScorekeeping = "off" | "mine" | "theirs";
let scorekeeping: MockScorekeeping = "off";
export function setMockScorekeeping(mode: MockScorekeeping): void { scorekeeping = mode; }
/** Switch the fictional viewer without discarding the simulator's round selections. */
export function setMockTripViewer(index: number): void {
  if (!store) return;
  const member = store.page.savedTrip.members[index];
  if (!member?.profileId) return;
  store.page.viewer = { profileId: member.profileId, memberId: member.id, role: member.role, isOrganizer: member.role === "organizer" };
  if (store.page.scoring) store.page.scoring.profileId = member.profileId;
}

/** Finish the other fictional cards so the organizer can end the practice round. */
export function finishMockTripOthers(): void {
  if (!store?.practice || !store.page.scoring) return;
  const current = store.page.scoring.scoring, me = store.page.viewer.profileId, now = new Date().toISOString();
  const entries = [...current.entries];
  for (const group of current.groups) for (const player of group.players) {
    if (player.profileId === me) continue;
    for (let hole = 1; hole <= 18; hole++) {
      if (entries.some((e) => e.scoredProfileId === player.profileId && e.enteredByProfileId === player.profileId && e.hole === hole)) continue;
      entries.push({ scoredProfileId: player.profileId, enteredByProfileId: player.profileId, hole, strokes: current.pars?.pars[hole - 1] ?? 4, putts: 2, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: now, version: 1 });
    }
  }
  store.page.scoring.scoring = { ...current, entries, groups: current.groups.map((g) => ({ ...g, players: g.players.map((p) => p.profileId === me ? p : { ...p, submittedAt: now, startedAt: p.startedAt ?? now }) })) };
}

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });
/** A round's scoring the simulator holds: the live (picked) round or a finished one. */
const roundOf = (s: Store, match: (round: TripRoundScoring) => boolean): TripRoundScoring | null =>
  (s.page.scoring && match(s.page.scoring.scoring) ? s.page.scoring.scoring : s.page.played?.find(match)) ?? null;
/** Put a changed round back where it came from. */
function putRound(s: Store, scoring: TripRoundScoring) {
  if (s.page.scoring?.scoring.roundNumber === scoring.roundNumber) s.page = { ...s.page, scoring: { ...s.page.scoring, scoring } };
  else s.page = { ...s.page, played: (s.page.played ?? []).map((r) => r.roundNumber === scoring.roundNumber ? scoring : r) };
}
const notYet = (): Reply => json(501, { ok: false, error: "Not in the simulator yet.", code: "simulator", message: "Not in the simulator yet." });

/** The pretend server's answer for this call, or null when it isn't for the made-up trip (the real server answers). */
export function mockReply(path: string, method: string, body: unknown): Reply | null {
  const [route, query = ""] = path.split("?");
  const app = `/api/app/golf-trips/${SAMPLE_TRIP_ID}`, site = `/api/golf-trips/${SAMPLE_TRIP_ID}`;
  if (route !== app && !route.startsWith(`${site}`) && !route.startsWith(`${app}/`)) return null;
  if (!store) return json(404, { ok: false, error: "The simulator's trip is closed." });
  const s = store;
  const params = new URLSearchParams(query);

  if (route === app && method === "GET") {
    const view = params.get("view") ?? "page";
    if (view === "settings") return json(200, { ok: true, data: { status: "ok", savedTrip: s.page.savedTrip, viewer: s.page.viewer, setupSnapshot: s.page.setupSnapshot } });
    if (view === "flights") return json(200, { ok: true, data: { status: "ok", flights: [], available: true } });
    // Like the real route: quiet reloads (?played=skip) leave out the finished rounds the phone already has.
    if (params.get("played") === "skip") { const { played: _skipped, ...page } = s.page; return json(200, { ok: true, data: page }); }
    return json(200, { ok: true, data: s.page });
  }

  // The match boxes' comments row: pretend commenters from the trip's own members, by the simulator's pick.
  if (route === `${app}/match-comments` && method === "GET") {
    const people = s.page.savedTrip.members.filter((m) => m.profileId).map((m) => ({ id: m.profileId!, name: m.displayName, photoUrl: null }));
    const data = Object.fromEntries((params.get("players") ?? "").split(",").filter(Boolean).map((player, i) => {
      if (matchComments === "off") return [player, { on: false, count: 0, people: [] }];
      if (matchComments === "none") return [player, { on: true, count: 0, people: [] }];
      const many = matchComments === "many";
      const who = people.filter((p) => p.id !== player).slice(i % 3, (i % 3) + (many ? 3 : 1));
      return [player, { on: true, count: many ? 7 + i * 3 : 1, people: who }];
    }));
    return json(200, { ok: true, data });
  }

  // Balata Live followers: pretend account followers (made-up people, not the trip's members) + some without an account.
  if (route === `${app}/followers` && method === "GET") {
    const people = ["Jordan Reyes", "Sam Kelly", "Alex Rowe", "Chris Moss", "Taylor Burke"].map((name, i) => ({ profileId: `00000000-0000-4000-8000-00000000f0${i}0`, name, username: name.split(" ")[0].toLowerCase(), photoUrl: null }));
    const shown = followers === "none" ? [] : followers === "few" ? people.slice(0, 2) : people;
    const count = followers === "none" ? 0 : followers === "few" ? 3 : 1240;
    return json(200, { ok: true, count, people: shown.slice(0, 3), ...(params.get("all") === "1" ? { list: shown } : {}) });
  }

  const sub = route.slice((route.startsWith(`${app}/`) ? app : site).length);
  if (s.practice && s.page.scoring) {
    const practice = s.practice, scoring = s.page.scoring.scoring, round = scoring.roundNumber;
    const flow = () => tripFlow({ comp: { has: true, started: practice.comp, ended: practice.compEnded }, days: [{ key: "0", date: s.page.savedTrip.rounds[0]?.playDate ?? "", started: practice.day, ended: practice.dayEnded,
      rounds: [{ number: round, slotKey: "0-0", course: s.page.savedTrip.rounds[0]?.courseName ?? "Course", turnedOn: !!scoring.turnedOnAt, ended: practice.ended,
        players: scoring.groups.flatMap((g) => g.players.map((p) => ({ id: p.profileId, name: p.displayName, state: p.submittedAt ? "submitted" as const : p.startedAt ? "live" as const : "notStarted" as const, thru: null, score: null }))) }] }] });
    if (sub === "/scoring/round-control") {
      if (method === "GET") return json(200, { ok: true, rounds: [], comp: { has: true, started: practice.comp, complete: practice.dayEnded, ended: practice.compEnded }, flow: flow() });
      if (method === "POST") {
        if (!s.page.viewer.isOrganizer) return json(403, { ok: false, error: "Only the organizer can end the round." });
        const action = (body as { action?: string }).action;
        if (action === "end" && flow().days[0].rounds[0].end.allowed) { practice.ended = true; return json(200, { ok: true }); }
        return json(400, { ok: false, error: flow().days[0].rounds[0].end.why ?? "The round cannot be ended yet." });
      }
    }
    if (sub === "/competition" && method === "POST") {
      if (!s.page.viewer.isOrganizer) return json(403, { ok: false, error: "Only the organizer can run the trip." });
      const action = (body as { action?: string }).action;
      if (action === "start") { practice.comp = true; s.page.setupSnapshot.values.compStarted = true; return json(200, { ok: true }); }
      if (action === "startDay" && flow().days[0].start.allowed) { practice.day = true; s.page.setupSnapshot.values.daysStarted = { "0": true }; return json(200, { ok: true }); }
      if (action === "endDay" && flow().days[0].end.allowed) { practice.dayEnded = true; return json(200, { ok: true }); }
      if (action === "end") {
        const step = flow().comp.end;
        if (!step.allowed) return json(400, { ok: false, error: step.why ?? "The trip competition cannot be ended yet." });
        practice.compEnded = true; s.page.setupSnapshot.values.compEnded = true;
        return json(200, { ok: true });
      }
      if (action === "reopen" && flow().comp.reopen.allowed) {
        if (practice.compEnded) { practice.compEnded = false; s.page.setupSnapshot.values.compEnded = false; }
        else { practice.comp = false; s.page.setupSnapshot.values.compStarted = false; }
        return json(200, { ok: true });
      }
      return json(400, { ok: false, error: flow().days[0].start.why ?? "That step is not available yet." });
    }
    if (sub === "/scoring/start" && method === "POST") {
      const input = body as { groupId?: string; turnOn?: boolean };
      const at = new Date().toISOString();
      if (input.turnOn) {
        if (!s.page.viewer.isOrganizer || !flow().days[0].rounds[0].turnOn.allowed) return json(400, { ok: false, error: flow().days[0].rounds[0].turnOn.why ?? "Cannot turn on this round." });
        s.page.scoring.scoring = { ...scoring, turnedOnAt: at };
        s.page.savedTrip.rounds = s.page.savedTrip.rounds.map((r) => r.roundNumber === round ? { ...r, turnedOnAt: at } : r);
        return json(200, { ok: true });
      }
      if (!scoring.turnedOnAt) return json(400, { ok: false, error: "The organizer turns the round on first." });
      const me = s.page.viewer.profileId;
      const group = scoring.groups.find((g) => g.id === input.groupId && g.players.some((p) => p.profileId === me));
      if (!group) return json(403, { ok: false, error: "You are not in this group." });
      s.page.scoring.scoring = { ...scoring, groups: scoring.groups.map((g) => {
        if (g.id !== group.id) return g;
        const players = g.players.map((p) => p.profileId === me ? { ...p, startedAt: p.startedAt ?? at } : p);
        return groupCountsStarted(players.filter((p) => p.startedAt).length, players.length)
          ? { ...g, players, startedAt: g.startedAt ?? at, startedBy: g.startedBy ?? me } : { ...g, players };
      }) };
      return json(200, { ok: true, startedAt: at });
    }
    if (sub === "/scoring/submit" && method === "POST") {
      const input = body as { golferProfileId?: string; cardVersion?: number };
      const id = s.page.viewer.profileId, check = submissionCheck(scoring, id, id, [], false);
      if (input.golferProfileId !== id) return json(403, { ok: false, error: "This is not your card." });
      if (!check.ok) return json(200, { ok: true, status: "rejected", reason: check.reason, holes: "holes" in check ? check.holes : [], scoring });
      if (input.cardVersion !== cardVersion(scoring, id)) return json(200, { ok: true, status: "rejected", reason: "stale", holes: [], scoring });
      const attestee = scoring.groups.flatMap((g) => g.players).find((p) => p.attesterProfileId === id);
      const missing = attestee ? Array.from({ length: 18 }, (_, i) => i + 1).filter((hole) => {
        const own = scoring.entries.find((e) => e.scoredProfileId === attestee.profileId && e.enteredByProfileId === attestee.profileId && e.hole === hole)?.strokes;
        const marked = scoring.entries.find((e) => e.scoredProfileId === attestee.profileId && e.enteredByProfileId === id && e.hole === hole)?.strokes;
        return own == null || marked == null || own !== marked;
      }) : [];
      if (missing.length) return json(200, { ok: true, status: "rejected", reason: "attest-mismatch", holes: missing, scoring });
      const at = new Date().toISOString();
      s.page.scoring.scoring = { ...scoring, groups: scoring.groups.map((g) => ({ ...g, players: g.players.map((p) => p.profileId === id ? { ...p, submittedAt: at } : p) })) };
      return json(200, { ok: true, status: "submitted", submittedAt: at, scoring: s.page.scoring.scoring });
    }
  }
  // The Pairs leaderboard (owner 2026-12-16): the real rules (pairsStandingsTrip.ts) on the made-up trip's rounds.
  if (sub === "/pairs-standings" && method === "GET") {
    const rounds = [...(s.page.played ?? []), ...(s.page.scoring ? [s.page.scoring.scoring] : [])];
    const prepared = pairsTripRounds({ trip: s.page.savedTrip, values: s.page.setupSnapshot.values as Record<string, unknown>, basis: s.page.setupSnapshot.basis,
      scoring: (round) => rounds.find((r) => r.roundNumber === round) ?? null });
    if (!prepared) return json(200, { standings: null });
    // Net rounds: each player's strokes from the made-up handicaps (full handicap, by stroke index).
    const received = (round: number) => {
      const net = s.page.netInputs?.[round];
      if (!net) return undefined;
      return Object.fromEntries(prepared.pairs.flat().map((name) => {
        const id = [...prepared.nameOf].find(([, n]) => n === name)?.[0];
        const h = Math.max(0, Math.round(id ? net.handicapById[id] ?? 0 : 0));
        return [name, net.strokeIndex.map((si) => Math.floor(h / 18) + (si <= h % 18 ? 1 : 0))];
      }));
    };
    return json(200, { standings: pairsTripStandings(prepared, received) });
  }
  // Match Selection boxes (2026-12-05 spec): the same runner as the real route, with the box's state kept in memory.
  if (sub === "/match-selection/box" && (method === "GET" || method === "POST")) {
    const input = (body ?? {}) as Record<string, unknown>;
    const boxId = method === "GET" ? params.get("box") : input.box;
    if (typeof boxId !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(boxId)) return json(400, { error: "Pick a match selection." });
    const { values } = s.page.setupSnapshot;
    const accepted = s.page.savedTrip.members.filter(member => member.invitationStatus === "accepted" && member.profileId);
    const ids = accepted.map(member => member.profileId!);
    const rounds = selectionSourceRounds(s.page.savedTrip);
    const session = boxSessionFrom(matchDraftRounds(values, rounds, ids.length), boxId);
    if (!session) return json(404, { error: "This match selection isn't set up yet." });
    const teams = selectionRoomTeams(values, ids);
    const me = s.page.viewer.profileId;
    const saved = s.boxes[boxId] ?? { state: null, rounds: [] };
    const out = runBoxRequest({ session, savedRounds: saved.state ? saved.rounds : null, savedType: startedBoxes(values)[boxId]?.type ?? null, ...teams, memberIds: ids, teeMatches: values.teeMatches, state: saved.state,
      members: accepted.map(member => ({ profileId: member.profileId!, name: member.displayName, avatarUrl: member.avatarUrl, username: member.username })),
      viewer: { profileId: me, isOrganizer: s.page.viewer.isOrganizer, team: teams.rosters[0].includes(me) ? 0 : teams.rosters[1].includes(me) ? 1 : null, captainOf: teams.captains[0] === me ? 0 : teams.captains[1] === me ? 1 : null },
      action: method === "POST" ? input as never : null, now: Date.now() });
    if (!("body" in out)) return json(out.status, { error: out.error });
    if (out.changed) {
      const keys = session.rounds.map(round => round.key);
      s.boxes[boxId] = { state: out.state, rounds: keys };
      const started = { ...((values.startedMatchBoxes as Record<string, unknown>) ?? {}) };
      if (out.state) started[boxId] = { rounds: keys, type: session.type }; else delete started[boxId];
      let next: Record<string, unknown> = { ...values, startedMatchBoxes: started };
      if (out.results) for (const [key, matches] of Object.entries(out.results)) next = { ...next,
        teeMatches: { ...(next.teeMatches as object ?? {}), [key]: Object.fromEntries(matches.map((match, index) => [String(index), match])) },
        matchSelectionResults: { ...(next.matchSelectionResults as object ?? {}), [key]: matches },
        completedMatchDrafts: [...new Set([...(Array.isArray(next.completedMatchDrafts) ? next.completedMatchDrafts : []), key])] };
      // Like the database: the setup only changes when the box starts, resets or is confirmed.
      if (out.results || !!out.state !== boxId in ((values.startedMatchBoxes as object) ?? {})) { s.page.setupSnapshot.values = next; s.page.setupSnapshot.revision++; }
    }
    return json(200, out.body);
  }
  if (sub === "/match-selection" && (method === "GET" || method === "POST")) {
    const input = (body ?? {}) as Record<string, unknown>;
    const key = method === "GET" ? params.get("round") : input.round;
    if (typeof key !== "string" || !/^[0-9]{1,2}-[0-9]$/.test(key)) return json(400, { error: "Pick a round." });
    const { values } = s.page.setupSnapshot;
    const accepted = s.page.savedTrip.members.filter(member => member.invitationStatus === "accepted" && member.profileId);
    const ids = accepted.map(member => member.profileId!);
    const rounds = selectionSourceRounds(s.page.savedTrip);
    const draft = matchDraftRounds(values, rounds, ids.length).find(round => round.key === key);
    const configured = draft && selectionRoundFrom(draft);
    if (!configured) return json(404, { error: "This round isn't set up for match selection." });
    const teams = selectionRoomTeams(values, ids);
    let state = s.selections[key] ?? null;
    // Like the real route: a round in a Match Selection box is selected through the box.
    if (draft?.box && !state) return json(409, { error: "This round is part of a Match Selection box. Open it in the app." });
    const round = selectionRoundWithSavedLayout(configured, state, null);
    const me = s.page.viewer.profileId;
    const viewer = { profileId: me, isOrganizer: s.page.viewer.isOrganizer, team: teams.rosters[0].includes(me) ? 0 as const : teams.rosters[1].includes(me) ? 1 as const : null,
      captainOf: teams.captains[0] === me ? 0 as const : teams.captains[1] === me ? 1 as const : null };
    const now = Date.now();
    if (state) state = catchUpSelection(round, teams.rosters, state, now).state;
    if (method === "POST") {
      if (!["start", "place", "remove", "submit", "lock", "randomize", "reset", "confirm"].includes(String(input.action))) return json(400, { error: "Invalid request." });
      const result = applySelection(round, teams.rosters, state, viewer, input as unknown as SelectionAction, now, Math.random, teams.captains);
      if (result.error) return json(/^Only |turn/.test(result.error) ? 403 : 400, { error: result.error });
      state = result.state;
      if (state?.confirmedAt) {
        const results = resultsAsPositions(selectionResults(round, state), ids);
        s.page.setupSnapshot.values = { ...values, teeMatches: { ...(values.teeMatches as object ?? {}), [key]: Object.fromEntries(results.map((match, index) => [String(index), match])) },
          completedMatchDrafts: [...new Set([...(Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts : []), key])] };
        s.page.setupSnapshot.revision++;
      }
    }
    s.selections[key] = state;
    return json(200, selectionResponse({ round, ...teams, state, viewer, now, members: accepted.map(member => ({ profileId: member.profileId!, name: member.displayName, avatarUrl: member.avatarUrl, username: member.username })) }));
  }
  if (sub === "/setup") {
    if (method === "GET") return json(200, { values: s.page.setupSnapshot.values, revision: s.page.setupSnapshot.revision });
    if (method === "PUT") {
      const input = body as { values?: Record<string, unknown>; revision?: number } | null;
      if (!input?.values || !validSetup(input.values)) return json(400, { error: "Invalid settings." });
      if (input.revision !== s.page.setupSnapshot.revision) return json(409, { error: "Settings changed on another device." });
      if (!s.page.viewer.isOrganizer) return json(403, { error: "Only the organizer can change trip setup." });
      // Like the real route: started match selections and running ones' teams are locked.
      const locked = matchSelectionLockError(s.page.setupSnapshot.values, input.values);
      if (locked) return json(409, { error: locked });
      try {
        const plan = setupPlan(s.page.savedTrip, s.page.setupSnapshot.basis, input.values);
        s.page = {
          ...s.page,
          savedTrip: { ...s.page.savedTrip, trip: { ...s.page.savedTrip.trip, start_date: plan.arrival, end_date: plan.departure, planned_rounds: plan.rounds.length },
            rounds: plan.rounds.map((r) => ({ roundNumber: r.roundNumber, dayNumber: r.dayNumber, playDate: r.playDate, courseName: r.courseName })) },
          setupSnapshot: { ...s.page.setupSnapshot, values: input.values, revision: s.page.setupSnapshot.revision + 1 },
        };
        return json(200, { ok: true, revision: s.page.setupSnapshot.revision });
      } catch (error) { return json(400, { error: error instanceof Error ? error.message : "Invalid settings." }); }
    }
  }

  if (sub === "/round-pars") {
    if (method === "GET") {
      const round = Number(params.get("round"));
      const today = s.page.scoring?.scoring.roundNumber === round ? s.page.scoring.scoring : null;
      return json(200, { round, courseName: s.page.savedTrip.rounds.find((r) => r.roundNumber === round)?.courseName ?? null, course: { status: "no-course" },
        installed: true, snapshot: s.pars[round] ?? today?.pars ?? null, scored: !!today?.entries.length, groups: [] });
    }
    const input = body as { action?: string; round?: number; pars?: number[]; source?: "course" | "manual" } | null;
    if (method === "POST" && input?.action === "confirm" && typeof input.round === "number" && validTripPars(input.pars)) {
      const pars: TripRoundPars = { pars: input.pars, source: input.source ?? "manual", courseRef: null, tee: null, lockedAt: null,
        courseName: s.page.savedTrip.rounds.find((r) => r.roundNumber === input.round)?.courseName ?? null, confirmedBy: "You (simulator)", confirmedAt: new Date().toISOString() };
      s.pars[input.round] = pars;
      if (s.page.scoring?.scoring.roundNumber === input.round) s.page = { ...s.page, scoring: { ...s.page.scoring, scoring: { ...s.page.scoring.scoring, pars } } };
      return json(200, { ok: true });
    }
    if (method === "POST" && input?.action === "start-hole") return json(200, { ok: true });
  }

  if (sub === "/scoring/start" && method === "POST" && s.page.scoring) {
    const input = body as { groupId?: string; all?: boolean } | null;
    const at = new Date().toISOString(), by = s.page.viewer.profileId;
    const groups = s.page.scoring.scoring.groups.map((g) => (input?.all || g.id === input?.groupId) && !g.startedAt ? { ...g, startedAt: at, startedBy: by } : g);
    s.page = { ...s.page, scoring: { ...s.page.scoring, scoring: { ...s.page.scoring.scoring, groups } } };
    const mine = groups.find((g) => g.id === input?.groupId);
    return json(200, input?.all ? { ok: true, started: groups.length } : { ok: true, startedAt: mine?.startedAt ?? at, startedBy: mine?.startedBy ?? by });
  }

  // Scorekeeper on trips (the real route: app/api/app/golf-trips/[tripId]/scorekeeping).
  if (sub === "/scorekeeping") {
    const live = s.page.scoring?.scoring ?? null, viewer = s.page.viewer.profileId;
    const keeperOf = (g: TripRoundScoring["groups"][number]) => {
      const players = [...g.players].sort((a, b) => a.playOrder - b.playOrder);
      const mine = players.some((p) => p.profileId === viewer);
      return (mine && scorekeeping === "mine" ? viewer : players.find((p) => p.profileId !== viewer)?.profileId) ?? players[0]?.profileId ?? null;
    };
    if (method === "GET") {
      const round = roundOf(s, (r) => r.roundNumber === Number(params.get("round")));
      if (!round) return json(404, { ok: false, error: "Round not found." });
      const on = scorekeeping !== "off" && round.roundNumber === live?.roundNumber;
      return json(200, { ok: true, installed: true, scorekeeping: { mode: on ? "scorekeeper" : round.attestationRequired === false ? "individual" : "attesting",
        groups: round.groups.map((g) => ({ groupId: g.id, scorekeeperId: on ? keeperOf(g) : null })) } });
    }
    const input = (body ?? {}) as { action?: string; groupId?: string };
    const group = live?.groups.find((g) => g.id === input.groupId);
    if (!live || !group || scorekeeping === "off") return json(404, { ok: false, error: "Round not found." });
    if (keeperOf(group) !== viewer) return json(403, { ok: false, error: "Only your group's scorekeeper can enter scores." });
    if (input.action === "scores") {
      const queued = holeOpsFromBody(body);
      if (!queued.ok) return json(400, { ok: false, error: queued.error });
      const scored = queued.scoredProfileId, now = new Date().toISOString();
      let entries = live.entries;
      // Saved as that player's OWN entry, as the real function does.
      for (const op of queued.ops) entries = [...entries.filter((x) => !(x.scoredProfileId === scored && x.enteredByProfileId === scored && x.hole === op.entry.hole)),
        { scoredProfileId: scored, enteredByProfileId: scored, hole: op.entry.hole, strokes: op.entry.strokes ?? null, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: now, version: op.baseVersion + 1 }];
      const scoring = { ...live, entries };
      s.page = { ...s.page, scoring: { ...s.page.scoring!, scoring } };
      return json(200, { ok: true, results: queued.ops.map((op) => ({ opId: op.opId, status: "applied", version: op.baseVersion + 1 })), scoring });
    }
    if (input.action === "submit") {
      const missing = group.players.flatMap((p) => {
        const holes = Array.from({ length: 18 }, (_, i) => i + 1).filter((h) => !live.entries.some((e) => e.scoredProfileId === p.profileId && e.enteredByProfileId === p.profileId && e.hole === h && e.strokes !== null));
        return holes.length ? [{ profileId: p.profileId, holes }] : [];
      });
      if (missing.length) return json(200, { ok: true, status: "rejected", reason: "incomplete", missing, scoring: live });
      const at = new Date().toISOString();
      const scoring = { ...live, groups: live.groups.map((g) => g.id === group.id ? { ...g, players: g.players.map((p) => ({ ...p, submittedAt: p.submittedAt ?? at })) } : g) };
      s.page = { ...s.page, scoring: { ...s.page.scoring!, scoring } };
      return json(200, { ok: true, status: "submitted", players: group.players.length, scoring });
    }
    return json(400, { ok: false, error: "Invalid request." });
  }
  if (sub === "/scoring" && method === "GET") {
    const scoring = roundOf(s, (r) => r.roundNumber === Number(params.get("round")));
    return scoring ? json(200, { ok: true, scoring }) : json(404, { ok: false, error: "Round not found." });
  }
  // Saving scores (Trip simulator timeline): only the live round's groups take scores, like the real server's lock.
  if (sub === "/scoring" && method === "POST") {
    const live = s.page.scoring?.scoring;
    const viewer = s.page.viewer.profileId, now = new Date().toISOString();
    const queued = holeOpsFromBody(body), single = queued.ok ? null : holeEntriesFromBody(body);
    const groupId = queued.ok ? queued.groupId : single?.ok ? single.groupId : null;
    if (!groupId) return json(400, { ok: false, error: queued.ok ? "Invalid scoring request." : queued.error });
    if (!live || !live.groups.some((g) => g.id === groupId)) return json(404, { ok: false, error: "Round not found." });
    const scored = queued.ok ? queued.scoredProfileId : single!.ok ? single!.scoredProfileId : "";
    const inputs = queued.ok ? queued.ops.map((op) => op.entry) : single!.ok ? single!.entries : [];
    let entries = live.entries;
    for (const input of inputs) {
      const entry = { scoredProfileId: scored, enteredByProfileId: viewer, hole: input.hole, strokes: input.strokes ?? null, putts: input.putts ?? null, fairway: input.fairway ?? null,
        green: input.green ?? null, penaltyFairway: !!input.penaltyFairway, penaltyGreen: !!input.penaltyGreen, clientUpdatedAt: now, version: 1 };
      entries = [...entries.filter((x) => !(x.scoredProfileId === scored && x.enteredByProfileId === viewer && x.hole === input.hole)), entry];
      // The other fictional phone enters the same score, so an attesting round can be completed on one device.
      if (s.practice) {
        const golfer = live.groups.flatMap((g) => g.players).find((p) => p.profileId === scored);
        const other = scored === viewer ? golfer?.attesterProfileId : scored;
        if (other) entries = [...entries.filter((x) => !(x.scoredProfileId === scored && x.enteredByProfileId === other && x.hole === input.hole)), { ...entry, enteredByProfileId: other, putts: null, fairway: null, green: null }];
      }
    }
    const scoring = { ...live, entries };
    s.page = { ...s.page, scoring: { ...s.page.scoring!, scoring } };
    return json(200, queued.ok ? { ok: true, results: queued.ops.map((op) => ({ opId: op.opId, status: "applied", version: 1 })), scoring } : { ok: true, scoring });
  }
  if (sub === "/scoring/organizer") {
    if (method === "GET") return json(200, { ok: true, edits: s.edits.filter((e) => s.page.viewer.isOrganizer || e.golferProfileId === s.page.viewer.profileId) });
    const e = body as { groupId?: string; golferProfileId?: string; hole?: number; strokes?: number | null; putts?: number | null; fairway?: string | null; green?: string | null; penaltyFairway?: boolean; penaltyGreen?: boolean } | null;
    // Any round's card (the live one or a finished one), found by the group the organizer opened.
    const target = e?.groupId ? roundOf(s, (r) => r.groups.some((g) => g.id === e.groupId)) : s.page.scoring?.scoring ?? null;
    if (method === "POST" && target && e?.golferProfileId && typeof e.hole === "number") {
      if (!s.page.viewer.isOrganizer) return json(403, { ok: false, error: "Only the organizer can change a player's card." });
      const now = new Date().toISOString();
      const golfer = e.golferProfileId, hole = e.hole;
      const attester = target.groups.flatMap((g) => g.players).find((p) => p.profileId === golfer)?.attesterProfileId ?? null;
      const others = target.entries.filter((x) => !(x.scoredProfileId === golfer && x.hole === hole && (x.enteredByProfileId === golfer || x.enteredByProfileId === attester)));
      const own = { scoredProfileId: golfer, enteredByProfileId: golfer, hole, strokes: e.strokes ?? null, putts: e.putts ?? null, fairway: (e.fairway ?? null) as never, green: (e.green ?? null) as never,
        penaltyFairway: !!e.penaltyFairway, penaltyGreen: !!e.penaltyGreen, clientUpdatedAt: now, version: 2 };
      const entries = [...others, own, ...(attester ? [{ ...own, enteredByProfileId: attester, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false }] : [])];
      const scoring = { ...target, entries };
      putRound(s, scoring);
      s.edits.unshift({ golferProfileId: golfer, hole, editedAt: now, editedBy: "You (simulator)" });
      return json(200, { ok: true, scoring });
    }
  }
  if (sub === "/momentum" && method === "GET") return json(200, { events: [] });
  if (sub === "/places" && method === "GET") return json(200, { status: "ok", places: SAMPLE_PLACES, pending: [] });
  if (sub.startsWith("/places/")) return json(200, { ok: true });
  if (sub === "/ratings") return method === "GET" ? json(200, { done: [] }) : json(200, { ok: true });
  return notYet();
}

// Something to tap on the Itinerary and Venue tabs (spec "Golf Trip Home, Apple look" → "Sim look-alikes"): one dinner of
// mine on the trip's first night, and a few real Pinehurst spots. Pretend data; nothing here leaves the simulator.
function withSamplePlan(page: LiveTripPage): LiveTripPage {
  const snap = page.planSnapshot;
  const start = page.savedTrip.trip.start_date;
  if (!snap || snap.travel.items.length || !start) return page;
  const travel = addMyItem(snap.travel, { id: "sim-dinner", kind: "dining", startsAt: `${start}T19:30`, joinPolicy: "open",
    details: { name: "Dinner at The Deuce", place: "The Deuce, 1 Carolina Vista Dr, Pinehurst, NC", placeId: "sim-deuce", placeCategory: "food" } });
  return { ...page, planSnapshot: { ...snap, travel } };
}

const SAMPLE_PLACES: Place[] = [
  { id: "sim-deuce", name: "The Deuce", category: "food", latitude: 35.1907, longitude: -79.4669, address: "1 Carolina Vista Dr, Pinehurst, NC", detail: "Bar & grill at the clubhouse", tripAdds: 12, ratingAverage: 9, ratingCount: 8 },
  { id: "sim-brewing", name: "Pinehurst Brewing Co.", category: "bars", latitude: 35.1934, longitude: -79.4693, address: "300 Magnolia Rd, Pinehurst, NC", detail: "Brewery and BBQ", tripAdds: 7, ratingAverage: 8.4, ratingCount: 5 },
  { id: "sim-drum", name: "Drum & Quill Public House", category: "bars", latitude: 35.1952, longitude: -79.4697, address: "40 Chinquapin Rd, Pinehurst, NC", detail: "Village pub", tripAdds: 4 },
];
