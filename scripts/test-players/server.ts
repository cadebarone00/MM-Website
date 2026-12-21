/**
 * Test players control page (project_specs.md "Test players for trips", owner 2026-12-15):
 *   npx tsx scripts/test-players/server.ts
 * then open the link it prints (this Mac, or a phone on the same Wi-Fi). Everything a test player does goes through the
 * real Balata routes signed in as them. The link carries a secret, so only someone with it can use the page.
 */
import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { networkInterfaces } from "node:os";
import { tripJoinValueFromText } from "../../lib/platform/golfTripJoinLinks";
import { poolsFor } from "../../lib/platform/predictPools";
import type { Market } from "../../lib/platform/predictBets";
import type { TripRoundScoring } from "../../lib/platform/tripScoring";
import { cardVersion, submitBodyFrom } from "../../lib/platform/tripSubmission";
import { admin, asPlayer, needEnv, readAccounts, SITE, writeAccounts, type TestAccount } from "./common";
import { makeHole } from "./scores";
import { PAGE } from "./page";

needEnv();
const PORT = Number(process.env.TEST_PLAYERS_PORT ?? 4545);
const SECRET = randomBytes(9).toString("base64url");

type Invite = { kind: string; inviteId: string; eventId: string; name: string };
type Seat = { account: TestAccount; groupId: string; started: boolean; submitted: boolean; attests: string[]; scoring: TripRoundScoring };

const accounts = () => readAccounts();
const byNumber = (n: unknown) => accounts().find((a) => a.number === Number(n));
const tripPath = (tripId: string, rest: string) => `/api/golf-trips/${encodeURIComponent(tripId)}/${rest}`;
const errorOf = (body: unknown, status: number) => (body && typeof body === "object" && "error" in body && typeof (body as { error: unknown }).error === "string") ? (body as { error: string }).error : `status ${status}`;

/** Each test player's seat in a round (their group, who they attest), from their own view of the round. */
async function seats(tripId: string, round: number): Promise<{ seats: Seat[]; problems: string[] }> {
  const out: Seat[] = [], problems: string[] = [];
  await Promise.all(accounts().map(async (account) => {
    const r = await asPlayer<{ scoring?: TripRoundScoring; error?: string }>(account, `${tripPath(tripId, "scoring")}?round=${round}`);
    if (!r.body?.scoring) { if (r.status !== 404) problems.push(`${account.name}: ${errorOf(r.body, r.status)}`); return; }
    const scoring = r.body.scoring;
    const group = scoring.groups.find((g) => g.players.some((p) => p.profileId === account.userId));
    if (!group) return; // not playing this round
    const me = group.players.find((p) => p.profileId === account.userId)!;
    out.push({ account, groupId: group.id, started: group.startedAt !== null, submitted: !!me.submittedAt,
      attests: group.players.filter((p) => p.attesterProfileId === account.userId).map((p) => p.profileId), scoring });
  }));
  return { seats: out.sort((a, b) => a.account.number - b.account.number), problems };
}

async function startIfNeeded(tripId: string, seat: Seat) {
  if (seat.started) return null;
  const r = await asPlayer(seat.account, tripPath(tripId, "scoring/start"), { method: "POST", body: { groupId: seat.groupId } });
  if (r.status >= 300) return `${seat.account.name} couldn't start the round: ${errorOf(r.body, r.status)}`;
  seat.started = true;
  return null;
}

async function saveHoles(tripId: string, seat: Seat, scoredId: string, entries: Record<string, unknown>[]) {
  const r = await asPlayer(seat.account, tripPath(tripId, "scoring"), { method: "POST",
    body: { groupId: seat.groupId, scoredProfileId: scoredId, clientUpdatedAt: new Date().toISOString(), entries } });
  return r.status >= 300 ? `${seat.account.name}: ${errorOf(r.body, r.status)}` : null;
}

