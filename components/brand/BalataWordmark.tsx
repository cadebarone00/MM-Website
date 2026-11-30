/**
 * The Balata wordmark (owner 2026-11-30: Balata replaces the M everywhere). Drawn in any color from
 * public/brand/balata.png, centered and never stretched. With no className it fills its parent box; with one, that
 * class sets the size (and color, if `color` is left as currentColor).
 */
export function BalataWordmark({ color = "currentColor", className }: { color?: string; className?: string }) {
  const mask = "url(/brand/balata.png) center/contain no-repeat";
  const size = className ? {} : { width: "100%", height: "100%" };
  return <span role="img" aria-label="Balata" className={className}
    style={{ display: "block", ...size, backgroundColor: color, WebkitMask: mask, mask }} />;
}
