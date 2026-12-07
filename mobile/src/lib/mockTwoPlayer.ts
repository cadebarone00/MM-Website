import { personalRound, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import type { ScoredCard, ShotResult } from "@/lib/platform/playerRounds";
import { attestCheck, attestProblem } from "@/lib/platform/playAttest";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";

/**
 * Two-player Play simulator (project_specs.md "Two-player Play simulator: be Cade or Cam", owner 2026-12-07): one
 * pretend round with friends INSIDE the app, seen from either player's phone. `viewer` = whose phone the screen is right
 * now; every call is answered as that player (the same rules the real server uses: Everyone / Scorekeeper scoring,
 * attest pairs, submitted cards locked, the must-match rule at Submit & Save). Nothing reaches the real server.
 */
export type Who = "cade" | "cam";
type Reply = { status: number; text: string };
type Store = { ids: Record<Who, string>; names: Record<Who, string>; viewer: Who; round: SharedRound | null; saveFails: boolean; seq: number };

let store: Store | null = null;
const listeners = new Set<() => void>();
// The screens read a saved snapshot (React's useSyncExternalStore needs the same object until something changes).
let snapshot: TwoPlayerState | null = null;
const changed = () => { snapshot = computeState(); listeners.forEach((fn) => fn()); };
const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });
const refuse = (message: string) => json(403, { ok: false, code: "refused", message });

export const SIM_CAM_ID = "sim-cam";
export function startTwoPlayer(cadeId: string): void {
  store = { ids: { cade: cadeId, cam: SIM_CAM_ID }, names: { cade: "Cade", cam: "Cam Latto" }, viewer: "cade", round: null, saveFails: false, seq: 1 };
  changed();
}
export function stopTwoPlayer(): void { store = null; changed(); }
export function setTwoPlayerViewer(who: Who): void { if (store) { store.viewer = who; changed(); } }
export function setTwoPlayerSaveFails(fails: boolean): void { if (store) store.saveFails = fails; }
/** Reset round: back to the start for both phones (a new round id, so "You're Scoring For" shows again). */
export function resetTwoPlayer(): void { if (store) { store.round = null; store.seq += 1; changed(); } }
export function subscribeTwoPlayer(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }

export type TwoPlayerState = { viewer: Who; ids: Record<Who, string>; roundId: string | null; camStatus: SharedRound["players"][number]["status"] | null; ended: boolean };
export const twoPlayerState = (): TwoPlayerState | null => snapshot;
function computeState(): TwoPlayerState | null {
  if (!store) return null;
  const r = store.round;
  return { viewer: store.viewer, ids: store.ids, roundId: r?.id ?? null, camStatus: r?.players.find((p) => p.profileId === SIM_CAM_ID)?.status ?? null, ended: r?.status === "ended" };
}

/** The id the next round will get (so a phone can note things about it before it opens). */
export const nextTwoPlayerRoundId = () => (store ? `sim-two-${store.seq}` : null);
/** Cade's Start Round: the round starts with Cade joined (host) and Cam invited. */
export function createTwoPlayerRound(setup: PersonalRoundSetup): string | null {
  if (!store) return null;
  const id = nextTwoPlayerRoundId() as string;
  store.round = {
    id, host: store.ids.cade, status: "live", setup, startedAt: new Date().toISOString(),
    players: [
      { profileId: store.ids.cade, name: store.names.cade, position: 0, status: "joined", submittedAt: null },
      { profileId: SIM_CAM_ID, name: store.names.cam, position: 1, status: "invited", submittedAt: null },
    ],
    holes: [], guestHoles: [], picks: [], attestHoles: [],
  };
  changed();
  return id;
}

