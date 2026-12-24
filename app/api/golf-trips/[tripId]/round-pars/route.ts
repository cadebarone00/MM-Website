import { NextResponse } from "next/server";
import { isAppOrigin } from "@/lib/app/appCors";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { parsFromForm } from "@/lib/platform/tripRoundPars";
import { confirmRoundPars, fillRoundPars, loadRoundCoursePars, setGroupStartHole } from "@/lib/platform/tripRoundParsServer";
import { getTripRoundScoring } from "@/lib/platform/tripScoringServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * H5C Part 1 — Trip Settings → a round → Course Yardage → Round pars (organizer only).
 * GET ?round=N: the round's course + tee from Trip Settings with its pars (course library / GolfCourseAPI), the confirmed
 * snapshot, and the round's scoring groups with their starting holes.
 * POST { action: "confirm", round, pars, source } — "course" pars are loaded again here and must match exactly (so the
 * label is true); anything typed or edited is "manual". POST { action: "start-hole", round, groupId, startHole }.
 *
 * POST is refused unless it comes from this website (protects the cookie login from other sites) or from the iPhone /
 * Android app (lib/app/appCors.ts) carrying its own login as a Bearer token — the app never uses cookies, so another
 * site can't borrow its login. (Resolves the 2026-10-21 App Store blocker, project_specs.md "The Maroon as a real
 * iPhone app"; the app's screens are packaged in the app, it doesn't load the website.)
 */
const headers = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The organizer or a co-organizer (owner 2026-12-16: co-organizers run the Golf Schedule too). */
async function organizerTrip(tripId: string) {
  const view = await getGolfTrip(tripId);
  return view.status === "ok" && await canEditTripSetup(tripId, view.viewer) ? view : null;
}
const roundOf = (value: unknown, count: number) => (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= count ? value : null);

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const view = await organizerTrip(tripId);
  if (!view) return NextResponse.json({ error: "Trip not found." }, { status: 404, headers });
  const round = roundOf(Number(new URL(request.url).searchParams.get("round")), view.trip.rounds.length);
  if (!round) return NextResponse.json({ error: "Round not found." }, { status: 404, headers });
  // Owner rule 2026-12-24: the round's pars follow its course by themselves, so they are brought up to date before reading.
  await fillRoundPars(view.trip, [round]);
  const [course, scoring] = await Promise.all([loadRoundCoursePars(view.trip, round), getTripRoundScoring(view.viewer.profileId, tripId, round)]);
  const live = scoring && scoring !== "failed" ? scoring : null;
  return NextResponse.json({
    round, courseName: view.trip.rounds.find((r) => r.roundNumber === round)?.courseName ?? null, course,
    // undefined = golf_trip_round_pars.sql isn't installed yet: the page says so instead of offering a save that fails.
    installed: live ? live.pars !== undefined : false,
    snapshot: live?.pars ?? null,
    scored: live ? live.entries.length > 0 : false,
    groups: (live?.groups ?? []).map((g) => ({ id: g.id, groupNumber: g.groupNumber, startHole: g.startHole ?? 1, locked: g.lockedAt !== null, players: g.players.map((p) => p.displayName) })),
  }, { headers });
}

async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const origin = request.headers.get("origin");
  // The Expo app (React Native) sends no Origin header at all, only its Bearer login; the old Capacitor app sent an app
  // origin. Both are fine: a website can't attach someone's Bearer token. (Before 2026-11-30 a missing Origin was refused,
  // so every round setup's pars save from the Expo app failed with "Invalid origin.")
  const bearer = /^Bearer\s/i.test(request.headers.get("authorization") ?? "");
  const fromApp = bearer && (origin === null || isAppOrigin(origin));
  if (origin !== new URL(request.url).origin && !fromApp) return NextResponse.json({ error: "Invalid origin." }, { status: 403, headers });
  const { tripId } = await params;
  const view = await organizerTrip(tripId);
  if (!view) return NextResponse.json({ error: "Trip not found." }, { status: 404, headers });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const round = roundOf(body?.round, view.trip.rounds.length);
  if (!body || !round) return NextResponse.json({ error: "Round not found." }, { status: 404, headers });

  if (body.action === "start-hole") {
    const startHole = body.startHole;
    if (typeof body.groupId !== "string" || !UUID.test(body.groupId) || typeof startHole !== "number" || !Number.isInteger(startHole) || startHole < 1 || startHole > 18)
      return NextResponse.json({ error: "Choose a starting hole from 1 to 18." }, { status: 400, headers });
    const saved = await setGroupStartHole(view.viewer.profileId, tripId, body.groupId, startHole);
    if (saved === "failed") return NextResponse.json({ error: "Couldn't save the starting hole. Try again." }, { status: 503, headers });
    return saved ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ error: "That group has already started scoring." }, { status: 409, headers });
  }

  if (body.action !== "confirm" || (body.source !== "course" && body.source !== "manual") || !Array.isArray(body.pars))
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers });
  const form = parsFromForm(body.pars as (string | number | null)[]);
  if (!form.ok) return NextResponse.json({ error: form.error }, { status: 400, headers });
  const roundCourse = view.trip.rounds.find((r) => r.roundNumber === round)?.courseName ?? null;
  let meta = { ref: null as string | null, name: roundCourse, tee: null as string | null, rating: null as number | null, slope: null as number | null };
  if (body.source === "course") {
    const course = await loadRoundCoursePars(view.trip, round);
    if (course.status !== "ok") return NextResponse.json({ error: "This round's course scorecard isn't available. Enter the pars by hand." }, { status: 409, headers });
    if (course.pars.some((par, i) => par !== form.pars[i])) return NextResponse.json({ error: "The course scorecard changed. Reload the pars and check them again." }, { status: 409, headers });
    meta = { ref: course.ref, name: course.name, tee: course.tee, rating: course.rating, slope: course.slope };
  }
  const saved = await confirmRoundPars(view.viewer.profileId, tripId, round, form.pars, body.source, meta);
  if (saved === "failed") return NextResponse.json({ error: "Couldn't save the pars. Try again." }, { status: 503, headers });
  return saved ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ error: "Pars can't change after scoring starts." }, { status: 409, headers });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
