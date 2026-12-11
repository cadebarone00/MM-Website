import { toParLabel } from "@/lib/platform/liveRounds";

/** A compact round status; tee time is shown when an upcoming source provides one. */
export function compactRoundStatus(input: { teeTime?: string | null; status: "live" | "final"; thru: number; toPar: number; total: number | null; hasPar: boolean }): string {
  if (input.teeTime) return input.teeTime;
  if (input.status === "live") return `${toParLabel(input.toPar)} Thru ${input.thru}`;
  if (input.total === null) return "Final";
  return input.hasPar ? `${input.total} (${toParLabel(input.toPar)})` : String(input.total);
}