function roundCall(s: Store, r: SharedRound, method: string, body: unknown): Reply {
  const me = s.ids[s.viewer];
  if (method === "GET") return json(200, { ok: true, round: r, me, inviteCode: null, photos: {} });
  const b = (body ?? {}) as { action?: string; player?: string; hole?: number; strokes?: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null };
  const mine = r.players.find((p) => p.profileId === me);
  const live = r.status === "live";
  const hole = typeof b.hole === "number" ? b.hole : 0;
  const everyone = r.setup.scoring === "everyone";
  const submitted = (id: string) => !!r.players.find((p) => p.profileId === id)?.submittedAt;
  const setHole = (player: string, part: Partial<SharedRound["holes"][number]>) => {
    const at = r.holes.findIndex((h) => h.profileId === player && h.hole === hole);
    if (at >= 0) r.holes[at] = { ...r.holes[at], ...part }; else r.holes.push({ profileId: player, hole, strokes: null, ...part });
  };
  switch (b.action) {
    case "join": case "decline":
      if (!mine || mine.status !== "invited") return refuse("That invite is no longer open.");
      mine.status = b.action === "join" ? "joined" : "declined";
      break;
    case "strokes": {
      if (!live) return refuse("This round has ended.");
      const player = b.player ?? "";
      if (everyone ? player !== me || mine?.status !== "joined" : r.host !== me) return refuse(everyone ? "Everyone keeps their own score in this round." : "Only the host keeps score in this round.");
      if (submitted(player)) return refuse("That card is already submitted.");
      setHole(player, { strokes: b.strokes ?? null });
      break;
    }
    case "stats":
      if (!live || mine?.status !== "joined" || submitted(me)) return refuse("You can't change stats now.");
      setHole(me, { putts: b.putts ?? null, fairway: b.fairway ?? null, green: b.green ?? null });
      break;
    case "attest": {
      if (!live) return refuse("This round has ended.");
      const pair = (r.setup.attestPairs ?? []).some(([a, c]) => (a === me && c === b.player) || (c === me && a === b.player));
      if (!pair) return refuse("You don't attest that player in this round.");
      if (submitted(me)) return refuse("Your card is already submitted.");
      const list = r.attestHoles ??= [];
      const at = list.findIndex((a) => a.attesterId === me && a.playerId === b.player && a.hole === hole);
      if (at >= 0) list[at] = { ...list[at], strokes: b.strokes ?? null }; else list.push({ attesterId: me, playerId: b.player ?? "", hole, strokes: b.strokes ?? null });
      break;
    }
    case "end": case "finish": case "delete":
      if (r.host !== me) return refuse("Only the host can do that.");
      r.status = "ended";
      break;
    case "leave": if (mine) mine.status = "removed"; break;
    default: break; // picks, setup changes, invites: accepted, nothing to keep
  }
  changed();
  return json(200, { ok: true });
}

function submitCall(s: Store, r: SharedRound, body: unknown): Reply {
  const me = s.ids[s.viewer];
  if (s.saveFails) return json(500, { ok: false, code: "failed", error: "Couldn't save the round. Try again. (Simulator: Save = Fails)" });
  const { setup, card } = body as { setup: PersonalRoundSetup; card: ScoredCard };
  if (r.setup.scoring === "everyone") {
    const check = attestCheck(r, me, card.strokes);
    const problem = attestProblem(check, r.players.find((p) => p.profileId === check?.partner)?.name ?? "your partner");
    if (problem) return json(409, { ok: false, code: "attest_mismatch", message: problem });
    r.players = r.players.map((p) => (p.profileId === me ? { ...p, submittedAt: new Date().toISOString() } : p));
    if (r.players.every((p) => p.status !== "joined" || p.submittedAt)) r.status = "ended";
  } else if (r.host === me) r.status = "ended"; // Scorekeeper: the host's submit saves everyone and ends it
  changed();
  const round = personalRound(me, setup, card, r.id);
  return json(200, { ok: true, round: { ...round, id: `${r.id}:${s.viewer}` }, members: [], ended: r.status === "ended" });
}

/** The pretend server's answer, or null when the two-player simulator isn't open or the call isn't one it handles. */
export function mockTwoPlayerReply(path: string, method: string, body: unknown): Reply | null {
  if (!store) return null;
  const s = store, r = s.round, me = s.ids[s.viewer];
  const route = path.split("?")[0];
  if (route === "/api/rounds/shared" && method === "GET") {
    const mine = r?.players.find((p) => p.profileId === me);
    return json(200, { ok: true, id: r && r.status === "live" && mine?.status === "joined" && !mine.submittedAt ? r.id : null, attestReady: true });
  }
  if (route === "/api/rounds/invites") {
    const invited = r && r.status === "live" && r.players.some((p) => p.profileId === me && p.status === "invited");
    return json(200, { ok: true, invites: invited ? [{ roundId: r.id, hostName: s.names.cade, setup: r.setup, startedAt: r.startedAt }] : [] });
  }
  if (r && route === `/api/rounds/shared/${r.id}`) return roundCall(s, r, method, body);
  if (r && route === "/api/rounds/personal" && method === "POST" && (body as { startedAt?: string })?.startedAt === r.id) return submitCall(s, r, body);
  return null;
}
