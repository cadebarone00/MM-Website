import type { ComponentType } from "react";
import { Platform, TurboModuleRegistry } from "react-native";
import type { GlowFieldProps } from "~/components/GlowFieldCanvas.tsx";

/**
 * Loads the Skia painter once, and only where it can run: on a phone whose build has Skia and Reanimated inside it, and
 * whose graphics chip accepted the shader. Anything else (the web, a dev build made before 2026-12-23, a load error)
 * gives null, and the old drifting ovals show instead (see LivingLight.tsx).
 */
function loadPainter(): ComponentType<GlowFieldProps> | null {
  if (Platform.OS === "web") return null;
  if (!["RNSkiaModule", "WorkletsModule", "ReanimatedModule"].every((name) => TurboModuleRegistry.get(name) != null)) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const painter = require("~/components/GlowFieldCanvas.tsx") as { default: ComponentType<GlowFieldProps>; GLOW_SHADER_READY: boolean };
    return painter.GLOW_SHADER_READY ? painter.default : null;
  } catch {
    return null;
  }
}

const Painter = loadPainter();

/** true when the glow field can be drawn in this app. false = keep the old ovals. */
export const GLOW_FIELD_AVAILABLE: boolean = Painter != null;

/**
 * The glow field (owner 2026-12-23): one flowing wash of gold, ivory and green filling its parent, with no shape you can
 * point at. Draws nothing where it is not available.
 */
export function GlowField(props: GlowFieldProps) {
  return Painter ? <Painter {...props} /> : null;
}
