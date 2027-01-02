/**
 * Full-trip rehearsal (project_specs.md "Full-trip rehearsal", owner 2026-12-31): 12 brand-new testers sign up, one
 * creates a trip set up exactly like the 2027 Maroon Masters, the rest join, and all 8 rounds are played, attested,
 * submitted and finished through the same server doors the phone app uses. After every round the results the app
 * would show are compared with answers worked out separately (fullTripPlan.ts).
 *
 *   npx tsx scripts/test-players/full-trip.ts --practice           the practice copy on this computer (safe, repeatable)
 *   npx tsx scripts/test-players/full-trip.ts --practice --clean   the same, with nobody misbehaving
 *   npx tsx scripts/test-players/full-trip.ts --live               the live site (asks you to type YES first)
 *   npx tsx scripts/test-players/full-trip.ts --live --cleanup     deletes the live test trip and the 12 tester accounts
 *
 * The report is saved in out/ and its path is printed at the end.
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { tripResults, type TripResults } from "../../lib/platform/tripResults/index";
import { resultsInputFromTrip } from "../../lib/platform/tripResults/fromTrip";
import type { SavedGolfTrip } from "../../lib/platform/golfTripCreate";
import type { TripSetupSnapshot } from "../../lib/platform/savedTripSetup";
import type { TripRoundScoring } from "../../lib/platform/tripScoring";
import type { TripSharedBall } from "../../lib/platform/sharedBall";
import { cardVersion, submitBodyFrom } from "../../lib/platform/tripSubmission";
import { tripGolfView } from "../../lib/platform/tripHome";
import { poolsFor, type Pool } from "../../lib/platform/predictPools";
import type { Market } from "../../lib/platform/predictBets";
import { skinsCards } from "../../lib/platform/tripSkins";
import { REAL_ROUNDS, REAL_SETTINGS, REAL_TRIP } from "./maroonMastersSetup";
import { ROUNDS, TEAMS, groupSizesAfter, individualToPar, isShared, matchAnswers, ownScore, planRounds, puttsFor, sideScore, skinsWon, teamPoints, teeMatchesFor, type PlanRound, type Withdrawal } from "./fullTripPlan";
import { connectPractice, startPractice, servePracticeDoor, type Practice } from "./practice";

// ---- Where it runs ------------------------------------------------------------------------------------------------

export type Login = { userId: string; email: string; token: () => Promise<string> };
export type Env = {
  kind: "practice" | "live";
  site: string;
  /** A confirmed login with no profile yet: what a person has right after confirming their email. */
  newLogin(n: number): Promise<Login>;
  /** Just before a tester presses Finish on sign-up (the live site: keeps the welcome email from being sent). */
  beforeFinish(userId: string): Promise<void>;
  /** "A night passes": moves the TEST trip's dates back a day, so the next day's rounds are today's. */
  nextDay(tripId: string): Promise<string | null>;
  /** Rows the test trip still has, by table (after the trip is deleted every one should be 0). */
  leftovers(tripId: string): Promise<Record<string, number>>;
  /** The live site only: a tester deletes their own account the way the app's Delete Account does. Null = gone. */
  deleteAccount?(userId: string): Promise<string | null>;
  /** Ends the run. Answers the calls the practice database could not answer. */
  close(): Promise<string[]>;
};

const pad = (n: number) => String(n).padStart(2, "0");

async function practiceEnv(log: (line: string) => void): Promise<Env> {
  let practice: Practice | null = await connectPractice();
  let closeOwn: (() => Promise<void>) | null = null;
  if (practice) log(`Using the practice copy that is already running (${practice.site}).`);
  else {
    const started = await startPractice(log);
    const closeDoor = await servePracticeDoor(started);
    practice = started;
    closeOwn = async () => { await closeDoor(); await started.close(); };
  }
  const p = practice;
  const stamp = Date.now().toString(36);
  return {
    kind: "practice", site: p.site,
    async newLogin(n) { const email = `tester${pad(n)}.${stamp}@example.test`; const made = await p.newLogin(email); return { userId: made.userId, email, token: async () => made.token }; },
    async beforeFinish() { /* the practice website has no email key, so nothing is ever sent */ },
    async nextDay(tripId) {
      try {
        await p.sql("update golf_trip_rounds set play_date = play_date - 1 where golf_trip_id = $1", [tripId]);
        await p.sql("update golf_trips set start_date = start_date - 1, end_date = end_date - 1 where id = $1", [tripId]);
        // The settings keep their own copy of the trip's first and last day (the schedule is laid out from it).
        await p.sql(`update golf_trip_setup set basis = basis || jsonb_build_object('startDate', to_char((basis->>'startDate')::date - 1, 'YYYY-MM-DD'), 'endDate', to_char((basis->>'endDate')::date - 1, 'YYYY-MM-DD')) where golf_trip_id = $1`, [tripId]);
        return null;
      } catch (error) { return error instanceof Error ? error.message : String(error); }
    },
    async leftovers(tripId) {
      const count = async (sql: string) => Number((await p.sql<{ n: number }>(sql, [tripId]))[0]?.n ?? -1);
      return {
        "the trip": await count("select count(*)::int n from golf_trips where id = $1"),
        "its members": await count("select count(*)::int n from golf_trip_members where golf_trip_id = $1"),
        "its rounds": await count("select count(*)::int n from golf_trip_rounds where golf_trip_id = $1"),
        "its settings": await count("select count(*)::int n from golf_trip_setup where golf_trip_id = $1"),
        "playing groups": await count("select count(*)::int n from scoring_groups where golf_trip_id = $1"),
        "hole scores": await count("select count(*)::int n from hole_score_entries e join scoring_groups g on g.id = e.group_id where g.golf_trip_id = $1"),
        "Predict wallets": await count("select count(*)::int n from golf_trip_predict_books where golf_trip_id = $1"),
        "Predict odds": await count("select count(*)::int n from golf_trip_predict_odds where golf_trip_id = $1"),
      };
    },
    async close() { await p.close(); const gaps = [...p.unsupported]; if (closeOwn) await closeOwn(); return gaps; },
  };
}

/**
 * Cleanup, the way people would do it themselves: every member leaves the trip, the organizer deletes it, and (live
 * site) every tester deletes their own account. Then what is left is counted.
 */
