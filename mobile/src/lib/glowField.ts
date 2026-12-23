/**
 * Glow field (owner 2026-12-23, docs/superpowers/specs/2026-12-23-glow-field-light-design.md): the living light redone as
 * one flowing wash of gold, ivory and green with no shape you can point at. Pure maths and the shader's text: where the
 * five colour points are, how bright a gold edge near them is (Create / Join), and the Skia shader built from the same
 * numbers so the picture and the edges agree. No React or React Native in here.
 */
import { LOOP_SECONDS, SAMPLES, loopPhase } from "./livingLight.ts";

/** Where the light starts to fade and where it is gone, in design points down a 320-wide screen. */
export type GlowReach = { start: number; end: number };
/** Golf Trips, Tourneys, Leagues (owner 2026-12-23, "1. Just past Create / Join"): gone a little below the two buttons. */
export const GLOW_REACH_TABS: GlowReach = { start: 170, end: 300 };
/** The taller reach the first living light had (Profile Created!). */
export const GLOW_REACH_FULL: GlowReach = { start: 230, end: 420 };

const DESIGN_WIDTH = 320;
/** The reach the point paths were drawn for; a shorter reach squeezes their up-and-down travel by the same share. */
const FULL_END = 420;
/** How far (design points) a colour point reaches a gold edge. */
const GLINT_REACH = 170;

export type GlowPoint = {
  key: "gold" | "ivory" | "green" | "dark" | "page";
  /** Whole swings across and down per loop (whole numbers, so the loop has no seam), and where in the swing each starts. */
  nx: number; ny: number; px: number; py: number;
};

const KEYS: GlowPoint["key"][] = ["gold", "ivory", "green", "dark", "page"];
/**
 * How many whole swings each point makes per loop. Owner 2026-12-23: "a little bit more active, still calming", so these
 * are about 1.7 times the first numbers (3 to 7 across, 2 to 6 down): a swing now takes 35 to 105 seconds.
 */
const SWINGS_ACROSS = [5, 7, 8, 10, 12];
const SWINGS_DOWN = [4, 5, 7, 8, 10];
/** Whole turns per loop of the two bends that fold the field (were 3 and 2), and how hard they fold it (was 0.4). */
const BEND_TURNS = [5, 4];
const BEND_AMOUNT = 0.46;

/** Gold, ivory, green, then two dark points in the page colour so the light has gaps. */
export const GLOW_POINTS: GlowPoint[] = KEYS.map((key, i) => ({ key, nx: SWINGS_ACROSS[i], ny: SWINGS_DOWN[i], px: i * 2.1, py: i * 1.3 }));

/** Where a colour point is (screen points), `phase` (0 to 1) into the loop, on a screen `width` points wide. */
export function glowPointCenter(point: GlowPoint, phase: number, width: number, reach: GlowReach): { x: number; y: number } {
  const turn = 2 * Math.PI * phase;
  return {
    x: width * (0.5 + 0.5 * Math.sin(point.nx * turn + point.px)),
    y: width * (reach.end / FULL_END) * (0.5 + 0.5 * Math.sin(point.ny * turn + point.py)),
  };
}

/** Which points make a gold edge glint, and how strongly. */
const EDGE_POINTS: { key: GlowPoint["key"]; weight: number }[] = [{ key: "gold", weight: 1 }, { key: "ivory", weight: 0.85 }];

/** How bright (0 to 1) a gold edge at `point` (screen points, from the light layer's top-left) is at every sample of the loop. */
export function glowGlintStrength(point: { x: number; y: number }, width: number, reach: GlowReach): number[] {
  const far = GLINT_REACH * (width / DESIGN_WIDTH);
  const points = EDGE_POINTS.map((e) => ({ point: GLOW_POINTS.find((p) => p.key === e.key)!, weight: e.weight }));
  return Array.from({ length: SAMPLES }, (_, i) => {
    let best = 0;
    for (const { point: p, weight } of points) {
      const c = glowPointCenter(p, i / (SAMPLES - 1), width, reach);
      const near = Math.max(0, 1 - Math.hypot(c.x - point.x, c.y - point.y) / far);
      best = Math.max(best, weight * near * near);
    }
    return Math.round(best * 1000) / 1000;
  });
}

