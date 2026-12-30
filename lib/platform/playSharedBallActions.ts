import type { PlaySide } from "./playSharedBall.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";
import type { Result, setAttestStrokes, setGuestStrokes, setSharedStrokes, updateSharedRound } from "./sharedRoundsServer.ts";

/** Saving a side's one score in Play, and Hand Over (rules: playSharedBall.ts). `rounds` = sharedRoundsServer's saves (a pretend database in tests). */
type Saves = { setAttestStrokes: typeof setAttestStrokes; setGuestStrokes: typeof setGuestStrokes; setSharedStrokes: typeof setSharedStrokes; updateSharedRound: typeof updateSharedRound };
type SideScore = { hole: number; strokes: number | null } & ({ action: "strokes" | "attest"; player: string } | { action: "guestStrokes"; guest: string });

const refused = (message: string): Result<null> => ({ ok: false, code: "refused", message });

/** One side's score on a hole, saved for every player on the side; or (Attesting) my side's copy of the other side's. */
export async function saveSideScore(rounds: Saves, me: string, shared: SharedRound, sides: PlaySide[], body: SideScore): Promise<Result<null>> {
  const who = body.action === "guestStrokes" ? body.guest : body.player;
  const side = sides.find((s) => s.players.some((p) => p.id === who));
  if (!side) return refused("That player isn't in this round.");
  if (body.action === "attest") {
    const mine = sides.find((s) => s.editorId === me && s !== side);
    return mine ? rounds.setAttestStrokes(mine.id, shared.id, side.id, body.hole, body.strokes) : refused("Someone else is keeping your side's score now.");
  }
  if (side.editorId !== me) return refused("Someone else is keeping that side's score now.");
  // An older app shows a box per partner and saves par for the one nobody touched: only the side's own row counts.
  if (who !== side.rowId) return refused("This side shares one score. Update the app, or enter it under the first player on the side.");
  if (side.players.some((p) => p.submitted)) return refused("That card is already submitted.");
  const everyone = shared.setup.scoring === "everyone";
  // Partners first and the row the phone checks last, so a save that stops halfway is sent again.
  for (const p of [...side.players.filter((x) => x.id !== side.rowId), ...side.players.filter((x) => x.id === side.rowId)]) {
    if (everyone && !p.joined) continue; // not in the round yet; they get the side's card when it's submitted
    const saved = p.guest ? await rounds.setGuestStrokes(shared.host, shared.id, p.id, body.hole, body.strokes) : await rounds.setSharedStrokes(everyone ? p.id : me, shared.id, p.id, body.hole, body.strokes);
    if (!saved.ok) return saved;
  }
  return { ok: true, value: null };
}

/** Hand Over: a player on the side (or the host) picks which of them enters its score. Scores already in stay. */
export async function handOver(rounds: Pick<Saves, "updateSharedRound">, me: string, shared: SharedRound, sides: PlaySide[], sideId: unknown, to: unknown): Promise<Result<null>> {
  const side = sides.find((s) => s.id === sideId);
  if (!side || shared.status !== "live") return refused("That side isn't in this round.");
  if (shared.setup.scoring !== "everyone") return refused("The scorekeeper enters every score in this round.");
  if (me !== shared.host && !side.players.some((p) => p.id === me)) return refused("Only your side or the host can hand over the score.");
  if (!side.players.some((p) => p.id === to && !p.guest && p.joined)) return refused("Pick a player on that side who has joined the round.");
  if (side.players.some((p) => p.submitted)) return refused("That card is already submitted.");
  // Checked above, so it's saved as the host (only the host may change a round's setup).
  return rounds.updateSharedRound(shared.host, shared.id, { ...shared.setup, sideEditors: { ...shared.setup.sideEditors, [side.id]: to as string } }, false);
}
