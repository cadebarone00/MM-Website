import type { ReactNode } from "react";

/**
 * Keeps The Maroon's colors on the Maroon Masters / founding Maroon pages whatever color scheme the visitor uses
 * (Balata green is the default, owner 2026-12-22). data-scheme="maroon" here makes app/color-schemes.css put the
 * maroon / gold / cream tokens back to globals.css's own values for everything inside (lib/theme/colorSchemes.ts).
 * display: contents, so the wrapper adds no box and the layout doesn't move.
 */
export function KeepMaroon({ children }: { children: ReactNode }) {
  return <div data-scheme="maroon" style={{ display: "contents" }}>{children}</div>;
}
