import { useEffect, useState } from "react";

/**
 * The time the Play box's sun follows (project_specs.md "Living sky + sun shadows"): the real clock, re-read every 5 min,
 * or a fixed time (the simulator's Time of day switch).
 */
export function useClock(fixed?: Date | null): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (fixed) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 5 * 60000);
    return () => clearInterval(timer);
  }, [fixed]);
  return fixed ?? now;
}
