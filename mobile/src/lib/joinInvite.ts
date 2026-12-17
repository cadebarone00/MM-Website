import { router } from "expo-router";
import type { SFSymbol } from "expo-symbols";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { tripDateRange } from "@/lib/platform/golfTripCreate";
import type { CodeTournamentLookup } from "@/lib/platform/codeTournaments";
import type { LeagueLookup } from "@/lib/platform/leagues";
import type { JoinPlayer as ServerJoinPlayer } from "@/lib/platform/joinPlayers";
import type { DestinationSnapshot } from "@/lib/platform/destinations";
import type { JoinDestination } from "~/components/join/DestinationSnapshot.tsx";
import type { JoinInvite, JoinPlayer } from "~/components/join/JoinInvitePage.tsx";
import { dayLabel } from "~/lib/leaguesUi.ts";

/**
 * The event box on every Join page (spec "Join pages", owner 2026-12-16), from what each kind's lookup sends back.
 * No "·" between facts (owner rule 2026-12-16): each fact is its own line or chip.
 */
const organized = (name: string | null | undefined, fallback: string) => (name ? `Organized by ${name}` : fallback);
const roundsChip = (n: number) => `${n} ${n === 1 ? "round" : "rounds"}`;

export function tripJoinInvite(t: { tripName: string; organizerName: string | null; startDate: string | null; endDate: string | null; destination: string | null }): JoinInvite {
  const dates = t.startDate && t.endDate ? tripDateRange(t.startDate, t.endDate) : null;
  return {
    title: t.tripName, subtitle: organized(t.organizerName, "Golf Trip"),
    lines: [
      ...(dates ? [{ icon: "calendar" as SFSymbol, text: dates }] : []),
      ...(t.destination ? [{ icon: "mappin.and.ellipse" as SFSymbol, text: t.destination }] : []),
    ],
  };
}

export function tourneyJoinInvite(t: CodeTournamentLookup): JoinInvite {
  const first = t.rounds[0];
  const courses = [...new Set(t.rounds.map((r) => courseDisplayName(r.course)).filter(Boolean))];
  return {
    title: t.name, subtitle: organized(t.organizerName, "Tourney"),
    lines: [
      ...(first?.date ? [{ icon: "calendar" as SFSymbol, text: dayLabel(first.date) }] : []),
      ...(courses.length ? [{ icon: "mappin.and.ellipse" as SFSymbol, text: courses.length === 1 ? courses[0] : `${courses[0]} and ${courses.length - 1} more` }] : []),
    ],
    chips: [t.scoring, ...(t.rounds.length ? [roundsChip(t.rounds.length)] : [])],
  };
}

export function leagueJoinInvite(l: LeagueLookup): JoinInvite {
  return {
    title: l.name, subtitle: organized(l.organizerName, "League"),
    lines: [
      ...(l.date ? [{ icon: "calendar" as SFSymbol, text: dayLabel(l.date) }] : []),
      ...(l.course ? [{ icon: "mappin.and.ellipse" as SFSymbol, text: courseDisplayName(l.course) }] : []),
    ],
    chips: [l.scoring],
  };
}

/** The server's player list → the page's. */
export const joinPagePlayers = (players: ServerJoinPlayer[]): JoinPlayer[] => players.map((p) => ({ id: p.id, name: p.name, photo: p.photo, organizer: p.organizer, username: p.username }));

/** A handicap typed on a Join page: blank = none; otherwise −10 to 54. */
export function typedHandicap(text: string): { ok: true; value: number | null } | { ok: false } {
  if (!text.trim()) return { ok: true, value: null };
  const n = Number(text.trim());
  return Number.isFinite(n) && n >= -10 && n <= 54 ? { ok: true, value: n } : { ok: false };
}

/** Tapping someone in Who's In: their profile (nothing for a player with no profile). */
export function openJoinPlayer(player: JoinPlayer) {
  if (player.username) router.push({ pathname: "/profile/[username]", params: { username: player.username } });
}

/** The golf place snapshot for a trip's Join page (spec "Destination snapshots", owner 2026-12-17); short course names. */
export function joinDestination(d: DestinationSnapshot | null | undefined): JoinDestination | null {
  if (!d || !d.courses.length) return null;
  return { name: d.name, short: d.short, photo: d.photoUrl ? { uri: d.photoUrl } : null, credit: d.credit, courses: d.courses.map((c) => courseDisplayName(c) || c) };
}

/** Check it out → the Destination page. */
export function openDestination(slug: string) {
  router.push({ pathname: "/destinations/[slug]", params: { slug } });
}
