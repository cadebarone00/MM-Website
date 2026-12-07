import { importedRound, type ImportRoundInput } from "@/lib/platform/importRound";
import { personalRound, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import type { ScoredCard } from "@/lib/platform/playerRounds";

/**
 * Scoring simulators (project_specs.md "Scoring simulators: Import Round + Play", 2026-12-06): a pretend server INSIDE
 * the app for saving a round. While the Import Round or Play simulator is open, the save calls are answered here with the
 * same rules the real server uses (importedRound / personalRound), so the real final card shows and nothing is saved.
 * "Save = Fails" answers with the real server's error instead. Every other call still goes to the real server.
 */
type Reply = { status: number; text: string };
let sim: { saveFails: boolean } | null = null;

export function startMockScoring(options: { saveFails: boolean }): void { sim = { ...options }; }
export function stopMockScoring(): void { sim = null; }

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });
const SIM_ME = "simulator-me";

/** The pretend server's answer for this call, or null when it isn't a scoring save (or no simulator is open). */
export function mockScoringReply(path: string, method: string, body: unknown): Reply | null {
  if (!sim || method !== "POST") return null;
  const route = path.split("?")[0];
  if (route !== "/api/rounds/import" && route !== "/api/rounds/personal") return null;
  if (sim.saveFails) return json(500, { ok: false, code: "failed", error: "Couldn't save the round. Try again. (Simulator: Save = Fails)" });
  const today = new Date().toLocaleDateString("en-CA");
  try {
    if (route === "/api/rounds/import") {
      const round = importedRound(SIM_ME, body as ImportRoundInput, today);
      return json(201, { ok: true, round: { ...round, id: `sim-import-${Date.now()}` } });
    }
    const { setup, card, startedAt } = body as { setup: PersonalRoundSetup; card: ScoredCard; startedAt: string };
    const round = personalRound(SIM_ME, setup, card, startedAt);
    return json(200, { ok: true, round: { ...round, id: `sim-play-${Date.now()}` }, members: [] });
  } catch (error) {
    return json(400, { ok: false, code: "bad_round", error: error instanceof Error ? error.message : "Bad round." });
  }
}
