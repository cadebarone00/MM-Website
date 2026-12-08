import { useEffect, useState } from "react";

/**
 * The time the Play box's sky follows (project_specs.md "Earth-sky simulator"): the real clock, re-read every 20 s so the
 * sun, moon, stars, colors and shadows drift smoothly (the sun moves ~1° every 4 min), or a fixed time (the simulator).
 */
export function useClock(fixed?: Date | null): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (fixed) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, [fixed]);
  return fixed ?? now;
}
