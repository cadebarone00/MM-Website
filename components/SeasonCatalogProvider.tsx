"use client";
import { createContext, useContext } from "react";
import type { CatalogScope } from "@/lib/website/settings";
import { nextTournament, pastTournaments, latestCompleted, isPastLeaderboardSwitchover } from "@/lib/data";
import type { Tournament, UpcomingTournament } from "@/lib/data/types";
export type SeasonCatalogData = { section?: CatalogScope; selectedYear?: number | null; nextTournament: UpcomingTournament; pastTournaments: Tournament[]; latestCompleted: Tournament; scheduled: boolean; leaderboardOpen: boolean };
const Context=createContext<SeasonCatalogData>({nextTournament,pastTournaments,latestCompleted,scheduled:false,leaderboardOpen:isPastLeaderboardSwitchover()});
/**
 * The season data under the website's pages. The old Maroon season site is retired (owner 2026-12-24,
 * docs/supabase-cleanup-plan-2026-12-24.md), so it no longer asks /api/season-catalog every 10 seconds on every page:
 * it keeps the season it was given.
 */
export function SeasonCatalogProvider({ initial, children }: { initial: SeasonCatalogData; children: React.ReactNode; section?: CatalogScope }) {
  return <Context.Provider value={initial}>{children}</Context.Provider>;
}
export function useSeasonCatalog(){
  const data=useContext(Context);
  const status=(now=new Date())=>{const start=Date.parse(data.nextTournament.liveAt),end=Date.parse(data.nextTournament.endDate+"T23:59:59");return now.getTime()<start||!Number.isFinite(start)?"upcoming":now.getTime()>end?"completed":"live";};
  return {...data,getNextTournamentStatus:status,isLiveNow:()=>status()==="live",isPastLeaderboardSwitchover:()=>data.leaderboardOpen};
}
