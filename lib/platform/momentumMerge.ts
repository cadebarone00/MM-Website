/**
 * The trip feed in a shared-ball round (owner 2027-01-02, docs/superpowers/specs/2027-01-02-six-fixes-design.md part 4).
 * Golf context: in Alternate Shot, Scramble and Chapman a side plays ONE ball, and its score is saved for every partner
 * (supabase/golf_trip_shared_ball.sql), so the database writes one feed line per partner for the same shot. This joins
 * them back into one line named for the pair ("Cade & Sam posted a score", "Cade & Sam: hole in one").
 * Only in rounds that were played with a shared ball. Two lines are the same shot when they are about the same hole of
 * the same group (a birdie run: also the same run), in the same round, written within a few seconds of each other.
 * Pure; the feed reader (app/api/golf-trips/[tripId]/momentum) gives it the rows, newest first.
 */
export type FeedRow = { id: string; kind: string; title: string; detail: string; round_number: number; created_at: string;
  cause: string | null; subject_name: string | null; result_label: string | null; source_key?: string | null; actor_id?: string | null };

const SAME_SHOT_MS = 10_000;
const POSTED = " posted a score";

/** What makes two partners' lines the same shot: the source key without the player ("ace:<group>:<hole>"), or, for a
 *  plain score line, its round + hole + strokes text. Null = never joined. */
function shotKey(row: FeedRow): string | null {
  const parts = (row.source_key ?? "").split(":");
  if ((parts[0] === "ace" || parts[0] === "birdie") && parts.length >= 4) return [parts[0], parts[1], ...parts.slice(3)].join(":");
  if (row.kind === "score" && parts[0] === "hole") return `score:${row.round_number}:${row.detail}`;
  return null;
}

const nameOf = (row: FeedRow) => row.cause ? row.subject_name ?? "A golfer" : row.title.endsWith(POSTED) ? row.title.slice(0, -POSTED.length) : null;

export function mergeSharedBall(rows: FeedRow[], ballRounds: ReadonlySet<number>): FeedRow[] {
  const out: FeedRow[] = [];
  const open = new Map<string, { row: FeedRow; names: string[]; at: number }>();
  for (const row of rows) {
    const key = ballRounds.has(row.round_number) ? shotKey(row) : null;
    const name = nameOf(row);
    const at = Date.parse(row.created_at);
    const seen = key ? open.get(key) : undefined;
    if (key && name && seen && Math.abs(seen.at - at) <= SAME_SHOT_MS) {
      if (!seen.names.includes(name)) seen.names.push(name);
      const joined = seen.names.join(" & ");
      if (seen.row.cause) seen.row.subject_name = joined; else seen.row.title = `${joined}${POSTED}`;
      continue;
    }
    const copy = { ...row };
    out.push(copy);
    if (key && name) open.set(key, { row: copy, names: [name], at });
  }
  return out;
}
