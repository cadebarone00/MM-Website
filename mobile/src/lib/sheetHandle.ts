/** A handle tap closes; a downward pull closes when far or fast enough. */
export function sheetHandleAction(dx: number, dy: number, vy: number, height: number): "dismiss" | "restore" {
  if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return "dismiss";
  return dy > Math.min(140, height * 0.25) || (dy > 0 && vy > 0.8) ? "dismiss" : "restore";
}
