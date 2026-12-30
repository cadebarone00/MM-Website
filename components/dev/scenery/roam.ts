/**
 * Scout free roam (owner 2026-12-30): how far the view may go. Everything is in ground meters, [x east, y north].
 * The spot you look at stays close to the hole line; the eye stays over the hole's own land (courseHoles.ts keeps
 * 90 m either side, 60 m behind the tee and 40 m past the green), so nobody flies out over the empty ground around it.
 */
export type Spot = [number, number];
export const LOOK_SIDE = 75, EYE_SIDE = 90, BEHIND_TEE = 50, PAST_GREEN = 30;

/** The hole line carried on straight behind the tee and past the green. */
export function roamLine(line: Spot[], behind = BEHIND_TEE, past = PAST_GREEN): Spot[] {
  const tee = line[0], green = line[line.length - 1], len = Math.hypot(green[0] - tee[0], green[1] - tee[1]) || 1;
  const ux = (green[0] - tee[0]) / len, uy = (green[1] - tee[1]) / len;
  return [[tee[0] - ux * behind, tee[1] - uy * behind], ...line, [green[0] + ux * past, green[1] + uy * past]];
}

/** The mapped bends still ahead of `at`, then the green (owner 2026-12-30: the line plays the hole's shape). A bend closer than `skip` is behind you. */
export function pointsAhead(line: Spot[], at: Spot, skip = 25): Spot[] {
  let next = 1, least = Infinity;
  for (let i = 1; i < line.length; i++) {
    const on = nearest([line[i - 1], line[i]], at), away = Math.hypot(on[0] - at[0], on[1] - at[1]);
    if (away < least) { least = away; next = i; }
  }
  const green = line.length - 1;
  while (next < green && Math.hypot(line[next][0] - at[0], line[next][1] - at[1]) < skip) next++;
  return line.slice(next);
}

function nearest(line: Spot[], [x, y]: Spot): Spot {
  let best: Spot = line[0], least = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = dx * dx + dy * dy;
    const t = long ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long)) : 0, spot: Spot = [ax + dx * t, ay + dy * t];
    const away = Math.hypot(spot[0] - x, spot[1] - y);
    if (away < least) { least = away; best = spot; }
  }
  return best;
}

/** The spot itself when it is within `side` meters of the line, else the closest allowed spot. */
export function keepNear(line: Spot[], at: Spot, side: number): Spot {
  const on = nearest(line, at), away = Math.hypot(at[0] - on[0], at[1] - on[1]);
  return away <= side ? at : [on[0] + ((at[0] - on[0]) * side) / away, on[1] + ((at[1] - on[1]) * side) / away];
}

/** How much of the way from `look` out to `eye` stays over the hole's land (1 = all of it). `look` is already allowed. */
export function eyeShare(line: Spot[], look: Spot, eye: Spot, side = EYE_SIDE): number {
  const ok = (t: number) => {
    const at: Spot = [look[0] + (eye[0] - look[0]) * t, look[1] + (eye[1] - look[1]) * t], on = nearest(line, at);
    return Math.hypot(at[0] - on[0], at[1] - on[1]) <= side;
  };
  if (ok(1)) return 1;
  let low = 0, high = 1;
  for (let i = 0; i < 20; i++) { const mid = (low + high) / 2; if (ok(mid)) low = mid; else high = mid; }
  return low;
}
