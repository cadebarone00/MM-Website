/**
 * Send a round in the app, the paper plane (docs/superpowers/specs/2026-12-24-send-round-in-app-design.md, owner
 * 2026-12-24): who it can go to, the round card it becomes in Messages, and the toast after sending. Shared by the
 * server and the app.
 */
export const SEND_MAX = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The round as a card in a chat: a snapshot taken when it was sent. */
export type DmRoundCard = {
  key: string;
  player: { id: string; name: string; username: string | null; photoUrl: string | null };
  course: string; total: number | null; toPar: number | null; thru: number; status: "live" | "final";
};

/** Real profile ids, each once, never me, 1 to 20 people. Anything else: null (a bad request). */
export function parseRecipients(value: unknown, me: string): string[] | null {
  if (!Array.isArray(value) || value.length > SEND_MAX * 2) return null;
  if (!value.every((v) => typeof v === "string" && UUID.test(v))) return null;
  const ids = [...new Set((value as string[]).map((v) => v.toLowerCase()))].filter((v) => v !== me.toLowerCase());
  return ids.length >= 1 && ids.length <= SEND_MAX ? ids : null;
}

type LiveInput = { course: string; status: "live" | "final"; holes: { strokes: number | null; par: number | null }[] };
type SavedInput = { course_name: string; total: number; holes: { par?: number | null }[] };

/** The card's numbers: the live round if there is one (played holes only), else the saved round (final). */
export function roundCardFrom(input: { key: string; player: DmRoundCard["player"]; live: LiveInput | null; saved: SavedInput | null }): DmRoundCard | null {
  const { key, player, live, saved } = input;
  if (live) {
    const played = live.holes.filter((h) => typeof h.strokes === "number");
    const total = played.length ? played.reduce((t, h) => t + (h.strokes ?? 0), 0) : null;
    const parsKnown = played.length > 0 && played.every((h) => typeof h.par === "number");
    const toPar = total !== null && parsKnown ? total - played.reduce((t, h) => t + (h.par ?? 0), 0) : null;
    return { key, player, course: live.course, total, toPar, thru: played.length, status: live.status };
  }
  if (saved) {
    const pars = saved.holes.map((h) => h.par);
    const parsKnown = pars.length > 0 && pars.every((p) => typeof p === "number");
    const toPar = parsKnown ? saved.total - pars.reduce<number>((t, p) => t + (p ?? 0), 0) : null;
    return { key, player, course: saved.course_name, total: saved.total, toPar, thru: pars.length || 18, status: "final" };
  }
  return null;
}

export function sentToast(sent: number, leftOut: number): string {
  if (sent === 0) return "They can't see this round.";
  const head = sent === 1 && leftOut === 0 ? "Sent" : `Sent to ${sent}`;
  return leftOut ? `${head}. ${leftOut} couldn't see this round.` : head;
}
