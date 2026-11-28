import type { ProfileHistoryRound } from "./profileTypes.ts";

/** Only the latest eligible round played on the previous local calendar day gets a recap. */
export function yesterdayRound(rounds: ProfileHistoryRound[], now: Date): ProfileHistoryRound | undefined {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const day = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
  return rounds.find((round) => round.datePlayed.slice(0, 10) === day && round.source !== "history" && round.source !== "legacy");
}
