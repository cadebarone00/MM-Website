import type { RecMatch } from "./types.ts";

type Holes = NonNullable<RecMatch["holes"]>;

/** Who won each hole (lower score), in the order given; null when either side is missing a hole. */
export function matchHoles(a: (number | null)[], b: (number | null)[], numbers = a.map((_, i) => i + 1)): Holes | null {
  const out: Holes = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x === null || y === null || x === undefined || y === undefined) return null;
    out.push({ n: numbers[i], won: x < y ? 1 : x > y ? -1 : 0 });
  }
  return out.length ? out : null;
}

/** Where the match was over: the first hole where the lead was bigger than the holes left, or the last hole. */
export function clinchAt(holes: Holes): number {
  let lead = 0;
  for (let i = 0; i < holes.length; i++) { lead += holes[i].won; if (Math.abs(lead) > holes.length - 1 - i) return i; }
  return holes.length - 1;
}

export function marginOf(holes: Holes): { up: number; left: number } | null {
  const at = clinchAt(holes), up = Math.abs(holes.slice(0, at + 1).reduce((s, h) => s + h.won, 0));
  return up ? { up, left: holes.length - 1 - at } : null;
}

export function marginFromText(text: string | undefined): { up: number; left: number } | null {
  const early = /^(\d+) ?& ?(\d+)$/.exec(text ?? ""), up = /^(\d+) up$/i.exec(text ?? "");
  return early ? { up: Number(early[1]), left: Number(early[2]) } : up ? { up: Number(up[1]), left: 0 } : null;
}
export const marginText = (m: { up: number; left: number }) => m.left ? `${m.up} & ${m.left}` : `${m.up} Up`;
