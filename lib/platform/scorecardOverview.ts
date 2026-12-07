import { nineTotal } from "./roundBoard";
import { thruAndToPar } from "./roundScoring";

/** Only played-range entries contribute; blank holes stay blank rather than becoming par. */
export function scorecardOverview(strokes: (number | null)[], par: number[], range: [number, number]) {
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  return { ...thruAndToPar(strokes, par, range), total: nineTotal(holes, strokes), holes: holes.length };
}
