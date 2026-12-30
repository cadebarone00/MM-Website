import { validStartHole, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import { SCORE_TYPE_LABELS } from "@/lib/platform/playerRounds";
import { gameDef } from "@/lib/platform/roundGames";
import type { StartRoundData, StartRoundKind, StartRoundPlayer } from "~/components/round/StartRoundPage.tsx";

/**
 * What the Start Round page shows (project_specs.md "Start Round page", owner 2026-12-07). `playStartRoundData` fills it
 * in for a Play round from its setup; `sampleStartRoundData` makes made-up Trip / Tourney / League / Play versions for the
 * Building blocks sample. Pure functions, so they're tested without a phone.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-07" → "Dec 7, 2026" (the date as typed, no time zone shifting). */
export function dayWords(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : day;
}
/** The Start Round page's hello (owner 2026-12-08): 12:00am–11:59am "Good Morning", 12:00pm–11:59pm "Good Afternoon". */
export const greeting = (now: Date) => (now.getHours() < 12 ? "Good Morning" : "Good Afternoon");
export const firstNameOf = (name?: string | null) => (name?.trim().split(/\s+/)[0] || "there");
const holesWords = (holes: PersonalRoundSetup["holes"]) => (holes === "18" ? "18 Holes" : holes === "front" ? "Front 9" : "Back 9");
/** Where this player tees off: hole 10 on a back nine; an 18-hole round's own start hole (1, 10 or a Shotgun hole); otherwise hole 1. */
const startHole = (setup: Pick<PersonalRoundSetup, "holes" | "startHole">) =>
  setup.holes === "back" ? "10" : setup.holes === "18" && validStartHole(setup.startHole) ? String(setup.startHole) : "1";

/**
 * A Play round's Start Round page. `me` / `partner` = who's holding the phone and (attesting on) the player they mark.
 * `host` = who started the round (missing = me, when me.host). `photos` = profile photos by id.
 * A player's own tee comes from the setup's players list (tees per player), the host's from setup.tee.
 * The group under the snapshot (owner 2026-12-12): attesting = my card + who I'm marking; Scorekeeper = the host under a
 * Scorekeeper title, then everyone else with me on top; Individual = everyone else, then me at the bottom.
 */
export function playStartRoundData({ setup, me, partner, host, photos }: {
  setup: PersonalRoundSetup;
  me: { id: string; name: string; photo?: string | null; host: boolean };
  partner?: { id: string; name: string; photo?: string | null; host?: boolean } | null;
  host?: { id: string; name: string; photo?: string | null } | null;
  photos?: Record<string, string | null | undefined>;
}): StartRoundData {
  const teeFor = (id: string, host: boolean) => (host ? setup.tee : setup.players?.find((p) => p.profileId === id)?.tee ?? setup.tee);
  const myTee = teeFor(me.id, me.host);
  const yards = myTee ? setup.course.tees.find((t) => t.name === myTee.name)?.yards ?? null : null;
  const format = setup.game ? gameDef(setup.game.id).name : "Stroke Play";
  const chips = [format, holesWords(setup.holes), ...(setup.scoreType ? [SCORE_TYPE_LABELS[setup.scoreType]] : []), ...(partner ? ["Attesting"] : [])];
  const hole = startHole(setup);
  const card = (name: string, photo: string | null | undefined, line: string): StartRoundPlayer => ({ name, photo: photo ?? null, line, teeTime: "Now", hole });
  const teeLine = (id: string, host: boolean) => { const t = teeFor(id, host); return t ? `${t.name} tees` : ""; };
  // Everyone in the round besides me: the host first, then invited players, then guests (no app).
  const hostPerson = me.host ? null : host ?? null;
  const others: StartRoundPlayer[] = [
    ...(hostPerson ? [card(hostPerson.name, hostPerson.photo ?? photos?.[hostPerson.id], teeLine(hostPerson.id, true))] : []),
    ...(setup.players ?? []).filter((p) => p.profileId !== me.id && (!hostPerson || p.profileId !== hostPerson.id))
      .map((p) => card(p.name, p.profileId ? photos?.[p.profileId] : null, teeLine(p.profileId ?? "", false))),
    ...(setup.guests ?? []).map((g) => card(g.name, null, ["Guest", g.tee ? `${g.tee.name} tees` : setup.tee ? `${setup.tee.name} tees` : null].filter(Boolean).join(" · "))),
  ];
  const keeper = (setup.scoring ?? "keeper") === "keeper" && others.length > 0;
  const meCard = card(me.name, me.photo, [me.host ? "Host" : null, teeLine(me.id, me.host)].filter(Boolean).join(" · "));
  const group = partner ? null
    : keeper ? (me.host ? { scorekeeper: meCard, players: others } : { scorekeeper: others[0], players: [meCard, ...others.slice(1)] })
    : { scorekeeper: null, players: [...others, meCard] };
  return {
    firstName: firstNameOf(me.name),
    kind: "play",
    snapshot: {
      title: setup.course.name,
      subtitle: setup.course.place || null,
      lines: [{ icon: "calendar", text: dayWords(setup.datePlayed) }, { icon: "person.2.fill", text: `${1 + (setup.players?.length ?? 0) + (setup.guests?.length ?? 0)} playing` }],
      chips,
    },
    round: { type: "stroke", course: setup.course.name, place: setup.course.place || null, tee: myTee ? { name: myTee.name, yards, rating: myTee.rating, slope: myTee.slope } : null, holes: holesWords(setup.holes) },
    me: meCard,
    marking: partner ? card(partner.name, partner.photo, ["Your attest partner", teeLine(partner.id, !!partner.host)].filter(Boolean).join(" · ")) : null,
    group,
  };
}

/** Building blocks sample: every kind × stroke / match × attesting on / off, on made-up events. */
/** `round`: stroke play, or a 1 v 1 / 2 v 2 match (the match box is the same size either way). */
/** `scoring` (Play only, attesting off): Individual, I'm the Scorekeeper, or a friend is (I'm a player). */
export function sampleStartRoundData(kind: StartRoundKind, round: "stroke" | "1v1" | "2v2", attesting: boolean, scoring: "everyone" | "keeper" | "keeperOther" = "everyone"): StartRoundData {
  const match = round !== "stroke", two = round === "2v2";
  // The sample trip is The Maroon Masters (its Maroon team keeps maroon); everything else is the green app's dark green
  // (colors.raised, typed here so this sample stays free of app imports for its test).
  const teamColor = kind === "trip" ? "#500001" : "#174d39";
  const me: StartRoundPlayer = { name: "Cade Barone", line: kind === "play" ? "Host · Blue tees" : "Maroon · Blue tees", teeTime: kind === "play" ? "Now" : "8:30", hole: "1", color: teamColor };
  const marking: StartRoundPlayer = { name: "Cam Latto", line: kind === "play" ? "Your attest partner · Blue tees" : "White · Blue tees", teeTime: kind === "play" ? "Now" : "8:30", hole: "1" };
  const snapshot: StartRoundData["snapshot"] =
    kind === "play" ? { title: "Simulator Sample Links", subtitle: "Pretend City, TX", lines: [{ icon: "calendar", text: "Dec 7, 2026" }, { icon: "person.2.fill", text: "2 playing" }], chips: ["Stroke Play", "18 Holes", "Home"] }
    : kind === "trip" ? { title: "The Maroon Masters", subtitle: "Myrtle Beach, SC", lines: [{ icon: "calendar", text: "Apr 9 – 12, 2027" }, { icon: "mappin.and.ellipse", text: "Round 2 of 4" }], chips: ["Team", "4 Rounds"] }
    : kind === "tourney" ? { title: "Club Championship", subtitle: "Hosted by Eagle Pointe GC", lines: [{ icon: "mappin.and.ellipse", text: "Eagle Pointe Golf Club" }, { icon: "calendar", text: "Jun 23, 2027 · 8:30" }], chips: ["Stroke Play", "3 Rounds", "Individual"], band: "Championship Flight" }
    : { title: "Tuesday Night League", subtitle: "Hosted by Cedar Ridge", lines: [{ icon: "mappin.and.ellipse", text: "Cedar Ridge CC" }, { icon: "calendar", text: "Week 6 · Dec 8, 2026" }], chips: ["Match Play", "12 Weeks", "2 v 2"], band: "A Flight" };
  const roundBox: StartRoundData["round"] = match
    ? { type: "match", title: kind === "league" ? "Week 6 Match" : two ? "Best Ball Match" : "Singles Match", sides: [
      { name: kind === "trip" ? "Maroon" : "Side A", color: teamColor, players: two ? [{ name: "Cade Barone" }, { name: "Jack Morgan" }] : [{ name: "Cade Barone" }] },
      { name: kind === "trip" ? "White" : "Side B", color: "#f5f2ea", players: two ? [{ name: "Cam Latto" }, { name: "Will Hayes" }] : [{ name: "Cam Latto" }] }] }
    : { type: "stroke", course: kind === "trip" ? "Caledonia Golf & Fish Club" : "Simulator Sample Links", place: kind === "trip" ? "Pawleys Island, SC" : "Pretend City, TX",
      tee: { name: "Blue", yards: 6557, rating: 71.8, slope: 129 }, holes: "18 Holes", roundLabel: kind === "trip" ? "Round 2" : kind === "tourney" ? "Round 1" : null };
  // Play's group: four friends + me (5 is the most a Play round holds).
  const friend = (name: string, line: string): StartRoundPlayer => ({ name, line, teeTime: "Now", hole: "1" });
  const friends = [friend("Cam Latto", "Blue tees"), friend("Jack Morgan", "White tees"), friend("Will Hayes", "Blue tees"), friend("Sam Reed", "Guest · Blue tees")];
  const group = kind !== "play" || attesting ? null
    : scoring === "keeper" ? { scorekeeper: me, players: friends }
    : scoring === "keeperOther" ? { scorekeeper: { ...friends[0], line: "Host · Blue tees" }, players: [{ ...me, line: "Blue tees" }, ...friends.slice(1)] }
    : { scorekeeper: null, players: [...friends, me] };
  return { firstName: "Cade", kind, snapshot: attesting ? { ...snapshot, chips: [...snapshot.chips, "Attesting"] } : snapshot, round: roundBox, me, marking: attesting ? marking : null, group };
}

/** What the trip Round Setup's preview needs about the round being set up. */
export type TripRoundPreviewInput = {
  trip: { name: string; destination: string | null; startDate: string; endDate: string };
  roundNumber: number; roundCount: number; date: string | null; firstTee: string | null;
  course: string | null; place: string | null; tee: { name: string; yards?: number | null; rating?: number | null; slope?: number | null } | null;
  startHole: number; teamComp: string | null; individualComp: string | null; format: string | null; inComp: boolean;
};

/** "2027-04-22" + "2027-04-25" → "Apr 22 – 25, 2027" (different months: "Apr 29 – May 2, 2027"). */
export function tripDateRange(start: string, end: string): string {
  const s = /^(\d{4})-(\d{2})-(\d{2})/.exec(start), e = /^(\d{4})-(\d{2})-(\d{2})/.exec(end);
  if (!s || !e) return dayWords(start || end);
  if (start === end) return dayWords(start);
  const sm = MONTHS[Number(s[2]) - 1], em = MONTHS[Number(e[2]) - 1];
  if (s[1] !== e[1]) return `${dayWords(start)} – ${dayWords(end)}`;
  return sm === em ? `${sm} ${Number(s[3])} – ${Number(e[3])}, ${e[1]}` : `${sm} ${Number(s[3])} – ${em} ${Number(e[3])}, ${e[1]}`;
}

/** "08:30" → "8:30 AM". */
const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return Number.isFinite(h) && Number.isFinite(m) ? `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` : t; };

