import { importedRound, type ImportRoundInput } from "@/lib/platform/importRound";
import { personalRound, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import type { ScoredCard, ShotResult } from "@/lib/platform/playerRounds";
import { attestCheck, attestPartner, attestProblem } from "@/lib/platform/playAttest";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";

/**
 * Scoring simulators (project_specs.md "Scoring simulators: Import Round + Play", 2026-12-06): a pretend server INSIDE
 * the app for saving a round. While the Import Round or Play simulator is open, the save calls are answered here with the
 * same rules the real server uses (importedRound / personalRound), so the real final card shows and nothing is saved.
 * "Save = Fails" answers with the real server's error instead. Every other call still goes to the real server.
 *
 * Attesting (Phase 3, owner 2026-12-07): the Play simulator can also run a pretend round with friends (SIM_ROUND_ID),
 * so the REAL live round screen shows two-across scoring, red Card holes and the Submit rule. The pretend partner's own
 * scores are filled in; their copy of mine follows what I enter — exactly, or one hole off (`partnerOffHole`).
 */
type Reply = { status: number; text: string };
type SimShared = { round: SharedRound; me: string; partnerOffHole: number | null };
let sim: { saveFails: boolean } | null = null;
let shared: SimShared | null = null;

export const SIM_ROUND_ID = "sim-round";
export function startMockScoring(options: { saveFails: boolean }): void { sim = { ...options }; }
export function stopMockScoring(): void { sim = null; shared = null; }
/** The Play simulator's pretend round with friends (null = none). `me` = my profile id in it. */
export function startMockSharedRound(round: SharedRound | null, me: string, partnerOffHole: number | null): void {
  shared = round ? { round: structuredClone(round), me, partnerOffHole } : null;
}
/** SIM → Partner's copy: Matches (null) or one hole off. Re-copies what I've entered so far. */
export function setMockPartnerOff(hole: number | null): void {
  if (!shared) return;
  shared.partnerOffHole = hole;
  for (const h of shared.round.holes.filter((x) => x.profileId === shared!.me && x.strokes !== null)) copyMine(h.hole, h.strokes);
}

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });
const SIM_ME = "simulator-me";

/** The pretend partner writes down my score (or one more on the "off" hole). */
function copyMine(hole: number, strokes: number | null) {
  if (!shared) return;
  const partner = attestPartner(shared.round.setup, shared.me);
  if (!partner) return;
  const list = shared.round.attestHoles ??= [];
  const value = strokes === null ? null : strokes + (hole === shared.partnerOffHole ? 1 : 0);
  const at = list.findIndex((a) => a.attesterId === partner && a.playerId === shared!.me && a.hole === hole);
  if (at >= 0) list[at] = { ...list[at], strokes: value }; else list.push({ attesterId: partner, playerId: shared.me, hole, strokes: value });
}

function sharedReply(method: string, body: unknown): Reply {
  const s = shared!;
  if (method === "GET") return json(200, { ok: true, round: s.round, me: s.me, inviteCode: null, photos: {} });
  const b = (body ?? {}) as { action?: string; player?: string; hole?: number; strokes?: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null };
  const hole = typeof b.hole === "number" ? b.hole : 0;
  const upsert = (part: Partial<SharedRound["holes"][number]>) => {
    const at = s.round.holes.findIndex((h) => h.profileId === s.me && h.hole === hole);
    if (at >= 0) s.round.holes[at] = { ...s.round.holes[at], ...part }; else s.round.holes.push({ profileId: s.me, hole, strokes: null, ...part });
  };
  switch (b.action) {
    case "strokes": upsert({ strokes: b.strokes ?? null }); copyMine(hole, b.strokes ?? null); break;
    case "stats": upsert({ putts: b.putts ?? null, fairway: b.fairway ?? null, green: b.green ?? null }); break;
    case "attest": {
      const list = s.round.attestHoles ??= [];
      const at = list.findIndex((a) => a.attesterId === s.me && a.playerId === b.player && a.hole === hole);
      if (at >= 0) list[at] = { ...list[at], strokes: b.strokes ?? null }; else list.push({ attesterId: s.me, playerId: b.player ?? "", hole, strokes: b.strokes ?? null });
      break;
    }
    case "end": case "finish": s.round.status = "ended"; break;
    default: break; // picks, invites, setup changes…: accepted, nothing to keep
  }
  return json(200, { ok: true });
}

/** The pretend server's answer for this call, or null when it isn't one it handles (or no simulator is open). */
export function mockScoringReply(path: string, method: string, body: unknown): Reply | null {
  if (!sim) return null;
  const route = path.split("?")[0];
  if (shared && route === `/api/rounds/shared/${SIM_ROUND_ID}`) return sharedReply(method, body);
  if (method !== "POST") return null;
  if (route !== "/api/rounds/import" && route !== "/api/rounds/personal") return null;
  if (sim.saveFails) return json(500, { ok: false, code: "failed", error: "Couldn't save the round. Try again. (Simulator: Save = Fails)" });
  const today = new Date().toLocaleDateString("en-CA");
  try {
    if (route === "/api/rounds/import") {
      const round = importedRound(SIM_ME, body as ImportRoundInput, today);
      return json(201, { ok: true, round: { ...round, id: `sim-import-${Date.now()}` } });
    }
    const { setup, card, startedAt } = body as { setup: PersonalRoundSetup; card: ScoredCard; startedAt: string };
    // The pretend round with friends: the same attest rule as the real server (lib/platform/playAttest.ts).
    if (shared && startedAt === SIM_ROUND_ID) {
      const check = attestCheck(shared.round, shared.me, card.strokes);
      const partnerName = shared.round.players.find((p) => p.profileId === check?.partner)?.name ?? "your partner";
      const problem = attestProblem(check, partnerName);
      if (problem) return json(409, { ok: false, code: "attest_mismatch", error: problem, message: problem });
      shared.round.players = shared.round.players.map((p) => (p.profileId === shared!.me ? { ...p, submittedAt: new Date().toISOString() } : p));
    }
    const round = personalRound(SIM_ME, setup, card, startedAt);
    return json(200, { ok: true, round: { ...round, id: `sim-play-${Date.now()}` }, members: [] });
  } catch (error) {
    return json(400, { ok: false, code: "bad_round", error: error instanceof Error ? error.message : "Bad round." });
  }
}
