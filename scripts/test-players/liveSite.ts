/**
 * Full-trip rehearsal, Place 2 (project_specs.md "Full-trip rehearsal", owner 2026-12-31): the live site.
 * Makes 12 real tester accounts and lets full-trip.ts run the same script against https://www.balatagolfapp.com.
 * Everything it changes directly in the database is limited to the testers it made and the one test trip they created:
 * every such change first checks the trip is named "ZZ Rehearsal (test)" and was created by one of this run's testers.
 * The real Maroon Masters trip is never read here and never written anywhere.
 *
 * The testers' logins and the trip's id are kept in scripts/test-players/rehearsal.local.json (this computer only,
 * never in GitHub) so `full-trip.ts --live --cleanup` can remove them afterwards.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Env } from "./full-trip";

export const TEST_TRIP_NAME = "ZZ Rehearsal (test)";
const FILE = join(process.cwd(), "scripts/test-players/rehearsal.local.json");
export type LiveAccount = { n: number; email: string; password: string; userId: string };
export type LiveState = { accounts: LiveAccount[]; tripId: string | null; startedAt: string };

export const readLiveState = (): LiveState | null => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) as LiveState : null);
const writeLiveState = (state: LiveState) => writeFileSync(FILE, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
export const rememberLiveTrip = (tripId: string) => { const state = readLiveState(); if (state) writeLiveState({ ...state, tripId }); };
export const forgetLiveState = (state: LiveState) => writeLiveState(state);

const pad = (n: number) => String(n).padStart(2, "0");

/** The live site and database, loaded only when a live run is asked for (so a practice run never holds the real keys). */
export async function liveEnv(): Promise<Env & { state: LiveState; admin: typeof import("./common").admin; signIn: typeof import("./common").signIn; site: string }> {
  const common = await import("./common");
  common.needEnv();
  const { admin, signIn, SITE } = common;
  if (!/^https:\/\/(www\.)?balatagolfapp\.com$/.test(SITE)) throw new Error(`The live run only goes to balatagolfapp.com (TEST_PLAYERS_SITE is ${SITE}).`);
  const state: LiveState = readLiveState() ?? { accounts: [], tripId: null, startedAt: new Date().toISOString() };
  const stamp = Date.now().toString(36);
  const account = (userId: string) => state.accounts.find((a) => a.userId === userId)!;
  const asTestAccount = (a: LiveAccount) => ({ number: a.n, email: a.email, password: a.password, username: "", name: `Tester ${a.n}`, handicap: 0, userId: a.userId });

  /** The test trip, checked: its name and that one of this run's testers created it. Anything else is refused. */
  async function testTrip(tripId: string) {
    const found = await admin<{ id: string; name: string; created_by: string; start_date: string; end_date: string }[]>(`/rest/v1/golf_trips?select=id,name,created_by,start_date,end_date&id=eq.${tripId}`);
    const trip = found.body?.[0];
    if (!trip || trip.name !== TEST_TRIP_NAME || !state.accounts.some((a) => a.userId === trip.created_by)) throw new Error("Refusing: that is not this rehearsal's test trip.");
    return trip;
  }
  const minusOne = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  const patch = async (path: string, body: unknown) => { const r = await admin(path, { method: "PATCH", body }); if (r.status >= 300) throw new Error(`${path.split("?")[0]}: ${r.status} ${JSON.stringify(r.body)}`); };

  return {
    kind: "live", site: SITE, state, admin, signIn,
    async newLogin(n) {
      const email = `tester${pad(n)}.${stamp}@test-players.balatagolfapp.com`, password = randomBytes(18).toString("base64url");
      // Made already confirmed, so no email goes to a made-up address (the same way the existing test players are made).
      const made = await admin<{ id?: string; msg?: string; message?: string }>("/auth/v1/admin/users", { method: "POST",
        body: { email, password, email_confirm: true, user_metadata: { balata_test_player: true, rehearsal: true } } });
      if (made.status >= 300 || !made.body?.id) throw new Error(`Couldn't make ${email}: ${made.body?.msg ?? made.body?.message ?? made.status}`);
      const saved: LiveAccount = { n, email, password, userId: made.body.id };
      state.accounts.push(saved);
      writeLiveState(state); // saved straight away, so a later failure never loses a login
      return { userId: saved.userId, email, token: () => signIn(asTestAccount(saved)) };
    },
    async beforeFinish(userId) {
      // Finishing sign-up sends the welcome email unless it is marked as already sent (app/api/account/finish).
      account(userId);
      await patch(`/rest/v1/profiles?id=eq.${userId}`, { welcome_email_sent_at: new Date().toISOString() });
    },
    async nextDay(tripId) {
      try {
        const trip = await testTrip(tripId);
        const rounds = await admin<{ id: string; play_date: string }[]>(`/rest/v1/golf_trip_rounds?select=id,play_date&golf_trip_id=eq.${tripId}`);
        for (const round of rounds.body ?? []) await patch(`/rest/v1/golf_trip_rounds?id=eq.${round.id}`, { play_date: minusOne(round.play_date) });
        await patch(`/rest/v1/golf_trips?id=eq.${tripId}`, { start_date: minusOne(trip.start_date), end_date: minusOne(trip.end_date) });
        const setup = await admin<{ basis: { startDate?: string; endDate?: string } }[]>(`/rest/v1/golf_trip_setup?select=basis&golf_trip_id=eq.${tripId}`);
        const basis = setup.body?.[0]?.basis;
        if (basis?.startDate && basis?.endDate) await patch(`/rest/v1/golf_trip_setup?golf_trip_id=eq.${tripId}`, { basis: { ...basis, startDate: minusOne(basis.startDate), endDate: minusOne(basis.endDate) } });
        return null;
      } catch (error) { return error instanceof Error ? error.message : String(error); }
    },
    async leftovers(tripId) {
      // How many rows a table still has for the test trip (a count only; nothing is read or changed).
      const count = async (path: string) => {
        const res = await fetch(`${common.SUPABASE_URL}/rest/v1/${path}`, { method: "HEAD", headers: { apikey: common.SERVICE_KEY, Authorization: `Bearer ${common.SERVICE_KEY}`, Prefer: "count=exact" } });
        const total = /\/(\d+)$/.exec(res.headers.get("content-range") ?? "")?.[1];
        return res.ok && total !== undefined ? Number(total) : -1;
      };
      const groups = await admin<{ id: string }[]>(`/rest/v1/scoring_groups?select=id&golf_trip_id=eq.${tripId}`);
      const groupIds = (groups.body ?? []).map((g) => g.id);
      return {
        "the trip": await count(`golf_trips?select=id&id=eq.${tripId}`),
        "its members": await count(`golf_trip_members?select=id&golf_trip_id=eq.${tripId}`),
        "its rounds": await count(`golf_trip_rounds?select=id&golf_trip_id=eq.${tripId}`),
        "its settings": await count(`golf_trip_setup?select=golf_trip_id&golf_trip_id=eq.${tripId}`),
        "playing groups": groupIds.length,
        "hole scores": groupIds.length ? await count(`hole_score_entries?select=group_id&group_id=in.(${groupIds.join(",")})`) : 0,
        "Predict wallets": await count(`golf_trip_predict_books?select=golf_trip_id&golf_trip_id=eq.${tripId}`),
        "Predict odds": await count(`golf_trip_predict_odds?select=golf_trip_id&golf_trip_id=eq.${tripId}`),
      };
    },
    async deleteAccount(userId) {
      // The app's own Delete Account: signed in as the tester, with their password typed again. Only this run's testers.
      const saved = account(userId);
      if (!saved) return "not one of this rehearsal's testers";
      try {
        const res = await fetch(`${SITE}/api/account/delete`, { method: "POST", headers: { Authorization: `Bearer ${await signIn(asTestAccount(saved), true)}`, "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: "DELETE", password: saved.password }) });
        const body = await res.json().catch(() => null) as { ok?: boolean; state?: string; error?: string } | null;
        if (!res.ok || !body?.ok) return `${res.status} ${body?.error ?? ""}`.trim();
        // Gone for good only once the login itself is deleted.
        const still = await admin(`/auth/v1/admin/users/${userId}`);
        if (still.status !== 404) return `the account is closed (state "${body.state ?? "?"}") but its login is still there`;
        state.accounts = state.accounts.filter((a) => a.userId !== userId);
        writeLiveState(state);
        return null;
      } catch (error) { return error instanceof Error ? error.message : String(error); }
    },
    async close() { return []; },
  };
}