/**
 * The trip Round Setup's Round Preview (project_specs.md "Trip Round Setup = Play's new setup, with a Round Preview",
 * owner 2026-12-16): the Start Round page a player will see for this trip round, from what the organizer has set so far.
 * The player is a stand-in ("Player"): who plays which group isn't known while setting up.
 */
export function tripRoundPreviewData(r: TripRoundPreviewInput): StartRoundData {
  const teamOn = !!r.teamComp && r.inComp;
  const chips = [teamOn && r.individualComp ? "Team + Individual" : teamOn ? "Team" : r.individualComp ? "Individual" : null,
    teamOn && r.format ? r.format : null, `${r.roundCount} Round${r.roundCount === 1 ? "" : "s"}`].filter((c): c is string => !!c);
  const teeName = r.tee?.name ? `${r.tee.name} tees` : null;
  return {
    firstName: "there", kind: "trip",
    snapshot: { title: r.trip.name || "Your trip", subtitle: r.trip.destination, chips,
      lines: [{ icon: "calendar", text: tripDateRange(r.trip.startDate, r.trip.endDate) }, { icon: "mappin.and.ellipse", text: `Round ${r.roundNumber} of ${r.roundCount}` }] },
    round: { type: "stroke", course: r.course || "Course TBD", place: r.place, tee: r.tee, holes: "18 Holes", roundLabel: `Round ${r.roundNumber}` },
    me: { name: "Player", line: [teamOn ? "Your team" : null, teeName].filter(Boolean).join(" · ") || null,
      teeTime: r.firstTee ? clock(r.firstTee) : "TBD", hole: String(r.startHole) },
    marking: null, group: null,
  };
}
