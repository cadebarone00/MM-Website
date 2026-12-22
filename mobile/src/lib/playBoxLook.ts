/**
 * The words in the Play tab's Play box during a round (project_specs.md "Play box during a round + Play tab round
 * simulator", owner 2026-12-08). Pure: the box and the simulator both read from here.
 * All of it is painted on the fairway, stacked far → near: title, who's playing (match play), the big score, details.
 */
export type PlayBoxKind = "play" | "trip" | "league" | "tourney";

/** Match play: your side and theirs (1v1 or 2v2), and how many holes you're up (negative = down, 0 = all square). */
export type PlayBoxMatch = { us: string[]; them: string[]; up: number };

type Base = {
  kind: PlayBoxKind;
  /** Play = the course; Trip / League / Tourney = the event's name. */
  event: string;
  /** "Round 2", "Week 4"; null for Play rounds. */
  roundLabel: string | null;
};

export type PlayBoxRound =
  | (Base & { point: "before"; teeTime: string | null; match: PlayBoxMatch | null; canStart?: boolean })
  /** toPar / thru null = score not known yet. */
  | (Base & { point: "playing"; toPar: number | null; thru: number | null; hole: number | null; match: PlayBoxMatch | null; place: string | null })
  | (Base & { point: "attest"; waitingOn: number; match: PlayBoxMatch | null })
  /** result = the match result ("Won 3&2"), null for stroke play. */
  | (Base & { point: "final"; toPar: number; strokes: number | null; match: PlayBoxMatch | null; result: string | null; place: string | null });

export type PlayBoxButton = "Start Round" | "Continue" | "View Round" | "Play";

/** The painted lines, far → near. null = leave that line out. */
export type PlayBoxLines = {
  /** "CABO TRIP · ROUND 2". */
  title: string;
  /** "Cade & Cam vs Jake & Tom" (match play only). */
  matchup: string | null;
  /** The big one: "2 UP", "−2", "WON 3&2", "9:40 AM". */
  big: string | null;
  /** "−2 thru 7 · On 8", "FINAL · 69", "Waiting on 2 to attest". */
  detail: string | null;
  button: PlayBoxButton;
};

/** A to-par label for the screen: "-2" → "−2" (a real minus sign). Data keeps the plain hyphen; only the display changes. */
export function minusSign(label: string): string {
  return label.replace(/^-(?=\d)/, "−");
}

/** −2, E, +3 (a real minus sign, like a leaderboard). */
export function formatToPar(toPar: number): string {
  if (toPar === 0) return "E";
  return toPar > 0 ? `+${toPar}` : `−${Math.abs(toPar)}`;
}

/** "2 UP", "1 DN", "ALL SQUARE". */
export function formatMatchStatus(up: number): string {
  return up === 0 ? "ALL SQUARE" : `${Math.abs(up)} ${up > 0 ? "UP" : "DN"}`;
}

/** "Cade & Cam vs Jake & Tom". */
export function formatMatchup(match: PlayBoxMatch): string {
  return `${match.us.join(" & ")} vs ${match.them.join(" & ")}`;
}

export function playBoxLines(round: PlayBoxRound): PlayBoxLines {
  const title = (round.kind === "play" ? `Play · ${round.event}` : [round.event, round.roundLabel].filter(Boolean).join(" · ")).toUpperCase();
  const matchup = round.match ? formatMatchup(round.match) : null;
  const join = (parts: (string | null | false | undefined)[]) => parts.filter(Boolean).join(" · ") || null;
  switch (round.point) {
    case "before":
      return { title, matchup, big: round.teeTime ?? "Ready", detail: round.teeTime ? "Tee time" : "to tee off", button: round.canStart === false ? "View Round" : "Start Round" };
    case "playing": {
      const score = round.toPar === null || round.thru === null ? null : round.thru === 0 ? "Teed off" : `${formatToPar(round.toPar)} thru ${round.thru}`;
      const hole = round.hole !== null && `On ${round.hole}`;
      if (round.match) return { title, matchup, big: formatMatchStatus(round.match.up), detail: join([score, hole]), button: "Continue" };
      // Stroke play: the score is the big one; thru / hole / place under it.
      const big = round.toPar === null || round.thru === null || round.thru === 0 ? null : formatToPar(round.toPar);
      const thru = round.thru === null ? null : round.thru === 0 ? "Teed off" : `thru ${round.thru}`;
      return { title, matchup, big, detail: join([thru, hole, round.place]) ?? "Round in progress", button: "Continue" };
    }
    case "attest":
      return { title, matchup, big: "Submitted", detail: round.waitingOn > 0 ? `Waiting on ${round.waitingOn} to attest` : null, button: "View Round" };
    case "final": {
      const big = round.result ? round.result.toUpperCase() : formatToPar(round.toPar);
      const score = round.result ? `${formatToPar(round.toPar)}${round.strokes !== null ? ` (${round.strokes})` : ""}` : round.strokes !== null ? String(round.strokes) : null;
      return { title, matchup, big, detail: join(["FINAL", score, round.place]), button: "Play" };
    }
  }
}
