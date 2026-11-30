import "server-only";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { listMyLeagues } from "@/lib/platform/leaguesServer";
import { leagueSection, type MyLeague } from "@/lib/platform/leagues";
import type { Part } from "./playerGolf";

/**
 * Website dashboard → Leagues and → Account settings (owner 2026-11-30): read on the server for the signed-in golfer
 * only. Leagues = the app's own Leagues list (list_my_leagues). `sample` (local dev server only) = made-up data.
 */
export interface WebsiteLeagues { displayName: string; leagues: Part<(MyLeague & { section: "Live" | "Upcoming" | "Past" })[]> }
export interface WebsiteAccount { displayName: string; username: string; email: string }

const dev = (sample: boolean) => sample && process.env.NODE_ENV === "development";
const today = () => new Date().toISOString().slice(0, 10);

export async function loadWebsiteLeagues(sample = false): Promise<WebsiteLeagues | "signed-out" | "unfinished"> {
  if (dev(sample)) return { displayName: "Sample Golfer", leagues: { connected: true, value: [
    { id: "l1", name: "Thursday Night League", status: "live", date: today(), course: "Pinehurst No. 4", playerCount: 12, section: "Live" },
    { id: "l2", name: "Sunday Scramble", status: "ended", date: "2026-10-12", course: "Tobacco Road", playerCount: 8, section: "Past" },
  ] } };
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return "signed-out";
  if (current.status !== "ok") return "unfinished";
  const result = await listMyLeagues(current.profile.profileId).catch(() => null);
  if (!result?.ok) return { displayName: current.profile.displayName, leagues: { connected: false } };
  const order = { Live: 0, Upcoming: 1, Past: 2 } as const;
  const leagues = (Array.isArray(result.value) ? result.value : [])
    .map((league) => ({ ...league, section: leagueSection(league, today()) }))
    .sort((a, b) => order[a.section] - order[b.section] || (a.section === "Past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  return { displayName: current.profile.displayName, leagues: { connected: true, value: leagues } };
}

export async function loadWebsiteAccount(sample = false): Promise<WebsiteAccount | "signed-out" | "unfinished"> {
  if (dev(sample)) return { displayName: "Sample Golfer", username: "samplegolfer", email: "sample@example.com" };
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return "signed-out";
  if (current.status !== "ok") return "unfinished";
  return { displayName: current.profile.displayName, username: current.profile.username, email: current.profile.email };
}
