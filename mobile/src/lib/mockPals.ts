import type { HoleShots, Shot } from "@/lib/platform/golfGps/shots/model";

/** DEV ONLY: the GPS simulator's pretend players, so Group and Trip have someone to show. The first three play with me. */
export const MOCK_PALS = ["Tom Reed", "Drew Hill", "Sam Ford", "Chris Lane", "Max Cole", "Ben Stone", "Will Park"].map((name, i) => ({ id: `pal-${i + 1}`, name, group: i < 3 }));

/** A pal's hole: my own shots, each landing somewhere else nearby (so they follow the hole). Every other pal misses a putt. */
export function palHole(mine: HoleShots, pal: number): HoleShots {
  const metersLat = 111195, metersLng = metersLat * Math.cos((mine.pin.lat * Math.PI) / 180);
  let from = mine.tee;
  const shots: Shot[] = mine.shots.filter((s) => s.end).map((s, i, all) => {
    const end = s.end!, last = i === all.length - 1;
    const far = Math.hypot((end.lat - from.lat) * metersLat, (end.lng - from.lng) * metersLng), turn = pal * 2.4 + i * 1.7, away = Math.max(0.6, far * (0.05 + (pal % 3) * 0.025));
    from = end;
    return { end: last ? mine.pin : { lat: end.lat + (Math.cos(turn) * away) / metersLat, lng: end.lng + (Math.sin(turn) * away) / metersLng }, lie: s.lie ?? "fairway",
      ...(s.club ? { club: s.club } : {}), curve: ((pal % 5) - 2) / 4, ...(last ? { lie: "green" as const, holed: true } : {}) };
  });
  if (pal % 2 && shots.length > 1) shots.splice(-1, 0, { end: { lat: mine.pin.lat + 0.9 / metersLat, lng: mine.pin.lng + (pal * 0.2) / metersLng }, lie: "green" });
  return { hole: mine.hole, tee: mine.tee, pin: mine.pin, shots, ending: "holed" };
}