const ownStrokes = (scoring: TripRoundScoring, id: string) => new Map(scoring.entries
  .filter((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.strokes != null).map((e) => [e.hole, e]));

const routes: Record<string, (body: Record<string, unknown>) => Promise<unknown>> = {
  async state() {
    // The trips the first test player is on, so the page can fill in the trip box by itself.
    const first = accounts()[0];
    const body = first ? (await asPlayer<{ trips?: { id: string; name: string }[] }>(first, "/api/golf-trips")).body : null;
    const trips = body?.trips ?? [];
    return { site: SITE, trips: Array.isArray(trips) ? trips.map((t) => ({ id: t.id, name: t.name })) : [],
      players: accounts().map((a) => ({ number: a.number, name: a.name, username: a.username, handicap: a.handicap })) };
  },
  async handicap({ number, handicap }) {
    const list = accounts(), a = list.find((x) => x.number === Number(number));
    if (!a || typeof handicap !== "number" || handicap < -5 || handicap > 54) return { error: "Pick a handicap from -5 to 54." };
    a.handicap = handicap; writeAccounts(list);
    return { ok: true };
  },
  async invites() {
    const all = await Promise.all(accounts().map(async (a) => {
      const r = await asPlayer<{ invites?: Invite[] }>(a, "/api/app/invites");
      return (r.body?.invites ?? []).filter((i) => i.kind === "trip").map((i) => ({ ...i, number: a.number, player: a.name }));
    }));
    return { invites: all.flat() };
  },
  async accept({ tripId }) {
    const done: string[] = [], problems: string[] = [];
    await Promise.all(accounts().map(async (a) => {
      const r = await asPlayer<{ invites?: Invite[] }>(a, "/api/app/invites");
      for (const invite of (r.body?.invites ?? []).filter((i) => i.kind === "trip" && (!tripId || i.eventId === tripId))) {
        const answer = await asPlayer(a, `/api/app/invites/trip/${invite.inviteId}`, { method: "POST", body: { accept: true, handicap: a.handicap } });
        if (answer.status >= 300) problems.push(`${a.name}: ${errorOf(answer.body, answer.status)}`); else done.push(`${a.name} joined ${invite.name}`);
      }
    }));
    return { done, problems };
  },
  /** Join with the trip link (no invite needed): every test player POSTs the link's code. Returns the trip id. */
  async join({ link }) {
    const code = tripJoinValueFromText(String(link ?? ""));
    if (!code) return { done: [], problems: ["Paste the trip link from Invite Your Crew (or Trip Settings → General)."], tripId: null };
    const done: string[] = [], problems: string[] = [];
    let tripId: string | null = null;
    await Promise.all(accounts().map(async (a) => {
      const r = await asPlayer<{ status?: string; tripId?: string; error?: string }>(a, `/api/golf-trips/join/${encodeURIComponent(code)}`, { method: "POST", body: {} });
      if (r.body?.tripId) tripId = r.body.tripId;
      if (r.status >= 300 || !r.body?.status) problems.push(`${a.name}: ${errorOf(r.body, r.status)}`);
      else done.push(`${a.name}: ${r.body.status.replace(/_/g, " ")}`);
    }));
    return { done, problems, tripId };
  },
  async round({ tripId, round }) {
    const { seats: list, problems } = await seats(String(tripId), Number(round));
    const pars = list[0]?.scoring.pars?.pars ?? [];
    return { pars, problems, players: list.map((s) => ({
      number: s.account.number, name: s.account.name, handicap: s.account.handicap, started: s.started, submitted: s.submitted,
      attests: s.attests.map((id) => s.scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === id)?.displayName ?? "someone"),
      holes: Object.fromEntries([...ownStrokes(s.scoring, s.account.userId)].map(([h, e]) => [h, { strokes: e.strokes, putts: e.putts, fairway: e.fairway, green: e.green }])),
    })) };
  },
  async hole({ tripId, round, number, hole, strokes, putts, fairway, green }) {
    const { seats: list } = await seats(String(tripId), Number(round));
    const seat = list.find((s) => s.account.number === Number(number));
    if (!seat) return { error: "That test player isn't in this round." };
    const started = await startIfNeeded(String(tripId), seat);
    if (started) return { error: started };
    const shot = (v: unknown) => ["up", "left", "center", "right", "down"].includes(String(v)) ? v : null;
    const entry = { hole: Number(hole), strokes: strokes === null || strokes === "" ? null : Number(strokes),
      ...(putts !== undefined && putts !== "" && putts !== null ? { putts: Number(putts) } : {}), fairway: shot(fairway), green: shot(green) };
    const problem = await saveHoles(String(tripId), seat, seat.account.userId, [entry]);
    return problem ? { error: problem } : { ok: true };
  },
  /** Fill every empty hole from `from` to `to` for every test player in the round (or just `number`), handicap-like. */
  async fill({ tripId, round, from, to, number }) {
    const { seats: list, problems } = await seats(String(tripId), Number(round));
    const pars = list[0]?.scoring.pars?.pars ?? [];
    if (pars.length !== 18) return { error: "This round has no pars yet: pick its course in Trip Settings first." };
    const first = Math.max(1, Number(from) || 1), last = Math.min(18, Number(to) || 18);
    let filled = 0;
    await Promise.all(list.filter((s) => !number || s.account.number === Number(number)).map(async (seat) => {
      if (seat.submitted) return;
      const p = await startIfNeeded(String(tripId), seat);
      if (p) { problems.push(p); return; }
      const have = ownStrokes(seat.scoring, seat.account.userId);
      const entries = [];
      for (let h = first; h <= last; h++) if (!have.has(h)) entries.push(makeHole(h, pars[h - 1], seat.account.handicap));
      if (!entries.length) return;
      const problem = await saveHoles(String(tripId), seat, seat.account.userId, entries);
      if (problem) problems.push(problem); else filled += entries.length;
    }));
    return { filled, problems };
  },
  /** Each test player attests the golfer they mark: copies that golfer's own strokes (agrees with them). */
  async attest({ tripId, round }) {
    const { seats: list, problems } = await seats(String(tripId), Number(round));
    let copied = 0;
    for (const seat of list) for (const golfer of seat.attests) {
      const theirs = ownStrokes(seat.scoring, golfer);
      const mine = new Map(seat.scoring.entries.filter((e) => e.scoredProfileId === golfer && e.enteredByProfileId === seat.account.userId).map((e) => [e.hole, e.strokes]));
      const entries = [...theirs].filter(([h, e]) => mine.get(h) !== e.strokes).map(([h, e]) => ({ hole: h, strokes: e.strokes }));
      if (!entries.length) continue;
      const problem = await saveHoles(String(tripId), seat, golfer, entries);
      if (problem) problems.push(problem); else copied += entries.length;
    }
    return { copied, problems };
  },
  async submit({ tripId, round }) {
    const { seats: list, problems } = await seats(String(tripId), Number(round));
    const done: string[] = [];
    for (const seat of list) {
      if (seat.submitted) continue;
      const body = submitBodyFrom(seat.groupId, seat.account.userId, cardVersion(seat.scoring, seat.account.userId));
      const r = await asPlayer(seat.account, tripPath(String(tripId), "scoring/submit"), { method: "POST", body });
      if (r.status >= 300) problems.push(`${seat.account.name}: ${errorOf(r.body, r.status)}`); else done.push(seat.account.name);
    }
    return { done, problems };
  },
  async bets({ tripId }) {
    const a = accounts()[0];
    if (!a) return { error: "Run the setup first." };
    const r = await asPlayer<{ snapshot?: { markets?: Market[] } | null }>(a, tripPath(String(tripId), "predict-odds"));
    const markets = r.body?.snapshot?.markets ?? [];
    if (!markets.length) return { error: r.status >= 300 ? errorOf(r.body, r.status) : "No odds yet: open Predict on the trip once (or save a score) and try again." };
    const pools = markets.flatMap((m) => { try { return poolsFor(m); } catch { return []; } }).filter((p) => !p.done);
    return { pools: pools.map((p) => ({ key: p.key, title: p.title, outcomes: p.outcomes, chances: p.chances })) };
  },
  async bet({ tripId, number, key, outcome, chance, spend }) {
    const a = byNumber(number);
    if (!a) return { error: "Pick a test player." };
    const wallet = await asPlayer<{ version?: number; balance?: number; error?: string }>(a, tripPath(String(tripId), "predict-book"));
    if (wallet.status >= 300) return { error: `${a.name}: ${errorOf(wallet.body, wallet.status)}` };
    const r = await asPlayer(a, tripPath(String(tripId), "predict-book"), { method: "PUT",
      body: { version: wallet.body?.version ?? 0, trade: { kind: "buy", key, outcome: Number(outcome), chance: Number(chance), spend: Number(spend), oddsAt: Date.now() } } });
    return r.status >= 300 ? { error: `${a.name}: ${errorOf(r.body, r.status)}` } : { ok: true };
  },
  /** Cleanup: every test player leaves the trip (the same as tapping Leave Trip). */
  async leave({ tripId }) {
    const done: string[] = [], problems: string[] = [];
    for (const a of accounts()) {
      const r = await admin<boolean>("/rest/v1/rpc/leave_golf_trip", { method: "POST", body: { p_profile: a.userId, p_trip: tripId } });
      if (r.status >= 300) problems.push(`${a.name}: ${JSON.stringify(r.body)}`); else if (r.body === true) done.push(a.name);
    }
    return { done, problems };
  },
};

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as Record<string, unknown>; } catch { return {}; }
}
const send = (res: ServerResponse, status: number, type: string, text: string) => { res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" }); res.end(text); };

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.searchParams.get("k") !== SECRET && req.headers["x-key"] !== SECRET) return send(res, 403, "text/plain", "Open the link the setup printed.");
  if (url.pathname === "/") return send(res, 200, "text/html; charset=utf-8", PAGE.replace("__KEY__", SECRET));
  const route = routes[url.pathname.replace(/^\/api\//, "")];
  if (!route || req.method !== "POST") return send(res, 404, "application/json", JSON.stringify({ error: "Not found." }));
  try { send(res, 200, "application/json", JSON.stringify(await route(await readBody(req)))); }
  catch (error) { send(res, 500, "application/json", JSON.stringify({ error: error instanceof Error ? error.message : String(error) })); }
}).listen(PORT, "0.0.0.0", () => {
  if (!accounts().length) console.log("No test players yet: run  npx tsx scripts/test-players/setup.ts  first.\n");
  const lan = Object.values(networkInterfaces()).flat().find((n) => n && n.family === "IPv4" && !n.internal)?.address;
  console.log(`Test players control page (acting on ${SITE}):`);
  console.log(`  This Mac:  http://localhost:${PORT}/?k=${SECRET}`);
  if (lan) console.log(`  A phone on the same Wi-Fi:  http://${lan}:${PORT}/?k=${SECRET}`);
  console.log("Leave this window open while you test. Press Ctrl+C to stop.");
});
