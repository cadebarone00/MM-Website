/**
 * Believable wind in the Play box's palms (owner 2026-12-08: "each tree does the same exact thing on a loop… they need to be
 * more elastic… gusts, different little pockets of more air, not every tree blowing as hard at the same time").
 * Pure and tested; PalmTrees.tsx runs it every frame.
 *
 * Each tree feels: a steady push from the wind, GUSTS that roll across the course in the wind's direction (upwind trees
 * get hit first, then the gust travels on and dies away), and its own little pockets of air (turbulence nobody else
 * shares). Each tree answers like a spring: it leans into the push, overshoots and springs back after a gust, and taller
 * trees swing slower and further.
 */

export type TreeTraits = {
  /** 0 = left edge of the course .. 1 = right edge. */
  x: number;
  /** How much it bends for the same wind (taller / thinner = more). */
  flex: number;
  /** Its natural sway speed in swings per second (taller = slower). */
  freq: number;
  /** Its own random number, so its pockets of air are its own. */
  seed: number;
};

export type Gust = { start: number; strength: number; rise: number; fade: number };

/** A small repeatable random-number maker, so the same wind replays the same way in tests. */
export function seeded(seed: number) {
  let s = Math.floor(seed * 2147483647) || 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

/** Traits for a tree from its spot and height on the photo (taller = bendier and slower). */
export function treeTraits(x: number, heightShare: number, index: number): TreeTraits {
  const rand = seeded(0.123 + index * 0.0731);
  return { x, flex: 0.55 + heightShare * 0.7 + rand() * 0.25, freq: 0.75 - heightShare * 0.35 + rand() * 0.12, seed: rand() };
}

/**
 * Gusts for the next `seconds`: windier = more often, stronger, sharper. Calm air has none. Each lasts a few seconds.
 * `windiness` is 0 calm .. 1 gale.
 */
export function makeGusts(windiness: number, seconds: number, seed = 0.42): Gust[] {
  if (windiness < 0.08) return [];
  const rand = seeded(seed);
  const gusts: Gust[] = [];
  let t = rand() * 2;
  while (t < seconds) {
    gusts.push({ start: t, strength: (0.45 + rand() * 0.55) * (0.6 + windiness * 0.6), rise: 0.35 + rand() * 0.5, fade: 1.2 + rand() * 2 });
    t += (2 + rand() * 6) / (0.5 + windiness);
  }
  return gusts;
}

/** How hard the gusts are pushing at a tree right now: each gust reaches trees downwind a little later. */
export function gustAt(t: number, x: number, dir: number, gusts: Gust[]): number {
  // A gust front crosses the whole course in ~1.6 s, starting on the upwind side.
  const lag = (dir >= 0 ? x : 1 - x) * 1.6;
  let push = 0;
  for (const g of gusts) {
    const since = t - g.start - lag;
    if (since <= 0 || since > g.rise + g.fade * 4) continue;
    push += g.strength * (since < g.rise ? since / g.rise : Math.exp(-(since - g.rise) / g.fade));
  }
  return push;
}

/** A tree's own pockets of air: a few slow, uneven wobbles only it feels. -1..1-ish. */
export function pocketAt(t: number, tree: TreeTraits): number {
  const p = tree.seed * Math.PI * 2;
  return (Math.sin(t * 0.9 + p) * 0.5 + Math.sin(t * 2.3 + p * 1.7) * 0.3 + Math.sin(t * 5.1 + p * 3.1) * 0.2);
}

/**
 * Where the wind is trying to push a tree right now (the spring then chases it). + = bent to the right.
 * `side` is the wind's sideways direction (-1..1); a mostly toward / away wind still moves trees a little.
 */
export function windTarget(t: number, tree: TreeTraits, windiness: number, side: number, gusts: Gust[]): number {
  const dir = side === 0 ? 1 : Math.sign(side);
  const sideways = Math.max(0.45, Math.abs(side));
  const steady = windiness * 0.55;
  const gust = gustAt(t, tree.x, dir, gusts) * 0.75;
  const pocket = pocketAt(t, tree) * (0.06 + windiness * 0.3);
  return dir * sideways * tree.flex * (steady + gust) + pocket * tree.flex;
}

export type Sway = { bend: number; speed: number };

/**
 * One step of the tree's spring: it chases the wind's push, overshoots a little and settles — springy, not stiff.
 * `damping` 0..1: lower = bouncier.
 */
export function stepSway(state: Sway, target: number, dt: number, freq: number, damping = 0.32): Sway {
  const w = 2 * Math.PI * freq;
  const accel = w * w * (target - state.bend) - 2 * damping * w * state.speed;
  const speed = state.speed + accel * dt;
  return { bend: state.bend + speed * dt, speed };
}

/** 0 calm .. 1 gale, from mph (full at ~40 mph). */
export function windinessFromMph(mph: number): number {
  return Math.max(0, Math.min(1, mph / 40));
}

/**
 * The fronds (the leafy crown): lighter than the trunk, so they catch a gust a moment sooner, fling further downwind and keep
 * flicking after the trunk settles (owner 2026-12-08: "the leaves look alive too… react slightly different than the tree").
 * This is the crown's own push on top of the trunk's bend; it runs through its own, quicker spring (FROND_SPRING).
 */
export function frondTarget(t: number, tree: TreeTraits, windiness: number, side: number, gusts: Gust[]): number {
  const dir = side === 0 ? 1 : Math.sign(side);
  // Leaves feel the gust a touch before the heavy trunk does.
  const gust = gustAt(t + 0.2, tree.x, dir, gusts);
  const p = tree.seed * Math.PI * 2;
  const flick = Math.sin(t * 6.1 + p) * 0.45 + Math.sin(t * 9.7 + p * 2.3) * 0.33 + Math.sin(t * 15.3 + p * 1.3) * 0.22;
  return dir * (windiness * 0.3 + gust * 0.7) + flick * (0.05 + windiness * 0.4) * (1 + gust * 0.8);
}

/** The fronds' spring: about three times quicker than the trunk and bouncier. */
export const FROND_SPRING = { freqTimes: 3.2, damping: 0.16 };

/**
 * Quick tossing of the fronds (-1..1): a fast, uneven shiver that grows with the wind and in gusts. Used as a slight
 * stretch / squeeze of the crown so the leaves look like they're thrashing, not just tilting.
 */
export function flutterAt(t: number, tree: TreeTraits, windiness: number, gust: number): number {
  const p = tree.seed * Math.PI * 4;
  const shiver = Math.sin(t * 13.1 + p) * 0.5 + Math.sin(t * 21.7 + p * 1.9) * 0.3 + Math.sin(t * 8.3 + p * 0.7) * 0.2;
  return shiver * Math.min(1, 0.1 + windiness * 0.7 + gust * 0.5);
}
