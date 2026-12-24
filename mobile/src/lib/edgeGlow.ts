import { hexToVec3 } from "~/lib/glowField.ts";

/**
 * The moving edge glow on Predict's glass boxes (owner 2026-12-24): the match boxes' leader look (a lit corner line and a
 * soft fill of colour from that corner), fixed to one top corner, with the light sliding along the top edge and down the
 * side and back. Painted by Skia (EdgeGlowCanvas.tsx); where Skia isn't in the build the box shows the still corner glow.
 *
 * The shader: the box as a rounded rectangle; `d` = how far a point is inside its edge. The light is a thin bright line
 * on the edge plus a soft halo just inside it, both strongest at a hot spot that glides away from the corner (along the
 * top, back, then down the side, back) and fading out with distance from it; a slow ripple runs along the edge; and a
 * faint wash of colour fills the corner. Colours come out premultiplied.
 */
export const EDGE_GLOW_SKSL = `
uniform float2 uSize;
uniform float uRadius;
uniform float uRight;
uniform float uPhase;
uniform float3 uColor;

float roundRect(float2 p, float2 halfSize, float r) {
  float2 q = abs(p) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 main(float2 xy) {
  float2 p = xy;
  if (uRight < 0.5) { p.x = uSize.x - p.x; }
  float d = -roundRect(p - uSize * 0.5, uSize * 0.5, uRadius);
  if (d < 0.0) { return half4(0.0); }
  float t = 6.2831853 * uPhase;
  float s = sin(t);
  // The hot spot: out along the top edge, back to the corner, down the side, back.
  float2 hot = float2(max(s, 0.0) * uSize.x * 0.22, max(-s, 0.0) * uSize.y * 0.34);
  float2 fromCorner = float2(uSize.x - p.x, p.y);
  float away = length(fromCorner - hot);
  float reach = uSize.x * (0.58 + 0.08 * sin(t * 2.0 + 0.7));
  float near = 1.0 - smoothstep(0.0, reach, away);
  float ripple = 0.5 + 0.5 * sin(length(fromCorner) * 0.03 - t * 3.0);
  float line = exp(-d / 1.3);
  float halo = exp(-d / (11.0 + 5.0 * sin(t * 2.0 + 1.3)));
  float wash = 1.0 - smoothstep(0.0, reach * 0.8, length(fromCorner));
  float a = near * (line * (0.8 + 0.2 * ripple) + halo * (0.3 + 0.14 * ripple)) + wash * wash * 0.2;
  a = clamp(a, 0.0, 1.0);
  return half4(uColor * a, a);
}`;

/** The shader's fixed inputs (everything but the clock). */
export function edgeGlowUniforms(size: { w: number; h: number }, radius: number, color: string, corner: "left" | "right") {
  return { uSize: [size.w, size.h], uRadius: Math.max(0, Math.min(radius, size.w / 2, size.h / 2)), uRight: corner === "right" ? 1 : 0, uColor: hexToVec3(color) };
}
