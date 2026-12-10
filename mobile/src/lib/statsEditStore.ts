import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";

/**
 * The round I tapped Unlock stats on (owner 2026-12-10), handed from my saved round page to the Edit Stats page.
 * In memory only: if the app restarts on that page, it just goes back.
 */
let held: ProfileHistoryRound | null = null;
export const holdRoundForStats = (round: ProfileHistoryRound) => { held = round; };
export const takeRoundForStats = (): ProfileHistoryRound | null => { const round = held; held = null; return round; };
