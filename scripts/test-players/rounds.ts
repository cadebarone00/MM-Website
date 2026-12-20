/**
 * Made-up past rounds for the test players, so Predict has form to work from (owner 2026-12-20):
 *   npx tsx scripts/test-players/rounds.ts            10 rounds for every test player who has none
 *   npx tsx scripts/test-players/rounds.ts --delete   takes their Test Course rounds away
 * Saved through the real Play route as each test player, on a made-up course so no real course's numbers change.
 */
import type { PersonalRoundSetup } from "../../lib/platform/personalRound";
import { admin, asPlayer, needEnv, readAccounts, type TestAccount } from "./common";
import { makeHole } from "./scores";

needEnv();
const ROUNDS = 10, COURSE = "Test Course", REF = "test-players-course";
const PAR = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const tee = { name: "White", rating: 72, slope: 113 };

async function kept(a: TestAccount) {
  const r = await admin<{ source_key: string }[]>(`/rest/v1/player_rounds?profile_id=eq.${a.userId}&select=source_key`);
  if (r.status !== 200 || !r.body) throw new Error(`${a.name}: couldn't read their rounds (${r.status})`);
  return r.body.map((x) => x.source_key);
}

async function add(a: TestAccount) {
  if ((await kept(a)).length) return `${a.name}: has rounds already`;
  const totals: number[] = [];
  for (let i = ROUNDS; i >= 1; i--) {
    // One a week, the newest a week ago.
    const at = new Date(Date.now() - i * 7 * 86_400_000), holes = PAR.map((par, h) => makeHole(h + 1, par, a.handicap));
    const setup: PersonalRoundSetup = { course: { ref: REF, name: COURSE, place: "", par: PAR, tees: [tee] }, tee, holes: "18", stats: true,
      statsTracked: { putts: true, fairways: true, greens: true, penalties: false }, countForHandicap: true, datePlayed: at.toISOString().slice(0, 10) };
    const card = { strokes: holes.map((h) => h.strokes), putts: holes.map((h) => h.putts), fairways: holes.map((h) => h.fairway), greens: holes.map((h) => h.green) };
    const r = await asPlayer<{ ok?: boolean; code?: string; message?: string }>(a, "/api/rounds/personal", { method: "POST", body: { setup, card, startedAt: at.toISOString() } });
    if (!r.body?.ok) return `${a.name}: stopped after ${totals.length} (${r.status} ${r.body?.message ?? r.body?.code ?? ""})`;
    totals.push(card.strokes.reduce((x, y) => x + y, 0));
  }
  return `${a.name} (handicap ${a.handicap}): ${totals.join(", ")}`;
}

async function remove(a: TestAccount) {
  const mine = await admin<{ source_key: string }[]>(`/rest/v1/player_rounds?profile_id=eq.${a.userId}&course_ref=eq.${REF}&select=source_key`);
  if (mine.status !== 200 || !mine.body) return `${a.name}: couldn't read their rounds (${mine.status} ${JSON.stringify(mine.body)})`;
  let gone = 0;
  for (const { source_key: id } of mine.body) if ((await asPlayer<{ ok?: boolean }>(a, "/api/app/rounds/mine", { method: "POST", body: { action: "delete", id } })).body?.ok) gone++;
  return `${a.name}: ${gone} of ${mine.body.length} removed`;
}

async function main() {
  const work = process.argv.includes("--delete") ? remove : add, list = readAccounts();
  for (let i = 0; i < list.length; i += 4) console.log((await Promise.all(list.slice(i, i + 4).map(work))).join("\n"));
}
void main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