export async function cleanUp(env: Env, testers: { name: string; userId: string; token: () => Promise<string> }[], tripId: string | null, report: Report) {
  report.begin("Cleanup");
  const call = async (who: { token: () => Promise<string> }, method: string, path: string, body?: unknown) => {
    try {
      const res = await fetch(`${env.site}${path}`, { method, signal: AbortSignal.timeout(60_000),
        headers: { Authorization: `Bearer ${await who.token()}`, Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
      return { status: res.status, text: await res.text() };
    } catch (error) { return { status: 0, text: error instanceof Error ? error.message : String(error) }; }
  };
  if (tripId && testers.length) {
    const stuck: string[] = [];
    for (const t of testers.slice(1)) { const r = await call(t, "POST", `/api/golf-trips/${tripId}/leave`); if (r.status >= 300 && r.status !== 404) stuck.push(`${t.name}: ${r.status} ${r.text.slice(0, 300)}`); }
    report.check(stuck.length === 0, "The 11 members left the trip", stuck.join(" | "));
    const gone = await call(testers[0], "DELETE", `/api/golf-trips/${tripId}`);
    report.check(gone.status >= 200 && gone.status < 300, "The organizer deleted the trip", `${gone.status} ${gone.text.slice(0, 300)}`);
    // Deleting retires the trip (Trip folders, 2026-12-23): it moves to the organizer's Trip Archive, read-only.
    const mine = await call(testers[0], "GET", "/api/golf-trips");
    const listed = (() => { try { return ((JSON.parse(mine.text) as { trips?: { id: string; retiredAt?: string | null }[] }).trips ?? []).find((x) => x.id === tripId) ?? null; } catch { return undefined; } })();
    report.check(mine.status === 200 && listed !== undefined && (listed === null || !!listed.retiredAt), "The trip is retired: only in the organizer's Trip Archive, not with their trips",
      `${mine.status} ${listed ? `retiredAt ${String(listed.retiredAt)}` : mine.text.slice(0, 120)}`);
    const left = await env.leftovers(tripId);
    const remaining = Object.entries(left).filter(([, n]) => n !== 0);
    if (remaining.length) report.note("Deleting a trip in the app retires it: it leaves every list, but its rows stay in the database", remaining.map(([what, n]) => `${what}: ${n < 0 ? "could not count" : n}`).join(", "));
    else report.check(true, "Nothing of the trip is left in the database");
  }
  if (env.deleteAccount) {
    const kept: string[] = [];
    for (const t of testers) { const problem = await env.deleteAccount(t.userId); if (problem) kept.push(`${t.name}: ${problem}`); }
    report.check(kept.length === 0, `All ${testers.length} testers deleted their accounts`, kept.join(" | "));
  } else report.note("The tester accounts stay in the practice database (it is thrown away when the practice copy stops).");
}

// ---- The report ---------------------------------------------------------------------------------------------------

type Line = { section: string; ok: boolean | null; text: string; detail?: string };
class Report {
  lines: Line[] = [];
  section = "Start";
  constructor(private echo: (line: string) => void) {}
  begin(section: string) { this.section = section; this.echo(`\n== ${section}`); }
  private add(ok: boolean | null, text: string, detail?: string) {
    this.lines.push({ section: this.section, ok, text, ...(detail ? { detail } : {}) });
    this.echo(`  ${ok === null ? "NOTE" : ok ? "ok  " : "FAIL"}  ${text}${detail && ok !== true ? `\n          ${detail.slice(0, 600)}` : ""}`);
  }
  /** A check: true = passed. Returns it, so callers can stop on a failure. */
  check(ok: boolean, text: string, detail?: string) { this.add(ok, text, detail); return ok; }
  note(text: string, detail?: string) { this.add(null, text, detail); }
  get failed() { return this.lines.filter((l) => l.ok === false); }
  markdown(title: string, facts: string[]): string {
    const out = [`# ${title}`, "", ...facts.map((f) => `- ${f}`), "", `**${this.lines.filter((l) => l.ok === true).length} checks passed, ${this.failed.length} failed.**`, ""];
    if (this.failed.length) { out.push("## What failed", ""); for (const l of this.failed) out.push(`- **${l.section}:** ${l.text}${l.detail ? `\n  - ${l.detail.replace(/\n/g, " ")}` : ""}`); out.push(""); }
    const notes = this.lines.filter((l) => l.ok === null);
    if (notes.length) { out.push("## Worth knowing", ""); for (const l of notes) out.push(`- **${l.section}:** ${l.text}${l.detail ? `\n  - ${l.detail.replace(/\n/g, " ")}` : ""}`); out.push(""); }
    out.push("## Every step", "");
    let section = "";
    for (const l of this.lines) { if (l.section !== section) { section = l.section; out.push("", `### ${section}`, ""); } out.push(`- ${l.ok === null ? "NOTE" : l.ok ? "ok" : "**FAIL**"}: ${l.text}`); }
    return `${out.join("\n")}\n`;
  }
}

// ---- Acting as a tester -------------------------------------------------------------------------------------------

type Tester = Login & { n: number; name: string; username: string };
type Reply<T> = { status: number; body: T | null };
type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

class Stop extends Error {}

async function run(env: Env, options: { clean: boolean; keep: boolean; onTrip?: (tripId: string) => void }, report: Report): Promise<{ tripId: string | null; testers: Tester[] }> {
  let calls = 0;
  /** Calls a Balata route signed in as a tester, the way the app does (a login token, no cookie, no Origin). */
  async function as<T = Any>(who: Tester, method: string, path: string, body?: unknown): Promise<Reply<T>> {
    calls++;
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(`${env.site}${path}`, { method, signal: AbortSignal.timeout(60_000),
          headers: { Authorization: `Bearer ${await who.token()}`, Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
          body: body !== undefined ? JSON.stringify(body) : undefined });
        return { status: res.status, body: await res.json().catch(() => null) as T | null };
      } catch (error) {
        if (attempt >= 2) return { status: 0, body: { error: error instanceof Error ? error.message : String(error) } as T };
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
  let retries = 0;
  /**
   * Sending a score the way the phone does: a send that did not land (no answer, a server error, a login hiccup) is
   * sent again with the SAME operation id, so it can never count twice. Every retry is counted and reported.
   */
  async function sendScore(who: Tester, path: string, body: unknown): Promise<Reply<Any>> {
    let reply = await as(who, "POST", path, body);
    for (let attempt = 0; attempt < 3 && (reply.status === 0 || reply.status === 401 || reply.status >= 500); attempt++) {
      retries++;
      await new Promise((r) => setTimeout(r, 400));
      reply = await as(who, "POST", path, body);
    }
    return reply;
  }
  const said = (r: Reply<Any>) => `${r.status} ${JSON.stringify(r.body ?? null).slice(0, 400)}`;
  const good = (r: Reply<Any>) => r.status >= 200 && r.status < 300;
  /** A call that must work for the run to go on. */
  const must = (r: Reply<Any>, what: string) => { if (!report.check(good(r), what, said(r))) throw new Stop(what); return r.body as Any; };

  // ---- 1. Twelve new people sign up ----
  report.begin("1. Twelve new people sign up");
  const testers: Tester[] = [];
  for (let n = 1; n <= 12; n++) {
    const login = await env.newLogin(n);
    const tag = login.email.split("@")[0].split(".")[1] ?? "";
    const t: Tester = { ...login, n, name: `Tester ${n}`, username: `tester${pad(n)}${tag ? `_${tag}` : ""}`.slice(0, 20) };
    testers.push(t);
    const steps: [string, Reply<Any>][] = [];
    steps.push(["start", await as(t, "POST", "/api/account/initialize")]);
    steps.push(["birthday", await as(t, "POST", "/api/account/birthday", { birthdate: "1990-06-15" })]);
    steps.push(["name and username", await as(t, "POST", "/api/account/profile", { displayName: t.name, username: t.username })]);
    const versions = await as(t, "GET", "/api/account/terms");
    const published = !!(versions.body?.terms || versions.body?.privacy);
    if (published) steps.push(["terms", await as(t, "POST", "/api/account/terms", { termsVersion: versions.body?.terms, privacyVersion: versions.body?.privacy })]);
    else if (n === 1) report.note("The Terms step was skipped: no Terms or Privacy version is published here, so the app skips it for everyone.");
    await env.beforeFinish(t.userId);
    steps.push(["finish", await as(t, "POST", "/api/account/finish")]);
    const next = await as(t, "GET", "/api/account/onboarding");
    const bad = steps.filter(([, r]) => !good(r));
    const done = bad.length === 0 && next.body?.next === "play";
    if (!report.check(done, `${t.name} (@${t.username}) signed up and landed on Play`, bad.length ? bad.map(([label, r]) => `${label}: ${said(r)}`).join(" | ") : `after sign-up the app would send them to "${String(next.body?.next)}": ${said(next)}`)) throw new Stop("sign-up");
  }
  const organizer = testers[0];

  // ---- 2. The organizer creates the trip ----
  report.begin("2. Tester 1 creates the trip");
  // The trip's "today" is worked out in the trip's time zone, which is Central when none is set (as on the real trip).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
  const day = (offset: number) => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
  // Like the real trip: people arrive the day before the first round and leave the day after the last.
  const created = must(await as(organizer, "POST", "/api/golf-trips", {
    requestId: randomUUID(), tripName: "ZZ Rehearsal (test)", destination: REAL_TRIP.destination, startDate: day(-1), endDate: day(4),
    playerCount: String(REAL_TRIP.players), golfDays: String(REAL_TRIP.golfDays),
    ...Object.fromEntries([0, 1, 2, 3].flatMap((d) => [[`day${d + 1}Date`, day(d)], [`day${d + 1}Rounds`, "2"]])),
    includesTournament: "yes", knowsLodging: "no", knowsFlights: "no", knowsTransportation: "no", competing: "yes",
  }), "The trip was created");
  const tripId = String(created.tripId);
  options.onTrip?.(tripId); // the live run writes it down straight away, so cleanup can always find the trip
  const trip = (rest: string) => `/api/golf-trips/${tripId}/${rest}`;
  const appTrip = (rest = "") => `/api/app/golf-trips/${tripId}${rest}`;

  // ---- 3. The other eleven join with the link ----
  report.begin("3. The other eleven join with the trip link");
  const link = must(await as(organizer, "GET", trip("join-link")), "The organizer got the join link");
  for (const t of testers.slice(1)) {
    const r = await as(t, "POST", `/api/golf-trips/join/${encodeURIComponent(String(link.code))}`, {});
    if (!report.check(good(r) && r.body?.status === "joined", `${t.name} joined`, said(r))) throw new Stop("join");
  }
  const again = await as(testers[1], "POST", `/api/golf-trips/join/${encodeURIComponent(String(link.code))}`, {});
  report.check(again.body?.status === "already_member", "Joining twice does nothing (Tester 2 tapped the link again)", said(again));
  const settingsView = must(await as(organizer, "GET", appTrip("?view=settings")), "The organizer opened Trip Settings");
  const members = (settingsView.data?.savedTrip?.members ?? []) as { id: string; profileId: string | null; displayName: string; invitationStatus: string; role: string }[];
  // A tester's "place" is their position on the trip's roster: teams and pairings are saved as places.
  const placeOf = new Map(members.map((m, i) => [m.profileId, i]));
  const byPlace = members.map((m) => testers.find((t) => t.userId === m.profileId)!);
  if (!report.check(members.length === 12 && members.every((m) => m.invitationStatus === "accepted") && byPlace.every(Boolean) && byPlace.every((t, i) => t.n === i + 1),
    "The roster has all 12, accepted, in the order they joined", JSON.stringify(members.map((m) => [m.displayName, m.invitationStatus])))) throw new Stop("roster");
  const idOf = (place: number) => byPlace[place].userId;
  const nameOf = (id: string) => members.find((m) => m.profileId === id)?.displayName ?? id;

  // ---- 4. The Maroon Masters settings ----
  report.begin("4. The organizer sets the trip up like the Maroon Masters");
  /** Trip Settings saves the whole settings object on top of the latest one (the app does the same). */
  async function saveSettings(what: string, change: (values: Any) => void) {
    const latest = must(await as(organizer, "GET", trip("setup")), `${what}: read the latest settings`);
    const values = { ...latest.values } as Any;
    change(values);
    must(await as(organizer, "PUT", trip("setup"), { values, revision: latest.revision, writeId: randomUUID() }), what);
  }
  // Dates inside the settings (the match-selection evenings) move with the trip's dates.
  const shift = Math.round((Date.parse(`${day(0)}T12:00:00Z`) - Date.parse(`${REAL_ROUNDS[0].playDate}T12:00:00Z`)) / 86_400_000);
  const moved = (value: unknown): unknown => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? (() => { const d = new Date(`${value}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + shift); return d.toISOString().slice(0, 10); })()
    : Array.isArray(value) ? value.map(moved) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, moved(v)])) : value;
  await saveSettings("The real trip's settings were saved (teams, formats, tee times, skins, tie-break)", (values) => {
    for (const key of Object.keys(values)) delete values[key];
    Object.assign(values, moved(REAL_SETTINGS), { draftCaptains: { 0: idOf(TEAMS[0][0]), 1: idOf(0) } });
    // The rehearsal sets every evening's matches by hand (Manual). The real trip plans a live Match Draft for days 3 and 4.
    values.matchSelectionBoxes = (values.matchSelectionBoxes as Any[]).map((box) => ({ ...box, method: "Manual", draftType: null }));
  });
  report.note("Days 3 and 4 use a live Match Draft on the real trip. Here every evening's matches are set by hand (Manual) and confirmed; the live draft room is not played.");
  const afterSave = must(await as(organizer, "GET", appTrip("?view=settings")), "Opened Trip Settings again");
  const basisRounds = (afterSave.data?.savedTrip?.rounds ?? []) as { roundNumber: number; dayNumber: number; playDate: string; courseName: string | null }[];
  report.check(basisRounds.length === 8 && basisRounds.every((r, i) => r.playDate === day(Math.floor(i / 2)) && r.courseName === REAL_ROUNDS[i].courseName),
    "The trip has 8 rounds, two a day for 4 days, on the real courses", JSON.stringify(basisRounds));
  for (const r of ROUNDS) {
    const reply = await as(organizer, "POST", trip("round-pars"), { action: "confirm", round: r.round, pars: r.pars, source: "manual" });
    if (!report.check(good(reply), `Round ${r.round} pars set (${r.courseName}, par ${r.pars.reduce((a, b) => a + b, 0)})`, said(reply))) throw new Stop("pars");
  }
  report.note("Pars were typed in by hand from the real trip's cards (the practice copy has no course library). The real trip takes them from the course.");

  // ---- Reading what the phone would read ----
  const roundScoring = async (who: Tester, round: number) => (await as<{ scoring?: TripRoundScoring }>(who, "GET", `${trip("scoring")}?round=${round}`)).body?.scoring ?? null;
  /** The app's own results, from what the server hands the phone. */
  async function appResults(upTo: number): Promise<{ results: TripResults; scores: TripRoundScoring[]; page: Any } | null> {
    const page = await as(organizer, "GET", appTrip());
    const data = page.body?.data as Any | undefined;
    if (!good(page) || !data?.savedTrip || !data?.setupSnapshot) { report.check(false, "The trip page loaded", said(page)); return null; }
    const scores: TripRoundScoring[] = [];
    for (let n = 1; n <= upTo; n++) { const s = await roundScoring(organizer, n); if (s) scores.push(s); }
    const results = tripResults(resultsInputFromTrip(data.savedTrip as SavedGolfTrip, data.setupSnapshot as TripSetupSnapshot, scores, (data.netInputs ?? {}) as never, null));
    return { results, scores, page: data };
  }

  // A player hurts their back at the turn of Round 4 (Alternate Shot) and is withdrawn; the organizer forfeits the match.
  const withdrawal: Withdrawal | null = options.clean ? null : { place: 2, round: 4, match: "forfeit" };
  const plan = planRounds(withdrawal);
  /** Who has left the trip by the time this round is played. */
  const goneFor = (r: PlanRound) => new Set<number>(withdrawal && r.round > withdrawal.round ? [withdrawal.place] : []);
  const playing = (r: PlanRound) => byPlace.filter((_, place) => !goneFor(r).has(place));
  const played: PlanRound[] = [];
  /**
   * The misbehaviour (left out with --clean). Real trips break on the awkward moments, not the tidy ones:
   *   disagree   an attester writes down a different score than the golfer; both are stopped at Submit until it is fixed
   *   twice      a phone sends the same score twice (a retry after a bad signal)
   *   behind     a player skips a hole and tries to submit without it
   *   typo       a golfer and attester both write the wrong score, submit, and the organizer fixes it afterwards
   *   sideBehind (Alternate Shot) a side forgets to keep the other side's score on one hole
   *   withdrawal a player withdraws at the turn of an Alternate Shot round; the organizer forfeits their match, and the
   *              rounds after it are paired without them
   *   reopen     the last day's matches are confirmed, picks are taken on them, and a co-organizer opens them back up:
   *              the picks come back, players are moved and moved back, and the matches are confirmed again
   *   lateDraw   someone opens the trip on the morning BEFORE the pairings are saved, so the playing groups are made in
   *              roster order and stay that way; the organizer then has to use Regroup (Trip Settings, Attesters)
   */
  const tricks = options.clean ? null : {
    disagree: { round: 1, place: 3, hole: 4 }, twice: { round: 1, place: 5, hole: 6 }, behind: { round: 1, place: 8, hole: 9 },
    typo: { round: 3, place: 2, hole: 18 }, sideBehind: { round: 2, hole: 10 }, lateDraw: { day: 1 }, reopen: { day: 3 },
  };
  const at = (trick: { round: number; place?: number; hole: number } | undefined, r: PlanRound, hole: number, place?: number) =>
    !!trick && trick.round === r.round && trick.hole === hole && (place === undefined || trick.place === place);

  // ---- Predict: every tester makes picks; nothing may pay before the organizer finishes; the right picks must pay ----
  type Pick = { who: Tester; key: string; outcome: number; label: string; wins: boolean; stake: number };
  const picksFor = new Map<number, Pick[]>(); // by round; 0 = the whole trip
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const allPools = async () => {
    const odds = await as<{ snapshot?: { markets?: Market[] } | null }>(organizer, "GET", trip("predict-odds"));
    return (odds.body?.snapshot?.markets ?? []).flatMap((market) => { try { return poolsFor(market).map((pool) => ({ pool, market })); } catch { return []; } });
  };
  const buy = async (who: Tester, pool: Pool, outcome: number, spend: number) => {
    const wallet = await as(who, "GET", `${trip("predict-book")}?picks=1`);
    if (!good(wallet)) return wallet;
    return as(who, "PUT", `${trip("predict-book")}?picks=1`, { version: wallet.body?.version ?? 0, trade: { kind: "buy", key: pool.key, outcome, chance: pool.chances[outcome], chances: pool.chances, spend, oddsAt: Date.now() } });
  };
  const sameNames = (a: string[], b: string[]) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

  type Answer = ReturnType<typeof matchAnswers>[number];
  type Found = { pool: Pool; aIndex: 0 | 2; answer: Answer };
  /**
   * The match-winner picks on offer for a round's matches, found by who is playing. A tester opens Predict first, which
   * asks the server to bring the odds up to date; after matches are confirmed that can take a few minutes.
   */
  async function matchPools(r: PlanRound, answers: Answer[]): Promise<{ found: Found[]; pools: Awaited<ReturnType<typeof allPools>> }> {
    let found: Found[] = [], pools: Awaited<ReturnType<typeof allPools>> = [];
    const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
    await as(playing(r)[1], "POST", trip("predict-refresh"), { asOf: midnight.toISOString(), day: today });
    for (let attempt = 0; attempt < 80 && found.length < answers.length; attempt++) {
      if (attempt) await sleep(5000);
      pools = await allPools();
      found = answers.flatMap((answer): Found[] => {
        const aNames = answer.a.map((place) => byPlace[place].name), bNames = answer.b.map((place) => byPlace[place].name);
        for (const { pool, market } of pools) {
          if (market.kind !== "matches" || pool.done || pool.locked || pool.key.split(":").length !== 3) continue;
          const match = market.matches[Number(pool.key.split(":")[2])] as { sides?: { players: string[] }[] } | undefined;
          if (!match?.sides || match.sides.length !== 2) continue;
          if (sameNames(match.sides[0].players, aNames) && sameNames(match.sides[1].players, bNames)) return [{ pool, aIndex: 0, answer }];
          if (sameNames(match.sides[1].players, aNames) && sameNames(match.sides[0].players, bNames)) return [{ pool, aIndex: 2, answer }];
        }
        return [];
      });
    }
    return { found, pools };
  }

  /**
   * Reopen Matches (owner 2026-12-31). The day's matches were just confirmed. Two testers take picks on the first
   * match; a co-organizer opens the matches back up; the picks must come back and Predict must stop listing those
   * matches; two players are swapped and swapped back; the co-organizer confirms again.
   */
  async function reopenMatches(day: number, dayRounds: PlanRound[]) {
    report.begin(`Day ${day + 1}: a co-organizer reopens the matches`);
    const box = `b${day + 1}`, first = dayRounds[0], co = byPlace[1];
    const boxPath = trip("match-selection/box");
    const row = members.find((m) => m.profileId === co.userId)!;
    const named = await as(organizer, "POST", trip("co-organizers"), { memberId: row.id, enabled: true });
    if (!report.check(good(named) && named.body?.ok === true, `The organizer made ${co.name} a co-organizer`, said(named))) return;

    // Two testers who are not in the first match take a pick on it, one on each side.
    const answers = matchAnswers(first, withdrawal);
    const { found } = await matchPools(first, answers);
    if (!report.check(found.length === answers.length, `Predict lists Round ${first.round}'s confirmed matches`, `found ${found.length} of ${answers.length}`)) return;
    const target = found[0], inIt = new Set([...target.answer.a, ...target.answer.b]);
    const outsiders = playing(first).filter((t) => !inIt.has(placeOf.get(t.userId)!)).slice(0, 2);
    const taken: { who: Tester; outcome: number }[] = [];
    for (const [i, who] of outsiders.entries()) {
      const outcome = i === 0 ? target.aIndex : 2 - target.aIndex;
      const bought = await buy(who, target.pool, outcome, 40);
      if (report.check(good(bought), `${who.name} put 40 coins on "${target.pool.outcomes[outcome]}" in Round ${first.round}`, said(bought).slice(0, 200))) taken.push({ who, outcome });
    }

    // A plain player cannot reopen. The co-organizer can.
    const nope = await as(byPlace[4], "POST", boxPath, { box, action: "reopen" });
    report.check(nope.status === 403, `${byPlace[4].name} (a player) cannot reopen the matches`, said(nope).slice(0, 200));
    const opened = await as(co, "POST", boxPath, { box, action: "reopen" });
    if (!report.check(good(opened) && opened.body?.ok === true, `${co.name} (co-organizer) reopened Rounds ${dayRounds.map((r) => r.round).join(" and ")}'s matches`, said(opened).slice(0, 300))) return;
    report.check(opened.body?.returned === taken.length, `The app is told ${taken.length} picks are being returned`, `it said ${String(opened.body?.returned)}`);
    const after = must(await as(organizer, "GET", trip("setup")), "Read the settings after the reopen").values as Any;
    report.check(dayRounds.every((r) => !(after.completedMatchDrafts ?? []).includes(r.key)), "Both rounds are no longer marked as matches set", JSON.stringify(after.completedMatchDrafts));
    const room = await as(co, "GET", `${boxPath}?box=${box}`);
    report.check(room.body?.reopened === true && room.body?.confirmed === false && room.body?.box?.type === "Manual" && (room.body?.spots ?? []).length === dayRounds.reduce((n, r) => n + r.matches.reduce((k, m) => k + m.a.length + m.b.length, 0), 0),
      "The Selection Room shows them reopened, set by hand, with every player still in their spot", said(room).slice(0, 300));

    // The picks come back, and Predict stops listing these rounds' matches.
    let waiting: string[] = [];
    for (let attempt = 0; attempt < 40; attempt++) {
      if (attempt) await sleep(5000);
      waiting = [];
      for (const pick of taken) {
        const wallet = await as(pick.who, "GET", `${trip("predict-book")}?picks=1`);
        const position = ((wallet.body?.book?.positions ?? []) as { key: string; outcome: number; paid: number; settled?: { pays: number } }[]).find((x) => x.key === target.pool.key && x.outcome === pick.outcome);
        if (!position?.settled) waiting.push(`${pick.who.name}: not returned yet`);
        else if (Math.abs(position.settled.pays - position.paid) > 0.01) waiting.push(`${pick.who.name}: paid ${position.paid}, got back ${position.settled.pays}`);
      }
      if (!waiting.length) break;
    }
    report.check(waiting.length === 0, `Both picks were returned in full (40 coins each)`, waiting.join(" | "));
    const listed = (await allPools()).filter(({ pool, market }) => market.kind === "matches" && !pool.done && dayRounds.some((r) => pool.key.startsWith(`todayMatches:${r.round - 1}:`)));
    report.check(listed.length === 0, "Predict no longer lists a match for either reopened round", listed.slice(0, 3).map((x) => x.pool.title).join(" | "));
    const refused = await buy(outsiders[0], target.pool, target.aIndex, 10);
    report.check(!good(refused), "A new pick on a reopened match is refused", said(refused).slice(0, 200));

    // Two players are swapped, then swapped back, by hand.
    const place = (match: number, who: number) => as(co, "POST", boxPath, { box, action: "place", round: first.key, match, team: 0, slot: 0, player: idOf(who) });
    const x = first.matches[0].a[0], y = first.matches[1].a[0];
    const moves = [await place(1, x), await place(0, y)];
    const swapped = await as(co, "GET", `${boxPath}?box=${box}`);
    const at = (match: number) => ((swapped.body?.spots ?? []) as Any[]).find((sp) => sp.round === first.key && sp.match === match && sp.team === 0 && sp.slot === 0)?.profileId;
    report.check(moves.every((m) => good(m) && !m.body?.error) && at(0) === idOf(y) && at(1) === idOf(x), `${co.name} swapped ${byPlace[x].name} and ${byPlace[y].name} in the Selection Room`, moves.map((m) => said(m).slice(0, 120)).join(" | "));
    const back = [await place(0, x), await place(1, y)];
    report.check(back.every((m) => good(m) && !m.body?.error), "…and swapped them back", back.map((m) => said(m).slice(0, 120)).join(" | "));
    const confirmed = await as(co, "POST", boxPath, { box, action: "confirm" });
    report.check(good(confirmed) && !confirmed.body?.error && confirmed.body?.confirmed === true, `${co.name} confirmed the matches again`, said(confirmed).slice(0, 300));
    const saved = must(await as(organizer, "GET", trip("setup")), "Read the settings after confirming again").values as Any;
    const want = teeMatchesFor(dayRounds);
    report.check(dayRounds.every((r) => (saved.completedMatchDrafts ?? []).includes(r.key) && JSON.stringify(saved.teeMatches?.[r.key]) === JSON.stringify(want[r.key])), "The matches are set again, exactly as planned");
  }

  /** Before the round: each tester picks a match winner (and, before Round 1, the trip's team winner). */
  async function placePicks(r: PlanRound) {
    const answers = matchAnswers(r, withdrawal).filter((m) => m.text !== "Forfeit" && m.text !== "Nullified");
    const { found, pools } = await matchPools(r, answers);
    if (!report.check(found.length === answers.length, `Predict has a winner pick open for each of Round ${r.round}'s ${answers.length} matches`, `found ${found.length}; ${pools.length} picks on offer`)) return;
    const made: Pick[] = [], refused: string[] = [];
    let againstSelf = 0;
    for (const [i, who] of playing(r).entries()) {
      const { pool, aIndex, answer } = found[i % found.length];
      const outcome = [aIndex, 2 - aIndex, 1][(i + Math.floor(i / found.length)) % 3]; // side a, side b, or Halved, mixed across the matches
      const reply = await buy(who, pool, outcome, 50);
      // A player in the match may not pick the other side: that refusal is the rule working.
      const place = placeOf.get(who.userId)!, mine = answer.a.includes(place) ? aIndex : answer.b.includes(place) ? 2 - aIndex : null;
      if (!good(reply) && mine !== null && outcome !== mine && /against yourself/i.test(String(reply.body?.error ?? ""))) { againstSelf++; continue; }
      if (!good(reply)) { refused.push(`${who.name} on "${pool.outcomes[outcome]}": ${said(reply).slice(0, 200)}`); continue; }
      made.push({ who, key: pool.key, outcome, label: `${pool.title}: ${pool.outcomes[outcome]}`, stake: 50, wins: answer.lead === 0 ? outcome === 1 : outcome === (answer.lead > 0 ? aIndex : 2 - aIndex) });
    }
    picksFor.set(r.round, made);
    report.check(made.length > 0 && refused.length === 0, `${made.length} testers each put 50 coins on a Round ${r.round} match (some on each side, some on Halved)${againstSelf ? `; ${againstSelf} more tried to bet against their own side and were refused, as they should be` : ""}`, refused.join(" | "));
    if (r.round !== 1) return;
    const team = pools.find(({ pool }) => pool.key === "teamWinner")?.pool;
    if (!report.check(!!team && team.outcomes.length === 3, "Predict has the Team Winner pick open", `${pools.length} picks on offer`) || !team) return;
    const final = teamPoints(plan, withdrawal), winner = final[0] > final[1] ? 0 : final[1] > final[0] ? 1 : 2;
    const tripPicks: Pick[] = [], tripRefused: string[] = [];
    for (const [i, who] of byPlace.entries()) {
      const reply = await buy(who, team, i % 2, 100);
      if (!good(reply)) tripRefused.push(`${who.name}: ${said(reply).slice(0, 200)}`);
      else tripPicks.push({ who, key: team.key, outcome: i % 2, label: `Team Winner: ${team.outcomes[i % 2]}`, stake: 100, wins: i % 2 === winner });
    }
    picksFor.set(0, tripPicks);
    report.check(tripRefused.length === 0, "All 12 put 100 coins on the Team Winner (half on each team)", tripRefused.join(" | "));

    // A probe: does Predict offer a match-winner pick for a round whose pairings nobody has set yet? Only day 1's
    // pairings exist right now. If it does, one tester (not named in it) takes it, and the end of the trip shows what
    // became of a pick on a match that was never made.
    const last = plan[plan.length - 1];
    const early = pools.find(({ pool, market }) => market.kind === "matches" && !pool.done && !pool.locked && pool.key === `todayMatches:${last.round - 1}:0`)?.pool;
    if (!early) { report.check(true, `Predict offers no match pick for Round ${last.round} while its pairings are not set`); return; }
    const named = (name: string) => new RegExp(`\\b${name}\\b(?!\\d)`).test(`${early.outcomes[0]} | ${early.outcomes[2]}`);
    const outsider = byPlace.find((t) => !named(t.name)) ?? byPlace[11];
    const taken = await buy(outsider, early, 0, 25);
    earlyPick = { who: outsider, key: early.key, label: `${early.outcomes[0]} to beat ${early.outcomes[2]}`, accepted: good(taken), said: said(taken).slice(0, 200), round: last };
    report.note(`Before Round ${last.round}'s pairings exist, Predict already lists a Round ${last.round} match: "${early.outcomes[0]} v ${early.outcomes[2]}" (${last.format} round; these are borrowed from another round's pairings). ${outsider.name} tried to put 25 coins on it: ${good(taken) ? "accepted" : "refused"}`, said(taken).slice(0, 200));
  }
  let earlyPick: { who: Tester; key: string; label: string; accepted: boolean; said: string; round: PlanRound } | null = null;
  /** After the trip: what became of the pick made on a match that was never set. */
  async function checkEarlyPick() {
    if (!earlyPick?.accepted) return;
    const wallet = await as(earlyPick.who, "GET", `${trip("predict-book")}?picks=1`);
    const position = ((wallet.body?.book?.positions ?? []) as { key: string; outcome: number; paid: number; settled?: { pays: number } }[]).find((x) => x.key === earlyPick!.key && x.outcome === 0);
    const real = earlyPick.round.matches[0], realNames = `${real.a.map((place) => byPlace[place].name).join(" & ")} v ${real.b.map((place) => byPlace[place].name).join(" & ")}`;
    const outcome = !position ? "the pick is gone from the wallet" : !position.settled ? "it is still open (never settled)" : Math.abs(position.settled.pays - position.paid) < 0.01 ? "the coins were given back" : position.settled.pays > 0 ? `it PAID ${position.settled.pays} coins` : "it LOST (paid nothing)";
    const fair = !!position && (!position.settled || Math.abs(position.settled.pays - position.paid) < 0.01);
    report.check(fair, `A pick taken on "${earlyPick.label}" in Round ${earlyPick.round.round}, a match that was never set (the real first match was ${realNames}): ${outcome}`,
      "It should be given back or left open, not settled as a win or a loss on a different match.");
  }

  /** `paid` false: nothing may be paid yet. true: every pick is settled, and only the right ones paid out. */
  async function checkPicks(round: number, paid: boolean, what: string) {
    const picks = picksFor.get(round) ?? [];
    if (!picks.length) return;
    const read = async (pick: Pick) => {
      const wallet = await as(pick.who, "GET", `${trip("predict-book")}?picks=1`);
      // The same match can hold an older pick that was returned when its matches were reopened: look at this pick's own stake.
      const same = ((wallet.body?.book?.positions ?? []) as { key: string; outcome: number; paid: number; settled?: { pays: number } }[]).filter((x) => x.key === pick.key && x.outcome === pick.outcome);
      const mine = same.filter((x) => Math.abs(x.paid - pick.stake) < 0.01);
      const position = mine.find((x) => !x.settled) ?? mine[0] ?? same[same.length - 1];
      return { found: !!position, settled: position?.settled ?? null };
    };
    if (!paid) {
      const early: string[] = [];
      for (const pick of picks) { const now = await read(pick); if (!now.found) early.push(`${pick.who.name}: the pick is missing`); else if (now.settled) early.push(`${pick.who.name}: already paid ${now.settled.pays}`); }
      report.check(early.length === 0, what, early.join(" | "));
      return;
    }
    // Paying is worked out just after the organizer finishes. Predict runs at most once a minute per trip, and End Day and
    // End Trip Comp come back to back, so on the slow practice copy give it up to 7 minutes.
    let wrong: string[] = [];
    for (let attempt = 0; attempt < 84; attempt++) {
      if (attempt) await sleep(5000);
      wrong = [];
      for (const pick of picks) {
        const now = await read(pick);
        if (!now.settled) wrong.push(`${pick.who.name} (${pick.label}): not settled`);
        else if ((now.settled.pays > 0) !== pick.wins) wrong.push(`${pick.who.name} (${pick.label}): paid ${now.settled.pays}, should have ${pick.wins ? "won" : "lost"}`);
      }
      if (!wrong.length) break;
    }
    const winners = picks.filter((x) => x.wins).length;
    report.check(wrong.length === 0, `${what} (${winners} winning, ${picks.length - winners} losing)`, wrong.join(" | "));
  }

  // ---- Trip Control (owner 2026-12-31 / 2027-01-01): the organizer runs the trip as a ladder, each step on its own door.
  //   Start Trip Comp -> Start Day -> turn each round on -> End Round -> End Day -> ... -> End Trip Comp
  type Flow = { comp: { started: boolean; ended: boolean; end: { allowed: boolean; why: string | null } };
    days: { key: string; number: number; started: boolean; ended: boolean; start: { allowed: boolean; why: string | null }; end: { allowed: boolean; why: string | null };
      rounds: { number: number; slotKey: string; turnedOn: boolean; ended: boolean; end: { allowed: boolean; why: string | null }; players: { id: string; state: string }[] }[] }[] };
  const loadFlow = async (): Promise<Flow | null> => (await as<{ flow?: Flow | null }>(organizer, "GET", trip("scoring/round-control"))).body?.flow ?? null;
  const control = (action: string, extra: Record<string, unknown> = {}) => as(organizer, "POST", trip("competition"), { action, ...extra });

  // ---- 5. The four days ----
  for (let d = 0; d < 4; d++) {
    const dayRounds = plan.filter((r) => r.day === d);
    if (d > 0) {
      report.begin(`Night ${d}: the next morning`);
      const problem = await env.nextDay(tripId);
      if (!report.check(problem === null, "The test trip's dates were moved back one day (so today is the next golf day)", problem ?? undefined)) throw new Stop("next day");
    }
    // The pairings for both of the day's rounds (the organizer's Manual match selection, saved the way Trip Settings
    // saves it). Normally they are in before anyone opens the trip that morning.
    report.begin(`Day ${d + 1}: the pairings`);
    /**
     * The evening's Match Selection, the way the organizer does it in the app: place every player in the Selection
     * Room (Manual), then press Confirm. Confirm is the sign-off: it saves the matches, makes the playing groups
     * follow them, and (owner 2026-12-31) is when Predict takes them.
     */
    const savePairings = async () => {
      const sizes = groupSizesAfter(withdrawal, dayRounds);
      if (Object.keys(sizes).length) await saveSettings(`After the withdrawal, the last group of Rounds ${dayRounds.map((r) => r.round).join(" and ")} was made a 3-some`, (values) => { values.groupSizes = { ...(values.groupSizes ?? {}), ...sizes }; });
      const box = `b${d + 1}`, problems: string[] = [];
      for (const r of dayRounds) for (const [match, m] of r.matches.entries()) for (const [team, side] of [m.a, m.b].entries()) for (const [slot, place] of side.entries()) {
        const placed = await as(organizer, "POST", trip("match-selection/box"), { box, action: "place", round: r.key, match, team, slot, player: idOf(place) });
        if (!good(placed) || placed.body?.error) problems.push(`Round ${r.round} match ${match + 1}, ${byPlace[place].name}: ${said(placed).slice(0, 200)}`);
      }
      if (!report.check(problems.length === 0, `The organizer placed every player for Rounds ${dayRounds.map((r) => r.round).join(" and ")} in the Selection Room`, problems.slice(0, 4).join(" | "))) throw new Stop("match selection");
      const confirmed = await as(organizer, "POST", trip("match-selection/box"), { box, action: "confirm" });
      if (!report.check(good(confirmed) && !confirmed.body?.error, "The organizer pressed Confirm: the matches are set", said(confirmed).slice(0, 300))) throw new Stop("confirm matches");
      const saved = must(await as(organizer, "GET", trip("setup")), "Read the settings after Confirm").values as Any;
      const want = teeMatchesFor(dayRounds);
      report.check(dayRounds.every((r) => (saved.completedMatchDrafts ?? []).includes(r.key) && JSON.stringify(saved.teeMatches?.[r.key]) === JSON.stringify(want[r.key])),
        "The confirmed matches are saved exactly as placed, and both rounds are marked as set", JSON.stringify(dayRounds.map((r) => saved.teeMatches?.[r.key])).slice(0, 400));
    };
    const groupsMatch = (scoring: TripRoundScoring | null, r: PlanRound) => {
      const perGroup = r.format === "Singles" ? 2 : 1;
      const expected = [0, 1, 2].map((g) => r.matches.slice(g * perGroup, g * perGroup + perGroup).flatMap((m) => [...m.a, ...m.b]).map(idOf).sort()).filter((g) => g.length);
      const actual = (scoring?.groups ?? []).map((g) => g.players.map((p) => p.profileId).sort());
      return { ok: JSON.stringify(expected) === JSON.stringify(actual), detail: `expected ${JSON.stringify(expected.map((g) => g.map(nameOf)))}, got ${JSON.stringify(actual.map((g) => g.map(nameOf)))}` };
    };
    if (tricks?.lateDraw.day === d) {
      const first = dayRounds[0];
      must(await as(byPlace[4], "GET", appTrip()), `${byPlace[4].name} opened the trip before the pairings were in`);
      await savePairings();
      const frozen = groupsMatch(await roundScoring(organizer, first.round), first);
      report.note(frozen.ok ? `Round ${first.round}'s playing groups followed the pairings by themselves` : `Round ${first.round}'s playing groups were made in roster order when the trip was opened early, and did NOT follow the pairings saved afterwards (known: groups freeze once made)`, frozen.detail);
      const preview = await as(organizer, "POST", appTrip("/attesters/regroup"), { expectedProfileId: organizer.userId, round: first.round, action: "preview" });
      report.check(good(preview) && typeof preview.body?.preview?.version === "string", "The organizer opened Regroup and was shown the new groups", said(preview));
      const applied = await as(organizer, "POST", appTrip("/attesters/regroup"), { expectedProfileId: organizer.userId, round: first.round, action: "apply", version: preview.body?.preview?.version });
      report.check(good(applied) && applied.body?.ok === true, "The organizer applied the regroup", said(applied));
      const after = groupsMatch(await roundScoring(organizer, first.round), first);
      report.check(after.ok, `After Regroup, Round ${first.round}'s groups follow the pairings`, after.detail);
    } else await savePairings();
    if (tricks?.reopen.day === d) await reopenMatches(d, dayRounds);

    report.begin(`Day ${d + 1}: Trip Control`);
    if (d === 0) {
      // Nothing can be turned on before the trip competition is started.
      const early = await as(organizer, "POST", trip("scoring/start"), { roundNumber: dayRounds[0].round, turnOn: true });
      report.check(early.status === 409, `Round ${dayRounds[0].round} cannot be turned on before the organizer starts the trip competition`, said(early).slice(0, 200));
      const started = await control("start");
      if (!report.check(good(started) && started.body?.ok === true, "The organizer pressed Start Trip Comp", said(started).slice(0, 200))) throw new Stop("Start Trip Comp");
    }
    const flowNow = await loadFlow();
    const thisDay = flowNow?.days.find((x) => x.rounds.some((r) => r.number === dayRounds[0].round));
    if (!report.check(!!thisDay, `Trip Control lists Day ${d + 1} with Rounds ${dayRounds.map((r) => r.round).join(" and ")}`, JSON.stringify(flowNow?.days.map((x) => [x.key, x.rounds.map((r) => r.number)]) ?? null))) throw new Stop("Trip Control");
    const before = await as(organizer, "POST", trip("scoring/start"), { roundNumber: dayRounds[0].round, turnOn: true });
    report.check(before.status === 409, `Round ${dayRounds[0].round} cannot be turned on before Day ${d + 1} is started`, said(before).slice(0, 200));
    const dayOn = await control("startDay", { day: thisDay!.key });
    if (!report.check(good(dayOn) && dayOn.body?.ok === true, `The organizer pressed Start Day ${d + 1}`, said(dayOn).slice(0, 200))) throw new Stop("Start Day");

    for (const r of dayRounds) {
      report.begin(`Day ${d + 1}, Round ${r.round}: ${r.format} at ${r.courseName}`);

      // Everyone opens the trip: the server sets up today's playing groups.
      const gone = goneFor(r), here = playing(r), count = here.length;
      const opened: string[] = [];
      for (const t of here) {
        const page = await as(t, "GET", appTrip());
        const shown = page.body?.data?.scoring?.scoring as TripRoundScoring | undefined;
        if (!good(page) || shown?.roundNumber !== r.round) opened.push(`${t.name} sees ${shown ? `Round ${shown.roundNumber}` : `no round (${page.status})`}`);
      }
      report.check(opened.length === 0, `All ${count} opened the trip and it shows Round ${r.round} as their round to play`, opened.join("; "));
      let scoring = await roundScoring(organizer, r.round);
      if (!scoring?.groups.length) {
        const made = await as(organizer, "POST", appTrip("/attesters/setup"), { expectedProfileId: organizer.userId, round: r.round });
        report.note(`Round ${r.round}'s playing groups were not made by opening the trip; the organizer's Attesters screen made them`, said(made));
        scoring = await roundScoring(organizer, r.round);
      }
      if (!report.check(!!scoring && scoring.groups.length >= 1 && (gone.size > 0 || scoring.groups.length === 3), gone.size ? `Round ${r.round} has its playing groups (${scoring?.groups.length ?? 0})` : `Round ${r.round} has 3 playing groups`,
        JSON.stringify(scoring?.groups.map((g) => g.players.map((p) => nameOf(p.profileId)))))) throw new Stop("groups");
      const seated = new Set(scoring!.groups.flatMap((g) => g.players.map((p) => p.profileId)));
      if (gone.size) {
        // After a withdrawal: everyone still playing has a seat (a player with no match joins a group).
        report.check(here.every((t) => seated.has(t.userId)), `The ${count} still playing all have a seat`, JSON.stringify(scoring!.groups.map((g) => g.players.map((p) => nameOf(p.profileId)))));
        const ghosts = [...gone].filter((place) => seated.has(idOf(place))).map((place) => byPlace[place].name);
        if (ghosts.length) report.note(`${ghosts.join(", ")} (withdrawn) is still listed in a playing group for Round ${r.round}. Nobody is held up by it if the cards below all go in.`,
          JSON.stringify(scoring!.groups.map((g) => g.players.map((p) => nameOf(p.profileId)))));
      } else {
        // Each group should hold whole matches: one match of four, or two singles.
        const grouped = groupsMatch(scoring, r);
        report.check(grouped.ok, "Each group is the players of its matches (tee time order)", grouped.detail);
      }
      report.check(scoring!.groups.every((g) => g.players.every((p) => p.attesterProfileId && p.attesterProfileId !== p.profileId && g.players.some((q) => q.profileId === p.attesterProfileId))),
        "Everyone has an attester in their own group");
      report.check(scoring!.attestationRequired !== false, "The round is Attesting");

      await placePicks(r);

      // The organizer turns the round on, then every player presses Start.
      must(await as(organizer, "POST", trip("scoring/start"), { roundNumber: r.round, turnOn: true }), `The organizer turned Round ${r.round} on`);
      const groupOf = new Map(scoring!.groups.flatMap((g) => g.players.map((p) => [p.profileId, g.id] as const)));
      const starts = await Promise.all(here.map((t) => as(t, "POST", trip("scoring/start"), { groupId: groupOf.get(t.userId) })));
      if (!report.check(starts.every(good), `All ${count} pressed Start`, starts.filter((s) => !good(s)).map(said).join(" | "))) throw new Stop("start");
      if (tricks?.reopen.day === d && r === dayRounds[0]) {
        const late = await as(byPlace[1], "POST", trip("match-selection/box"), { box: `b${d + 1}`, action: "reopen" });
        report.check(late.status === 400 && /already started/.test(String(late.body?.error ?? "")), "Once a group has pressed Start, the matches can no longer be reopened", said(late).slice(0, 200));
      }

      if (isShared(r)) await playSharedBall(r, groupOf);
      else await playOwnBall(r, scoring!, groupOf);

      await checkPicks(r.round, false, `Every card is in, but no Round ${r.round} pick has been paid: Predict waits for the organizer`);

      // The organizer ends the round in Trip Control (a round is official when the organizer ends it).
      const flowRound = (await loadFlow())?.days.flatMap((x) => x.rounds).find((x) => x.number === r.round);
      if (report.check(!!flowRound, `Trip Control lists Round ${r.round}`) && flowRound) {
        const out = flowRound.players.filter((p) => p.state !== "submitted" && !goneFor(r).has(placeOf.get(p.id) ?? -1)).map((p) => nameOf(p.id));
        report.check(out.length === 0, "All cards are in", `still out: ${out.join(", ")}`);
        report.check(flowRound.end.allowed, `End Round ${r.round} can be pressed`, flowRound.end.why ?? "");
      }
      const ended = await as(organizer, "POST", trip("scoring/round-control"), { roundNumber: r.round, action: "end" });
      report.check(good(ended) && ended.body?.ok === true, `The organizer ended Round ${r.round}`, said(ended).slice(0, 200));
      if (tricks?.typo.round === r.round) {
        const golfer = byPlace[tricks.typo.place];
        const late = await as(organizer, "POST", trip("scoring/organizer"), { groupId: groupOf.get(golfer.userId), golferProfileId: golfer.userId, hole: 1, strokes: 9, putts: 2, fairway: "center", green: "center", penaltyFairway: false, penaltyGreen: false });
        report.check(late.status === 409 && late.body?.code === "finished", "Once the round is finished, even the organizer cannot change a score (until they reopen it)", said(late));
      }

      await checkPicks(r.round, true, `After Finish, the Round ${r.round} match picks were paid: winners got coins, losers got none`);
      if (r === dayRounds[dayRounds.length - 1]) {
        // The day's last round is ended: the organizer ends the day. On the last day, then the trip competition.
        const dayKey = (await loadFlow())?.days.find((x) => x.rounds.some((y) => y.number === r.round))?.key;
        const endDay = await control("endDay", { day: dayKey });
        report.check(good(endDay) && endDay.body?.ok === true, `The organizer pressed End Day ${d + 1}`, said(endDay).slice(0, 200));
        if (r.round === plan[plan.length - 1].round) {
          await checkPicks(0, false, "Every round and day is ended, but the Team Winner picks are not paid yet: they wait for End Trip Comp");
          const endComp = await control("end");
          report.check(good(endComp) && endComp.body?.ok === true, "The organizer pressed End Trip Comp", said(endComp).slice(0, 200));
          await checkPicks(0, true, "After End Trip Comp, the Team Winner picks were paid the right way");
          await checkEarlyPick();
        }
      }

      // The answers.
      played.push(r);
      const app = await appResults(r.round);
      if (!app) throw new Stop("results");
      const answers = matchAnswers(r, withdrawal);
      const appMatches = app.results.matches.filter((m) => m.round === r.round && m.mode === "gross");
      report.check(appMatches.length === answers.length, `The app has ${answers.length} match results for Round ${r.round}`, `it has ${appMatches.length}`);
      for (const answer of answers) {
        const names = `${answer.a.map((p) => byPlace[p].name).join(" & ")} v ${answer.b.map((p) => byPlace[p].name).join(" & ")}`;
        const got = appMatches.find((m) => JSON.stringify([...m.a].sort()) === JSON.stringify(answer.a.map(idOf).sort()) && JSON.stringify([...m.b].sort()) === JSON.stringify(answer.b.map(idOf).sort()));
        if (!report.check(!!got, `Match found: ${names}`) || !got) continue;
        const pointsSame = got.points[0] === answer.points[0] && got.points[1] === answer.points[1];
        // A forfeit is the organizer's choice, not the holes: the point goes to the other side whatever was on the card.
        const same = answer.text === "Forfeit" ? got.finished && got.decidedBy === "forfeit" && pointsSame
          : got.finished && got.lead === answer.lead && got.thru === answer.thru && pointsSame;
        report.check(same, `${names}: ${answer.lead > 0 ? "Maroon" : answer.lead < 0 ? "White" : "nobody"} ${answer.lead === 0 ? "wins, Tied" : answer.text === "Forfeit" ? "wins by forfeit" : `wins ${answer.text}`}`,
          `right answer: lead ${answer.lead} thru ${answer.thru}, points ${answer.points.join("-")}. The app says: "${got.text}", lead ${got.lead} thru ${got.thru}, finished ${got.finished}, points ${got.points.join("-")}`);
      }
      const points = teamPoints(played, withdrawal);
      report.check(app.results.team?.won?.[0] === points[0] && app.results.team?.won?.[1] === points[1], `Team score after Round ${r.round}: Maroon ${points[0]}, White ${points[1]}`, `the app says ${JSON.stringify(app.results.team?.won)}`);
      // The Individual board: everyone's total to par over the own-ball rounds they played.
      const left = new Set<number>(withdrawal && r.round >= withdrawal.round ? [withdrawal.place] : []);
      const toPar = individualToPar(played, (place, round) => (withdrawal?.place === place && round.round > withdrawal.round ? 0 : 18));
      const rows = app.results.individual.filter((row) => !left.has(placeOf.get(row.id) ?? -1));
      const wrong = rows.filter((row) => row.gross !== toPar[placeOf.get(row.id) ?? -1]);
      const best = Math.min(...toPar.filter((_, place) => !left.has(place)));
      report.check(rows.length === 12 - left.size && wrong.length === 0, `Individual board after Round ${r.round} matches all ${12 - left.size} totals (leader ${byPlace[toPar.indexOf(best)].name} at ${best > 0 ? "+" : ""}${best || "E"})`,
        wrong.map((row) => `${nameOf(row.id)}: app ${row.gross}, right ${toPar[placeOf.get(row.id) ?? -1]}`).join("; ") || `the board has ${rows.length} rows`);
      for (const place of left) {
        const row = app.results.individual.find((x) => placeOf.get(x.id) === place);
        report.check(row?.withdrawn === true, `${byPlace[place].name} shows as withdrawn (WD) on the Individual board, with the scores they played kept`, JSON.stringify(row ?? null));
      }
      // Skins, read the way the phone's Golf tab reads them, from exactly what the trip page handed over.
      const golf = tripGolfView(app.page.savedTrip as SavedGolfTrip, (app.page.setupSnapshot as TripSetupSnapshot).values as Record<string, unknown>, (app.page.scoring?.scoring ?? null) as TripRoundScoring | null, organizer.userId,
        { played: (app.page.played ?? []) as TripRoundScoring[], netInputs: (app.page.netInputs ?? {}) as never, snapshot: app.page.setupSnapshot as TripSetupSnapshot });
      const cards = skinsCards(golf.match as never);
      for (const p of played) {
        const card = cards.find((c) => c.round === p.round), right = skinsWon(p, goneFor(p));
        const got = byPlace.map((t) => card?.winners.filter((w) => w === t.name).length ?? 0);
        const total = right.reduce((a, b) => a + b, 0);
        report.check(!!card && JSON.stringify(got) === JSON.stringify(right), `Skins for Round ${p.round} (${total} won${isShared(p) ? ": partners share one score, so nobody can be alone with the low score" : ""})`,
          card ? `right: ${byPlace.map((t, i) => right[i] ? `${t.name} ${right[i]}` : "").filter(Boolean).join(", ") || "none"}. The app: ${byPlace.map((t, i) => got[i] ? `${t.name} ${got[i]}` : "").filter(Boolean).join(", ") || "none"}` : "the app has no skins card for this round");
      }
      // What the phone itself is handed: every round played so far must be in the page (today's + earlier ones).
      const onPage = new Set<number>([...(app.page.played ?? []) as TripRoundScoring[], ...(app.page.scoring?.scoring ? [app.page.scoring.scoring as TripRoundScoring] : [])].map((s) => s.roundNumber));
      report.check(played.every((p) => onPage.has(p.round)), `The trip page carries the scores of every round played so far (${played.map((p) => p.round).join(", ")})`, `it carries rounds ${[...onPage].sort().join(", ") || "none"}`);
    }
  }

  if (!options.keep) await cleanUp(env, testers, tripId, report);
  else report.note(`The trip and the testers were kept (run with --cleanup to remove them).`);
  report.note(`${calls} calls were made to the website.${retries ? ` ${retries} score sends did not land the first time and were sent again, the way the phone does.` : ""}`);
  return { tripId, testers };

  // ---- Playing a round where everyone plays their own ball ----
  async function playOwnBall(r: PlanRound, scoring: TripRoundScoring, groupOf: Map<string, string>) {
    const attesterOf = new Map(scoring.groups.flatMap((g) => g.players.map((p) => [p.profileId, p.attesterProfileId as string] as const)));
    const attesterFor = (t: Tester) => testers.find((x) => x.userId === attesterOf.get(t.userId))!;
    const version = new Map<string, number>(); // "<scored>|<by>|<hole>" → saved version
    const learn = (s: TripRoundScoring | undefined) => { for (const e of s?.entries ?? []) version.set(`${e.scoredProfileId}|${e.enteredByProfileId}|${e.hole}`, (e as { version?: number }).version ?? 0); };
    /** One hole going in from a phone: an operation with its own id, based on the version the phone last saw. */
    const send = async (by: Tester, scoredId: string, entry: Any, resend?: { opId: string; base: number }) => {
      const opId = resend?.opId ?? randomUUID(), base = resend?.base ?? version.get(`${scoredId}|${by.userId}|${entry.hole}`) ?? 0;
      const reply = await sendScore(by, trip("scoring"), { groupId: groupOf.get(by.userId), scoredProfileId: scoredId, expectedProfileId: by.userId,
        ops: [{ opId, baseVersion: base, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry }] });
      learn(reply.body?.scoring as TripRoundScoring | undefined);
      // "duplicate" on a first send = an earlier try did land and only its answer was lost: the score is saved.
      const status = String(reply.body?.results?.[0]?.status ?? "");
      return { reply, status: status === "duplicate" && !resend ? "applied" : status, opId, base };
    };
    const ownEntry = (place: number, hole: number, strokes: number) => ({ hole, strokes, putts: puttsFor(strokes), fairway: r.pars[hole - 1] === 3 ? null : "center", green: "center", penaltyFairway: false, penaltyGreen: false });
    const submitCard = async (t: Tester): Promise<Reply<Any>> => {
      const fresh = await roundScoring(t, r.round);
      return fresh ? as(t, "POST", trip("scoring/submit"), submitBodyFrom(groupOf.get(t.userId)!, t.userId, cardVersion(fresh, t.userId))) : { status: 0, body: { error: "could not read the round" } as Any };
    };
    const refusedFor = (reply: Reply<Any>, reason: string, hole: number) => reply.body?.status === "rejected" && reply.body?.reason === reason && JSON.stringify(reply.body?.holes) === JSON.stringify([hole]);

    const problems: string[] = [];
    for (let hole = 1; hole <= 18; hole++) {
      // The three groups play at the same time; inside a group the four phones take turns.
      await Promise.all(scoring.groups.map(async (group) => { for (const seat of group.players) {
        const t = testers.find((x) => x.userId === seat.profileId)!, place = placeOf.get(t.userId)!;
        if (goneFor(r).has(place)) continue;
        const right = ownScore(place, r, hole);
        const strokes = at(tricks?.typo, r, hole, place) ? right + 1 : right; // typo: both write one too many
        if (!at(tricks?.behind, r, hole, place)) { // behind: this player skips the hole for now
          const own = await send(t, t.userId, ownEntry(place, hole, strokes));
          if (own.status !== "applied") problems.push(`${t.name} hole ${hole}: ${said(own.reply)}`);
          if (at(tricks?.twice, r, hole, place)) {
            const again = await send(t, t.userId, ownEntry(place, hole, strokes), { opId: own.opId, base: own.base });
            report.check(again.status === "duplicate", `${t.name}'s phone sent hole ${hole} twice: the second copy was recognised and ignored`, said(again.reply));
          }
        }
        // Their attester (another player in the group) writes the score down too.
        const kept = await send(attesterFor(t), t.userId, { hole, strokes: at(tricks?.disagree, r, hole, place) ? strokes + 1 : strokes });
        if (kept.status !== "applied") problems.push(`${attesterFor(t).name} attesting ${t.name} hole ${hole}: ${said(kept.reply)}`);
      } }));
    }
    const count = playing(r).length;
    report.check(problems.length === 0, `All ${count} entered 18 holes and every score was attested (${count * 36} scores sent)`, problems.slice(0, 5).join(" | "));

    if (tricks?.disagree.round === r.round) {
      const { place, hole } = tricks.disagree, golfer = byPlace[place], attester = attesterFor(golfer);
      const mine = await submitCard(golfer);
      report.check(refusedFor(mine, "mismatch", hole), `${golfer.name} and their attester disagree on hole ${hole}: ${golfer.name} cannot submit, and is told which hole`, said(mine));
      const theirs = await submitCard(attester);
      report.check(refusedFor(theirs, "attest-mismatch", hole), `${attester.name} (who wrote the different score) cannot submit their own card either, and is told which hole`, said(theirs));
      const fixed = await send(attester, golfer.userId, { hole, strokes: ownScore(place, r, hole) });
      report.check(fixed.status === "applied", `${attester.name} fixed hole ${hole}`, said(fixed.reply));
    }
    if (tricks?.behind.round === r.round) {
      const { place, hole } = tricks.behind, golfer = byPlace[place];
      const early = await submitCard(golfer);
      report.check(refusedFor(early, "incomplete", hole), `${golfer.name} skipped hole ${hole}: they cannot submit, and are told which hole is missing`, said(early));
      const late = await send(golfer, golfer.userId, ownEntry(place, hole, ownScore(place, r, hole)));
      report.check(late.status === "applied", `${golfer.name} went back and entered hole ${hole}`, said(late.reply));
    }

    // Submit: each player sends their card with the version they are looking at.
    const submits: string[] = [];
    for (const t of playing(r)) {
      const reply = await submitCard(t);
      if (!good(reply) || reply.body?.status !== "submitted") submits.push(`${t.name}: ${said(reply)}`);
    }
    report.check(submits.length === 0, `All ${count} submitted their cards`, submits.join(" | "));

    if (tricks?.typo.round === r.round) {
      const { place, hole } = tricks.typo, golfer = byPlace[place], right = ownScore(place, r, hole);
      const edit = await as(organizer, "POST", trip("scoring/organizer"), { groupId: groupOf.get(golfer.userId), golferProfileId: golfer.userId, ...ownEntry(place, hole, right) });
      report.check(good(edit) && edit.body?.ok !== false, `${golfer.name} and their attester both wrote ${right + 1} on hole ${hole} and submitted; the organizer changed it to ${right} afterwards`, said(edit));
    }
  }

  // ---- Playing an Alternate Shot round: one ball, one score per side ----
  async function playSharedBall(r: PlanRound, groupOf: Map<string, string>) {
    const view = await as<{ sharedBall?: TripSharedBall | null }>(organizer, "GET", appTrip(`/scorekeeping?round=${r.round}`));
    const ball = view.body?.sharedBall;
    if (!report.check(!!ball && ball.sides.length === 6, "The round has 6 sides, each sharing one ball", said(view)) || !ball) throw new Stop("sides");
    report.check(ball.format === "Alternate Shot" && ball.mode === "attesting", "The server treats it as Alternate Shot, Attesting", `format ${ball.format}, mode ${ball.mode}`);
    const sideOfPlan = (side: { players: string[] }) => side.players.map((id) => placeOf.get(id)!);
    const planSides = r.matches.flatMap((m) => [m.a, m.b]).map((s) => JSON.stringify([...s].sort()));
    report.check(ball.sides.every((s) => planSides.includes(JSON.stringify(sideOfPlan(s).sort())) && s.keepsId && s.keptById), "Each side is a pair from the pairings, and keeps the other side's score");
    const forgetful = tricks?.sideBehind.round === r.round ? ball.sides[2] : null;
    // The withdrawal: at the turn one player leaves. Their side stops (you cannot alternate alone) and stops keeping
    // the other side's score; the other side plays on and must still be able to hand its card in.
    const leaving = withdrawal?.round === r.round ? withdrawal : null;
    const stopped = leaving ? ball.sides.find((s) => s.players.includes(idOf(leaving.place))) ?? null : null;
    const facing = stopped ? ball.sides.find((s) => s.id === stopped.keepsId) ?? null : null;
    const sideNames = (side: { players: string[] }) => side.players.map(nameOf).join(" & ");
    const problems: string[] = [];
    const sendBall = async (side: TripSharedBall["sides"][number], scoredSideId: string, hole: number, strokes: number) => {
      const editor = testers.find((t) => t.userId === side.editorId)!;
      const reply = await sendScore(editor, appTrip("/scorekeeping"), { action: "ball-scores", round: r.round, groupId: side.groupId, scoredProfileId: scoredSideId, expectedProfileId: editor.userId,
        ops: [{ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole, strokes } }] });
      if (!good(reply) || !["applied", "duplicate"].includes(String(reply.body?.results?.[0]?.status))) problems.push(`${editor.name} hole ${hole}: ${said(reply)}`);
    };
    for (let hole = 1; hole <= 18; hole++) {
      if (leaving && hole === 10) {
        const saved = await as(organizer, "POST", trip("withdrawals"), { profileId: idOf(leaving.place), round: r.round, match: leaving.match });
        if (!report.check(good(saved) && saved.body?.ok === true, `At the turn the organizer withdrew ${byPlace[leaving.place].name} and chose Forfeit for their match`, said(saved))) throw new Stop("withdrawal");
      }
      await Promise.all(ball.sides.map(async (side) => {
        if (hole > 9 && side === stopped) return; // their round is over
        await sendBall(side, side.id, hole, sideScore(sideOfPlan(side), r, hole)); // my side's score
        const other = ball.sides.find((s) => s.id === side.keepsId)!;
        if (hole > 9 && side === facing) return; // nothing left to keep: the other side stopped
        if (side === forgetful && at(tricks?.sideBehind, r, hole)) return; // this side forgets to keep the other side's score here
        await sendBall(side, other.id, hole, sideScore(sideOfPlan(other), r, hole)); // the score I keep for the other side
      }));
    }
    if (forgetful && tricks) {
      const hole = tricks.sideBehind.hole, other = ball.sides.find((s) => s.id === forgetful.keepsId)!;
      const names = (side: { players: string[] }) => side.players.map(nameOf).join(" & ");
      const submitSide = (side: TripSharedBall["sides"][number]) => as(testers.find((t) => t.userId === side.editorId)!, "POST", appTrip("/scorekeeping"), { action: "ball-submit", round: r.round, groupId: side.groupId, sideId: side.id });
      const theirs = await submitSide(other);
      report.check(theirs.body?.status === "rejected" && (theirs.body?.holes ?? []).includes(hole), `${names(forgetful)} forgot to keep ${names(other)}'s score on hole ${hole}: ${names(other)} cannot submit, and are told which hole`, said(theirs));
      const mine = await submitSide(forgetful);
      report.check(mine.body?.status === "rejected" && (mine.body?.holes ?? []).includes(hole), `${names(forgetful)} cannot submit either until they fill it in`, said(mine));
      await sendBall(forgetful, other.id, hole, sideScore(sideOfPlan(other), r, hole));
    }
    report.check(problems.length === 0, stopped ? `Every side still playing entered 18 holes and kept the other side's score; ${sideNames(stopped)} stopped after 9` : "All 6 sides entered 18 holes, and each kept the other side's score (216 scores sent)", problems.slice(0, 5).join(" | "));
    // The partner who is not entering cannot write an ordinary card of their own this round. Their phone would send
    // it based on the version it last saw, so both are tried: a stale version and the current one.
    const side0 = ball.sides.find((s) => s !== stopped && s !== facing)!, partner = testers.find((t) => side0.players.includes(t.userId) && t.userId !== side0.editorId)!;
    const right = sideScore(sideOfPlan(side0), r, 1);
    const sneak = (base: number) => as(partner, "POST", trip("scoring"), { groupId: groupOf.get(partner.userId), scoredProfileId: partner.userId, expectedProfileId: partner.userId,
      ops: [{ opId: randomUUID(), baseVersion: base, supersedes: [], clientUpdatedAt: new Date().toISOString(), entry: { hole: 1, strokes: right + 3 } }] });
    const stale = await sneak(0);
    const current = await sneak(Number(stale.body?.results?.[0]?.version ?? 1));
    const savedNow = (await roundScoring(organizer, r.round))?.entries.filter((e) => side0.players.includes(e.scoredProfileId) && side0.players.includes(e.enteredByProfileId) && e.hole === 1).map((e) => e.strokes) ?? [];
    report.check(savedNow.length > 0 && savedNow.every((x) => x === right), `${partner.name} (the partner not keeping score) tried to enter a separate score on hole 1: the side's score did not change`, `saved now: ${JSON.stringify(savedNow)}, should be ${right}`);
    // A phone holding an old copy is told "conflict" (nothing saved); one holding the current copy is told why.
    const turnedAway = (reply: Reply<Any>) => (reply.status === 403 && reply.body?.reason === "locked") || reply.body?.results?.[0]?.status === "conflict";
    report.check(turnedAway(stale) && current.status === 403 && current.body?.reason === "locked", `${partner.name} was told their side shares one score this round`,
      `phone with an old copy: ${said(stale).slice(0, 160)} | phone with the current copy: ${said(current).slice(0, 160)}`);
    const submits: string[] = [];
    for (const side of ball.sides) {
      if (side === stopped) continue;
      const editor = testers.find((t) => t.userId === side.editorId)!;
      const reply = await as(editor, "POST", appTrip("/scorekeeping"), { action: "ball-submit", round: r.round, groupId: side.groupId, sideId: side.id });
      if (side === facing) report.check(good(reply) && reply.body?.status === "submitted", `${sideNames(side)} (whose opponents stopped at the turn) could still submit their card`, said(reply));
      else if (!good(reply) || reply.body?.status !== "submitted") submits.push(`${editor.name}: ${said(reply)}`);
    }
    report.check(submits.length === 0, stopped ? "The other 4 sides submitted their cards" : "All 6 sides submitted their cards", submits.join(" | "));
    if (stopped) {
      // The side that stopped: its remaining player tries to hand the 9-hole card in. Whatever the answer, the
      // organizer's Finish closes it as it stands.
      const who = testers.find((t) => stopped.players.includes(t.userId) && t.userId !== idOf(leaving!.place))!;
      const reply = await as(who, "POST", appTrip("/scorekeeping"), { action: "ball-submit", round: r.round, groupId: stopped.groupId, sideId: stopped.id });
      report.note(`${who.name} (partner of the withdrawn player) pressed Submit on their 9-hole card: the server said "${String(reply.body?.status ?? reply.status)}${reply.body?.reason ? `, ${reply.body.reason}` : ""}"`, said(reply).slice(0, 300));
    }
    const after = await roundScoring(organizer, r.round);
    const skip = new Set(stopped?.players ?? []);
    const open = after?.groups.flatMap((g) => g.players.filter((p) => !p.submittedAt && !skip.has(p.profileId)).map((p) => nameOf(p.profileId))) ?? ["?"];
    report.check(open.length === 0, stopped ? "Both partners on the 5 sides that finished show as submitted" : "Both partners on every side show as submitted", `still open: ${open.join(", ")}`);
  }
}

// ---- Running it ---------------------------------------------------------------------------------------------------

async function main() {
  const args = new Set(process.argv.slice(2));
  const echo = (line: string) => console.log(line);
  const live = args.has("--live");
  if (live === args.has("--practice")) { console.error("Say where to run it: --practice (this computer) or --live (the live site)."); process.exit(1); }
  const report = new Report(echo);
  const started = Date.now();
  let finished = false;
  let env: Env;

  if (live) {
    const { liveEnv, rememberLiveTrip, TEST_TRIP_NAME } = await import("./liveSite");
    const site = await liveEnv();
    env = site;
    const signedIn = (a: { n: number; email: string; password: string; userId: string }) =>
      ({ name: `Tester ${a.n}`, userId: a.userId, token: () => site.signIn({ number: a.n, email: a.email, password: a.password, username: "", name: `Tester ${a.n}`, handicap: 0, userId: a.userId }) });
    if (args.has("--cleanup")) {
      // Removes what an earlier live run left: the test trip, then the 12 tester accounts.
      const accounts = [...site.state.accounts].sort((a, b) => a.n - b.n);
      if (!accounts.length) { console.log("Nothing to clean up: no live rehearsal is on record on this computer."); process.exit(0); }
      await cleanUp(site, accounts.map(signedIn), site.state.tripId, report);
      finished = true;
    } else {
      if (site.state.accounts.length) { console.error("An earlier live rehearsal is still on the live site. Run  --live --cleanup  first."); process.exit(1); }
      // A live run needs a plain yes each time: typed at the keyboard, or --yes-live when the owner has just said go.
      if (!args.has("--yes-live")) {
        const readline = await import("node:readline/promises");
        const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
        const answer = await ask.question(`This makes 12 tester accounts and a trip called "${TEST_TRIP_NAME}" on ${site.site}. Type YES to go: `);
        ask.close();
        if (answer.trim() !== "YES") { console.log("Stopped. Nothing was made."); process.exit(0); }
      }
      try {
        // Kept afterwards so the owner can look at the finished trip on a phone; --live --cleanup removes it.
        const result = await run(env, { clean: args.has("--clean"), keep: true, onTrip: rememberLiveTrip }, report);
        finished = result.tripId !== null;
      } catch (error) {
        if (error instanceof Stop) report.note(`The run stopped here: "${error.message}" has to work before the next step can be tried.`);
        else report.check(false, "The rehearsal script itself hit an error", error instanceof Error ? `${error.message}\n${error.stack}` : String(error));
      }
    }
  } else {
    env = await practiceEnv(echo);
    try {
      await run(env, { clean: args.has("--clean"), keep: args.has("--keep") }, report);
      finished = true;
    } catch (error) {
      if (error instanceof Stop) report.note(`The run stopped here: "${error.message}" has to work before the next step can be tried.`);
      else report.check(false, "The rehearsal script itself hit an error", error instanceof Error ? `${error.message}\n${error.stack}` : String(error));
    }
  }

  report.begin("Wrap-up");
  const gaps = await env.close();
  const distinct = [...new Set(gaps)];
  if (distinct.length) report.note(`The practice database could not answer ${distinct.length} kind(s) of call (a gap in the practice copy, not a fault in Balata)`, distinct.slice(0, 30).join(" | "));
  const minutes = ((Date.now() - started) / 60_000).toFixed(1);
  mkdirSync("out", { recursive: true });
  const file = `out/full-trip-rehearsal-${env.kind}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.md`;
  writeFileSync(file, report.markdown(`Full-trip rehearsal: ${env.kind === "practice" ? "practice copy" : "live site"}${args.has("--cleanup") ? " (cleanup)" : ""}`, [
    `Run on ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC, ${minutes} minutes.`,
    args.has("--cleanup") ? "Cleanup only." : finished ? "The run reached the end of the trip." : "The run did NOT reach the end of the trip.",
  ]));
  console.log(`\n${report.failed.length === 0 && finished ? "ALL GREEN" : `${report.failed.length} FAILED${finished ? "" : " (and the run stopped early)"}`}. Report: ${file}`);
  process.exit(report.failed.length === 0 && finished ? 0 : 1);
}

main().catch((error) => { console.error(error); process.exit(1); });