/** Where in the loop (0 to 1) the field is at `nowMs`; held at the start with Reduce Motion on. */
export function glowPhase(nowMs: number, reduceMotion: boolean): number {
  return reduceMotion ? 0 : loopPhase(nowMs);
}

/** The loop's length in milliseconds (for the frame callback, which cannot call into this file). */
export const GLOW_LOOP_MS = LOOP_SECONDS * 1000;

const GOLD_HEX = "c9a86e";

/** "#c9a86e" → [0.788, 0.659, 0.431]. Takes 3 or 6 digits, with or without "#"; anything else comes back as gold. */
export function hexToVec3(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) h = GOLD_HEX;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

const COLOUR: Record<GlowPoint["key"], string> = {
  gold: "float4(uGold, 1.0)", ivory: "float4(uIvory, 1.0)", green: "float4(uGreen, 1.0)", dark: "uDarkA", page: "uDarkB",
};

const pointLine = (p: GlowPoint) =>
  `  { float2 c = float2(0.5 + 0.5 * sin(${p.nx.toFixed(1)} * T + ${p.px.toFixed(4)}), yScale * (0.5 + 0.5 * sin(${p.ny.toFixed(1)} * T + ${p.py.toFixed(4)})));` +
  ` float2 q = w - c; float wt = 1.0 / pow(dot(q, q) + 0.03, 1.6); sum += ${COLOUR[p.key]} * wt; sw += wt; }`;

/**
 * The shader. uMode 0 = a page top that fades out downward (uFade = start, end in design points); 1 = a band lit from its
 * bottom edge; 2 = a band lit from its top edge. The bend uses smooth sine waves only (lattice noise showed square seams
 * on a real graphics chip), and time enters only as whole turns of T, so the loop has no seam.
 */
export const GLOW_SKSL = `
uniform float2 uSize;
uniform float uPhase;
uniform float2 uFade;
uniform float uMode;
uniform float uStrength;
uniform float3 uGold;
uniform float3 uIvory;
uniform float3 uGreen;
uniform float4 uDarkA;
uniform float4 uDarkB;

float wave(float2 p) {
  return 0.5 + 0.25 * (sin(p.x * 3.1 + 1.3 * sin(p.y * 2.3 + 0.7)) + sin(p.y * 2.7 + 1.7 * sin(p.x * 1.9 + 2.1)));
}
float fbm(float2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * wave(p); p = float2x2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + 17.0; a *= 0.5; }
  return s;
}
float grain(float2 p) { return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }

half4 main(float2 xy) {
  if (uSize.x <= 0.0 || uSize.y <= 0.0) { return half4(0.0); }
  float T = 6.2831853 * uPhase;
  float2 P;
  float fade;
  float yScale;
  if (uMode < 0.5) {
    P = xy / uSize.x;
    yScale = uFade.y / 420.0;
    fade = 1.0 - smoothstep(uFade.x / 320.0, uFade.y / 320.0, P.y);
  } else {
    float d = clamp(uMode < 1.5 ? (uSize.y - xy.y) / uSize.y : xy.y / uSize.y, 0.0, 1.0);
    P = float2(xy.x / uSize.x, d * 0.5);
    yScale = 0.5;
    fade = (1.0 - d) * (1.0 - d);
  }
  float2 w = P + ${BEND_AMOUNT.toFixed(2)} * (float2(
    fbm(P * 1.3 + 1.1 * float2(cos(${BEND_TURNS[0].toFixed(1)} * T), sin(${BEND_TURNS[0].toFixed(1)} * T))),
    fbm(P * 1.3 + 9.0 + 1.3 * float2(cos(${BEND_TURNS[1].toFixed(1)} * T), -sin(${BEND_TURNS[1].toFixed(1)} * T)))) - 0.5);
  float4 sum = float4(0.0);
  float sw = 0.0;
${GLOW_POINTS.map(pointLine).join("\n")}
  float4 col = sum / sw * uStrength * fade;
  col.rgb = clamp(col.rgb + (grain(xy) - 0.5) * 0.022 * col.a, float3(0.0), float3(col.a));
  return half4(col);
}
`;
