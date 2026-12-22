export type CareerPoint = { date: string; value: number };

/** Calendar-time positions for recorded values. Values before the first point are unknown. */
export function careerTimeline(points: CareerPoint[], firstRound: string, today: string) {
  const start = Date.parse(`${firstRound.slice(0, 4)}-01-01T00:00:00Z`);
  const end = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null;
  const recorded = points.filter(point => {
    const time = Date.parse(`${point.date}T00:00:00Z`);
    return Number.isFinite(time) && time >= start && time <= end;
  });
  const x = (date: string) => 42 + (Date.parse(`${date}T00:00:00Z`) - start) * 548 / Math.max(1, end - start);
  return { recorded, x, startYear: firstRound.slice(0, 4) };
}
