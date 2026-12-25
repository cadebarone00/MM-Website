import { hexToVec3 } from "~/lib/glowField.ts";

/**
 * The living edge glow on Predict's glass boxes (owner 2026-12-24). It began as the match boxes' leader look (a lit
 * corner line and a soft fill of colour from that corner); the owner then asked for more life: two accent colours
 * melting into each other, every box moving on its own (different directions, different starting places), and the edge
 * light travelling round the box. Painted by Skia (EdgeGlowCanvas.tsx); where Skia isn't in the build the box shows the
 * still corner glow.
 *
 * The shader: the box as a rounded rectangle; `d` = how far a point is inside its edge, `u` = where it is round the box
 * (0 to 1, once round). Three lights:
 * - the edge light: a bright thin line on the edge with a soft halo just inside it, strongest at a hot spot that goes
 *   once round the box each loop (this box's own way round and starting place);
 * - a fainter second edge light going the other way, twice round, so the edge never looks like one dot circling;
 * - the corner glow: a soft fill of colour in the top corner that breathes and leans a little.
 * The colour everywhere is the two accents mixed, the mix itself flowing round the box. Colours come out premultiplied.
 * Every motion is a whole number of turns per loop, so the loop has no seam.
 */
export const EDGE_GLOW_SKSL = `
uniform float2 uSize;
uniform float uRadius;
uniform float uRight;
uniform float uPhase;
uniform float uStart;
uniform float uTurn;
uniform float3 uColorA;
uniform float3 uColorB;

float roundRect(float2 p, float2 halfSize, float r) {
  float2 q = abs(p) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float ring(float a, float b) {
  return abs(fract(a - b + 0.5) - 0.5);
}

half4 main(float2 xy) {
  float2 p = xy;
  if (uRight < 0.5) { p.x = uSize.x - p.x; }
  float2 c = p - uSize * 0.5;
  float d = -roundRect(c, uSize * 0.5, uRadius);
  if (d < 0.0) { return half4(0.0); }
  float tau = 6.2831853;
  float t = tau * uPhase;
  float u = atan(c.y / uSize.y, c.x / uSize.x) / tau + 0.5;

  float hot = fract(uStart + uTurn * uPhase);
  float reach = 0.2 + 0.05 * sin(t * 2.0 + uStart * tau);
  float first = 1.0 - smoothstep(0.0, reach, ring(u, hot));
  float second = 1.0 - smoothstep(0.0, 0.12, ring(u, fract(uStart + 0.5 - uTurn * 2.0 * uPhase)));
  float line = exp(-d / 1.3);
  float halo = exp(-d / (10.0 + 5.0 * sin(t * 2.0 + uStart * 9.0)));
  float edge = first * (line * 0.9 + halo * 0.36) + second * (line * 0.45 + halo * 0.14);

  float2 lean = float2(sin(t + uStart * tau), cos(t * uTurn + uStart * 4.0)) * float2(uSize.x * 0.05, uSize.y * 0.08);
  float2 fromCorner = float2(uSize.x - p.x, p.y) - lean;
  float spread = uSize.x * (0.46 + 0.07 * sin(t * 2.0 + uStart * 5.0));
  float corner = 1.0 - smoothstep(0.0, spread, length(fromCorner));
  float wash = corner * corner * 0.26 + corner * line * 0.5;

  float blend = 0.5 + 0.5 * sin(tau * (u * 2.0 - uTurn * uPhase) + uStart * tau);
  float3 color = mix(uColorA, uColorB, blend);
  float3 cornerColor = mix(uColorA, uColorB, 0.5 + 0.5 * sin(t + length(fromCorner) * 0.02 + uStart * tau));

  float a = clamp(edge, 0.0, 1.0);
  float w = clamp(wash, 0.0, 1.0);
  float3 rgb = color * a + cornerColor * w * (1.0 - a);
  float alpha = a + w * (1.0 - a);
  return half4(rgb, alpha);
}`;

/**
 * The shader's fixed inputs (everything but the clock). `seed` = the box's place in the list: it sets which way the
 * light goes round (neighbours go opposite ways) and where it starts, so no two boxes near each other move alike.
 */
export function edgeGlowUniforms(size: { w: number; h: number }, radius: number, colorA: string, colorB: string, corner: "left" | "right", seed: number) {
  const n = Math.abs(Math.trunc(seed));
  return {
    uSize: [size.w, size.h], uRadius: Math.max(0, Math.min(radius, size.w / 2, size.h / 2)), uRight: corner === "right" ? 1 : 0,
    uColorA: hexToVec3(colorA), uColorB: hexToVec3(colorB),
    uTurn: n % 2 === 0 ? 1 : -1,
    // The golden ratio spreads the starting places evenly however many boxes there are.
    uStart: (n * 0.6180339887) % 1,
  };
}
