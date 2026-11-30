import { SAMPLE_TRIP_ID, type LiveTripPage } from "@/lib/dev/sampleTripPage";
import { setupPlan, validSetup } from "@/lib/platform/savedTripSetup";
import { validTripPars, type TripRoundPars } from "@/lib/platform/tripRoundPars";

/**
 * Trip simulator (project_specs.md "Trip simulator", 2026-11-30): a pretend server INSIDE the app for the made-up trip.
 * While the simulator is open, every call for SAMPLE_TRIP_ID is answered here from memory (lib/api.ts asks first), so the
 * real trip page works on it and nothing reaches the real database. Changes (Add Round, pars, Start round…) stay in
 * memory until the simulator resets. A call it doesn't know answers "Not in the simulator yet", never the real server.
 * Everything else (course search, profiles…) still goes to the real server.
 */
type Reply = { status: number; text: string };
type Store = { page: LiveTripPage; pars: Record<number, TripRoundPars> };
let store: Store | null = null;

export function startMockTrip(page: LiveTripPage): void {
  store = { page: structuredClone(page), pars: {} };
}
export function stopMockTrip(): void { store = null; }

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });
const notYet = (): Reply => json(501, { ok: false, error: "Not in the simulator yet.", code: "simulator", message: "Not in the simulator yet." });

/** The pretend server's answer for this call, or null when it isn't for the made-up trip (the real server answers). */
export function mockReply(path: string, method: string, body: unknown): Reply | null {
  const [route, query = ""] = path.split("?");
  const app = `/api/app/golf-trips/${SAMPLE_TRIP_ID}`, site = `/api/golf-trips/${SAMPLE_TRIP_ID}`;
  if (route !== app && !route.startsWith(`${site}`) && !route.startsWith(`${app}/`)) return null;
  if (!store) return json(404, { ok: false, error: "The simulator's trip is closed." });
  const s = store;
  const params = new URLSearchParams(query);

  if (route === app && method === "GET") {
    const view = params.get("view") ?? "page";
    if (view === "settings") return json(200, { ok: true, data: { status: "ok", savedTrip: s.page.savedTrip, viewer: s.page.viewer, setupSnapshot: s.page.setupSnapshot } });
    if (view === "flights") return json(200, { ok: true, data: { status: "ok", flights: [], available: true } });
    return json(200, { ok: true, data: s.page });
  }

  const sub = route.slice(site.length);
  if (sub === "/setup") {
    if (method === "GET") return json(200, { values: s.page.setupSnapshot.values, revision: s.page.setupSnapshot.revision });
    if (method === "PUT") {
      const input = body as { values?: Record<string, unknown>; revision?: number } | null;
      if (!input?.values || !validSetup(input.values)) return json(400, { error: "Invalid settings." });
      if (input.revision !== s.page.setupSnapshot.revision) return json(409, { error: "Settings changed on another device." });
      if (!s.page.viewer.isOrganizer) return json(403, { error: "Only the organizer can change trip setup." });
      try {
        const plan = setupPlan(s.page.savedTrip, s.page.setupSnapshot.basis, input.values);
        s.page = {
          ...s.page,
          savedTrip: { ...s.page.savedTrip, trip: { ...s.page.savedTrip.trip, start_date: plan.arrival, end_date: plan.departure, planned_rounds: plan.rounds.length },
            rounds: plan.rounds.map((r) => ({ roundNumber: r.roundNumber, dayNumber: r.dayNumber, playDate: r.playDate, courseName: r.courseName })) },
          setupSnapshot: { ...s.page.setupSnapshot, values: input.values, revision: s.page.setupSnapshot.revision + 1 },
        };
        return json(200, { ok: true, revision: s.page.setupSnapshot.revision });
      } catch (error) { return json(400, { error: error instanceof Error ? error.message : "Invalid settings." }); }
    }
  }

  if (sub === "/round-pars") {
    if (method === "GET") {
      const round = Number(params.get("round"));
      const today = s.page.scoring?.scoring.roundNumber === round ? s.page.scoring.scoring : null;
      return json(200, { round, courseName: s.page.savedTrip.rounds.find((r) => r.roundNumber === round)?.courseName ?? null, course: { status: "no-course" },
        installed: true, snapshot: s.pars[round] ?? today?.pars ?? null, scored: !!today?.entries.length, groups: [] });
    }
    const input = body as { action?: string; round?: number; pars?: number[]; source?: "course" | "manual" } | null;
    if (method === "POST" && input?.action === "confirm" && typeof input.round === "number" && validTripPars(input.pars)) {
      const pars: TripRoundPars = { pars: input.pars, source: input.source ?? "manual", courseRef: null, tee: null, lockedAt: null,
        courseName: s.page.savedTrip.rounds.find((r) => r.roundNumber === input.round)?.courseName ?? null, confirmedBy: "You (simulator)", confirmedAt: new Date().toISOString() };
      s.pars[input.round] = pars;
      if (s.page.scoring?.scoring.roundNumber === input.round) s.page = { ...s.page, scoring: { ...s.page.scoring, scoring: { ...s.page.scoring.scoring, pars } } };
      return json(200, { ok: true });
    }
    if (method === "POST" && input?.action === "start-hole") return json(200, { ok: true });
  }

  if (sub === "/scoring/start" && method === "POST" && s.page.scoring) {
    const input = body as { groupId?: string; all?: boolean } | null;
    const at = new Date().toISOString(), by = s.page.viewer.profileId;
    const groups = s.page.scoring.scoring.groups.map((g) => (input?.all || g.id === input?.groupId) && !g.startedAt ? { ...g, startedAt: at, startedBy: by } : g);
    s.page = { ...s.page, scoring: { ...s.page.scoring, scoring: { ...s.page.scoring.scoring, groups } } };
    const mine = groups.find((g) => g.id === input?.groupId);
    return json(200, input?.all ? { ok: true, started: groups.length } : { ok: true, startedAt: mine?.startedAt ?? at, startedBy: mine?.startedBy ?? by });
  }

  if (sub === "/scoring" && method === "GET") {
    const round = Number(params.get("round"));
    return s.page.scoring?.scoring.roundNumber === round ? json(200, { ok: true, scoring: s.page.scoring.scoring }) : json(404, { ok: false, error: "Round not found." });
  }
  if (sub === "/momentum" && method === "GET") return json(200, { events: [] });
  if (sub === "/places" && method === "GET") return json(200, { status: "ok", places: [], pending: [] });
  return notYet();
}
