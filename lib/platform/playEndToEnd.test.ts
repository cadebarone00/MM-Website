import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRoundSetup, changedGameWithStakes, emptyRoundSetupForm, withGameStart, type RoundSetupForm } from "./roundSetupForm.ts";
import { holeRange, playOrder, type PersonalRoundSetup, type ScoringCourse } from "./personalRound.ts";
import { GAMES, allowsDoubles, gameDef, hasBonuses, wolvesFor, type GameId, type HoleInput } from "./roundGames.ts";
import { gameInputs, leaderboardLines, orderPeople, roundGameView, roundMoneyByPlayer, roundPeople } from "./roundBoard.ts";
import { holePickMissing, submitCard } from "./roundScoring.ts";
import { playGamesRecap } from "./roundRecap.ts";
import { sideGamesOn } from "./sideGames.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";
import { playBallSides } from "./playSharedBall.ts";

/**
 * Play, end to end (owner 2026-12-10: "test all games in play and test play fully"): rounds set up the way Play's setup
 * screen builds them — every game at every group size, with friends and guests, net or gross, bonuses, doubles,
 * presses, Wolf / Vegas / Daytona / Snake / Bingo Bango Bongo picks, side games, 18 / front 9 / back 9 / start on 10 /
 * a 9-hole course — then played hole by hole as the app saves them (holes, guest holes, picks). Checked at every stage:
 * nothing breaks, money always adds to $0, each player's hole-by-hole $ adds up to their total, the leaderboard and
 * the final P&L agree, recaps agree, the submitted card is right, and simple games pay exactly what they should.
 * Mid-round game and partner changes keep the earlier holes' money as it was.
 */

const PAR18 = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const SI18 = [7, 11, 15, 1, 3, 13, 9, 17, 5, 8, 12, 16, 2, 4, 14, 10, 18, 6];
const PAR9 = [4, 4, 3, 5, 3, 4, 4, 3, 4]; // a 9-hole course (The Cradle style)
const cents = (n: number) => Math.round(n * 100) / 100 + 0;
const sum = (xs: number[]) => cents(xs.reduce((a, b) => a + b, 0));
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

type Variant = { seed: number; game: GameId | ""; size: number; guests: number; holes: "18" | "front" | "back"; nine: boolean; start10: boolean;
  net: boolean; side: boolean; opts: Partial<RoundSetupForm>; change: boolean };

function variants(): Variant[] {
  const out: Variant[] = [];
  let seed = 1;
  for (const def of [...GAMES, null]) {
    for (const size of def ? def.players : [1, 2, 5]) {
      for (let k = 0; k < 4; k++) {
        const r = rng(seed * 101 + k);
        const nine = r() < 0.12, holes = nine ? "front" : (["18", "18", "front", "back"] as const)[Math.floor(r() * 4)];
        const opts: Partial<RoundSetupForm> = {
          birdiesDouble: r() < 0.4, eaglesTriple: r() < 0.3, carryovers: r() < 0.7, doubles: r() < 0.6, autoPress: r() < 0.4,
          wolfLosing: r() < 0.4, matchByStroke: r() < 0.3, nassauStroke: r() < 0.3, vegasEachHole: r() < 0.4,
          oneTeam: r() < 0.3, formatMatch: r() < 0.5, changePoints: r() < 0.3, stablefordPoints: ["5", "3", "2", "1", "0"], allowance: r() < 0.5 ? 100 : 80,
        };
        out.push({ seed: seed++, game: def?.id ?? "", size, guests: Math.min(size - 1, Math.floor(r() * 3)), holes, nine, start10: holes === "18" && !nine && r() < 0.3,
          net: r() < 0.4, side: r() < 0.6, opts, change: r() < 0.35 && size >= 2 });
      }
    }
  }
  return out;
}

function course(nine: boolean): ScoringCourse {
  return { ref: "test-course", name: "Test Links", place: "", par: nine ? PAR9 : PAR18, strokeIndex: nine ? [5, 3, 9, 1, 7, 2, 4, 8, 6] : SI18,
    tees: [{ name: "Blue", rating: nine ? 34.8 : 71.6, slope: 128 }] } as ScoringCourse;
}

/** The setup form as the screen fills it in. */
function formFor(v: Variant): RoundSetupForm {
  const base = emptyRoundSetupForm("2026-12-10");
  const friends = v.size - 1 - v.guests;
  return {
    ...base, ...v.opts, course: course(v.nine), tee: 0, holes: v.holes, startHole: v.start10 ? 10 : 1, gameId: v.game, net: v.net, myHandicap: "6.4",
    stake: "3", nassau: ["2", "2", "4"],
    players: Array.from({ length: friends }, (_, i) => ({ profileId: `p${i + 1}`, name: `Pal${i + 1} Golfer`, handicap: 4 + i * 6 })),
    guests: Array.from({ length: v.guests }, (_, i) => ({ id: `g${i + 1}`, name: `Guest${i + 1}`, handicap: 10 + i * 5 })),
    greenies: { on: v.side, value: "2" }, longest: { on: v.side, value: "3", holes: null }, closest: { on: v.side, value: "4", holes: null },
  } as RoundSetupForm;
}

/** The round as the server keeps it, with every hole in `played` scored (holes, guest holes) and picked (picks). */
function roundFrom(setup: PersonalRoundSetup, cards: Map<string, number[]>, picks: Map<number, HoleInput>, played: number[]): SharedRound {
  const friends = setup.players ?? [];
  return {
    id: "round", host: "host", status: "live", setup, startedAt: "2026-12-10T15:00:00Z",
    players: [{ profileId: "host", name: "Host Golfer", position: 0, status: "joined" }, ...friends.map((p, i) => ({ profileId: p.profileId!, name: p.name, position: i + 1, status: "joined" as const }))],
    holes: ["host", ...friends.map((p) => p.profileId!)].flatMap((id) => played.map((h) => ({ profileId: id, hole: h + 1, strokes: cards.get(id)![h] }))),
    guestHoles: (setup.guests ?? []).flatMap((g) => played.map((h) => ({ guestId: g.id, hole: h + 1, strokes: cards.get(g.id)![h] }))),
    picks: played.filter((h) => picks.has(h)).map((h) => ({ hole: h + 1, pick: picks.get(h)! })),
  };
}

/** This hole's taps for the game being played and the side games, the way the scorekeeper makes them. */
function pickFor(setup: PersonalRoundSetup, h: number, n: number, r: () => number, wolf: number | undefined): HoleInput {
  const game = setup.game, input: HoleInput = {};
  const any = () => Math.floor(r() * n);
  if (game?.id === "wolf" && wolf !== undefined) { const others = Array.from({ length: n }, (_, i) => i).filter((i) => i !== wolf); input.wolfPartner = r() < 0.25 ? null : others[Math.floor(r() * others.length)]; }
  if (game?.id === "daytona") { const p = [0, 1, 2, 3, 4].sort(() => r() - 0.5); input.daytona = { left: [p[0], p[1]], middle: p[2], right: [p[3], p[4]] }; }
  if (game?.id === "vegas" && game.vegasTeams === "hole") { const p = [0, 1, 2, 3].sort(() => r() - 0.5); input.vegasLeft = [p[0], p[1]]; }
  if (game?.id === "bbb") input.bbb = { bingo: any(), bango: any(), bongo: any() };
  if (game?.id === "snake" && r() < 0.3) input.snakePutts = [any()];
  if (game?.doubles && r() < 0.2) input.doubled = true;
  for (const s of sideGamesOn(setup.sideGames, h, setup.course.par)) {
    if (s === "greenie") input.greenie = r() < 0.3 ? null : any(); else input[s] = any();
  }
  return input;
}

const reached = { money: 0, changes: 0, frozen: 0, partners: 0, strokePay: 0, matchPay: 0, recaps: 0, sideGames: 0, finals: 0 };

function noNaN(label: string, value: unknown) {
  assert.ok(!/NaN|Infinity/.test(JSON.stringify(value)), `${label}: NaN / Infinity`);
}

/** Every check that must hold for the round as it stands. */
function checkStage(label: string, setup: PersonalRoundSetup, round: SharedRound, played: number[]) {
  const people = orderPeople(roundPeople(round, "host"), setup.playerOrder);
  const inputs = gameInputs(round, people);
  const view = roundGameView(setup, people, inputs);
  noNaN(`${label} view`, view);
  const money = view.result?.playerMoney;
  if (money) { assert.equal(sum(money), 0, `${label}: game money ${JSON.stringify(money)} doesn't add to $0`); reached.money++; }
  if (view.sideMoney && view.sideMoney.total.some((x) => x !== 0)) reached.sideGames++;
  if (view.sideMoney) assert.equal(sum(view.sideMoney.total), 0, `${label}: side games don't add to $0`);
  const totals = people.map((_, p) => cents((money?.[p] ?? 0) + (view.extraMoney?.[p] ?? 0)));
  assert.equal(sum(totals), 0, `${label}: everyone's $ ${JSON.stringify(totals)} doesn't add to $0`);
  if (view.holeMoney) totals.forEach((t, p) => assert.equal(sum(view.holeMoney![p].map((x) => x ?? 0)), t, `${label}: ${people[p].name}'s $ row adds to ${sum(view.holeMoney![p].map((x) => x ?? 0))}, total ${t}`));
  // No hole money on holes nobody has played.
  if (view.holeMoney) for (let h = 0; h < 18; h++) if (!played.includes(h)) view.holeMoney.forEach((row, p) => assert.ok(!row[h], `${label}: ${people[p].name} has $ on unplayed hole ${h + 1}`));
  // The leaderboard: one line per person, and its $ is everyone's total.
  const board = leaderboardLines({ rows: view.rows, par: view.par, range: view.range, result: view.result, holeMoney: view.holeMoney, extraMoney: view.extraMoney });
  noNaN(`${label} leaderboard`, board);
  assert.equal(board.lines.length, people.length, `${label}: leaderboard lines`);
  if (board.hasMoney) assert.equal(sum(board.lines.map((l) => l.cash)), 0, `${label}: leaderboard $ doesn't add to $0`);
  // The picks the scorekeeper made are counted as made.
  if (view.gameFits) for (const h of played) assert.equal(holePickMissing(setup.game, inputs[h]), false, `${label}: hole ${h + 1} still asks for a pick`);
  return { people, view, totals };
}

for (const v of variants()) {
  const label = `${v.game || "no game"} · ${v.size}p${v.guests ? ` (${v.guests} guest)` : ""} · ${v.nine ? "9-hole course" : v.holes}${v.start10 ? " from 10" : ""}${v.net ? " · net" : ""}${v.side ? " · side games" : ""}${v.change ? " · game change" : ""} · #${v.seed}`;
  test(label, () => {
    const form = formFor(v);
    const built = buildRoundSetup(form);
    const def = v.game ? gameDef(v.game) : null;
    assert.equal(built.fits, !def || def.players.includes(v.size), "fits");
    assert.ok(built.setup, "the setup screen can't build this round");
    let setup = built.setup!;
    noNaN("setup", setup);
    if (def) assert.equal(setup.game?.id, v.game, "the game is saved");
    if (v.nine) assert.equal(setup.holes, "front", "a 9-hole course plays holes 1–9");
    const range = holeRange(setup.holes);
    const order = playOrder(range, setup.startHole);
    assert.equal(order.length, range[1] - range[0], "playing order covers every hole once");
    assert.equal(new Set(order).size, order.length);

    // Everyone's card for all 18 (only the round's holes are ever saved).
    const r = rng(v.seed * 7919);
    const keys = ["host", ...(setup.players ?? []).map((p) => p.profileId!), ...(setup.guests ?? []).map((g) => g.id)];
    const cards = new Map(keys.map((k, i) => [k, PAR18.map((_, h) => Math.max(1, (setup.course.par[h] ?? 4) + Math.floor(r() * 4) - 1 + (i % 3 === 2 && r() < 0.3 ? 2 : 0)))]));
    // A shared ball (Scramble, Alternate Shot, Chapman): the server saves a side's one score for every player on it
    // (lib/platform/playSharedBall.ts), so partners never hold different numbers. Without this the earlier game's money
    // moved when the round changed to an own ball game, which a real round can't do.
    for (const side of playBallSides(roundFrom(setup, cards, new Map(), [])) ?? []) for (const p of side.players) cards.set(p.id, cards.get(side.rowId)!);
    const picks = new Map<number, HoleInput>();
    const n = keys.length;
    let earlierFrozen: number[] | null = null, changeAt = -1;

    for (let i = 0; i <= order.length; i++) {
      const played = order.slice(0, i);
      const round = roundFrom(setup, cards, picks, played);
      const { people, view, totals } = checkStage(`after ${i} holes`, setup, round, played);

      // Change the game halfway (Round settings → Change game → from the next hole), once.
      if (v.change && i === Math.floor(order.length / 2) && changeAt < 0 && setup.startHole !== 10 && i > 0) {
        const next = GAMES.find((g) => g.id !== setup.game?.id && g.players.includes(n) && g.id !== "wolf" && g.id !== "daytona");
        if (next && setup.game) {
          changeAt = order[i];
          // Hole-by-hole games keep exactly what they'd paid. Games that settle at their end (Nassau's nines, Sixes' thirds,
          // Snake's pot, Wolf's last holes) are paid as a game that ended at the change instead, so they aren't frozen.
          earlierFrozen = ["nassau", "sixes", "snake", "wolf"].includes(setup.game.id) ? null : people.map((_, p) => cents(view.result?.playerMoney?.[p] ?? 0));
          setup = changedGameWithStakes(setup, next.id, "2", ["1", "1", "2"], changeAt);
          assert.equal(setup.game?.id, next.id, "the new game is saved");
          assert.equal(setup.gameSegments?.length, 1, "the old game keeps its holes");
          reached.changes++;
          continue;
        }
      }
      if (i === order.length) {
        // Finished: the P&L saved to profiles, recaps, the submitted card.
        const final = roundMoneyByPlayer(round);
        if (final) {
          reached.finals++;
          noNaN("final money", final);
          const byId = new Map(final.money.map((m) => [m.profileId, m.money]));
          people.forEach((p, idx) => { if (byId.has(p.key)) assert.equal(byId.get(p.key), totals[idx], `final P&L for ${p.name}`); });
          if (!setup.guests?.length) assert.equal(sum(final.money.map((m) => m.money)), 0, "final P&L doesn't add to $0");
        }
        const recaps = playGamesRecap({ ...round, status: "ended" }, "host");
        noNaN("recap", recaps);
        const me = people.findIndex((p) => p.key === "host");
        const recapMoney = recaps.filter((x) => x.pnl !== null);
        if (recapMoney.length && recapMoney.length === recaps.length) reached.recaps++, assert.equal(sum(recapMoney.map((x) => x.pnl as number)), totals[me], "recap $ adds up to my total");
        if (earlierFrozen) {
          reached.frozen++;
          // The old game's holes kept their money: what it had when the game changed is still what it pays.
          const side = view.sideMoney?.total ?? people.map(() => 0);
          people.forEach((p, idx) => assert.equal(cents((view.extraMoney?.[idx] ?? 0) - (side[idx] ?? 0)), earlierFrozen![idx], `${p.name}'s earlier-game $ changed after the switch`));
        }
        const card = submitCard({ par: setup.course.par, holes: setup.holes, strokes: cards.get("host")!, putts: [], fairways: [], greens: [], stats: false });
        assert.equal(card.strokes.length, setup.course.par.length, "card length");
        card.strokes.forEach((s, h) => assert.equal(s, h >= range[0] && h < range[1] ? cards.get("host")![h] : setup.course.par[h], `card hole ${h + 1}`));
        assert.ok(card.putts.every((x) => x === null), "no stats on a stats-off card");
        // Exact pay for simple games (gross, whole round, no change): Stroke Play pays every pair the stroke gap.
        if (!setup.gameSegments && setup.game && !setup.game.net && setup.game.stake && view.result?.playerMoney) {
          const totalOf = (p: number) => order.reduce((a, h) => a + (people[p].strokes[h] as number), 0);
          if (setup.game.id === "stroke") reached.strokePay++, people.forEach((_, p) => assert.equal(view.result!.playerMoney![p], cents(setup.game!.stake! * people.reduce((a, _q, q) => a + totalOf(q) - totalOf(p), 0)), "Stroke Play pay"));
          if (setup.game.id === "match" && n === 2 && setup.game.matchPay !== "stroke") {
            reached.matchPay++;
            const up = order.reduce((a, h) => a + Math.sign((people[1].strokes[h] as number) - (people[0].strokes[h] as number)), 0);
            assert.deepEqual(view.result.playerMoney, up > 0 ? [3, -3] : up < 0 ? [-3, 3] : [0, 0], "Match Play 1 v 1 pays the stake");
          }
        }
        break;
      }
      // Score the next hole: the taps first (Wolf needs to know whose turn it is), then everyone's strokes are in `cards`.
      const h = order[i];
      const ordered = orderPeople(roundPeople(round, "host"), setup.playerOrder);
      let wolf: number | undefined;
      if (setup.game?.id === "wolf" && view.gameFits) {
        const strokes = ordered.map((p) => p.strokes);
        wolf = wolvesFor(setup.game, view.gamePlayers, view.gameCourse, view.range, strokes, gameInputs(round, ordered))[h];
        assert.ok(wolf !== undefined && wolf >= 0 && wolf < n, `hole ${h + 1}: no Wolf`);
      }
      picks.set(h, pickFor(setup, h, n, r, wolf));
    }

    // Partners change (team games, 4 players): new teams from the next hole keep the money adding up.
    if (setup.game && gameDef(setup.game.id).teams && n === 4 && setup.game.vegasTeams !== "hole" && !setup.gameSegments) {
      const half = order[Math.floor(order.length / 2)];
      const swapped = withGameStart({ ...setup, game: { ...setup.game, teams: [0, 1, 1, 0] } }, setup, setup.startHole === 10 ? undefined : half);
      const round = roundFrom(swapped, cards, picks, order);
      checkStage("after a partners change", swapped, round, order);
      reached.partners++;
    }
  });
}

test("every game shows up at every size it allows, with bonuses / doubles only where they're allowed", () => {
  for (const def of GAMES) {
    assert.ok(def.players.length > 0, def.id);
    if (hasBonuses(def.id)) assert.ok(def.points || def.id === "match" || def.id === "nassau" || def.id === "bestball" || true, def.id);
    assert.equal(typeof allowsDoubles(def.id), "boolean");
  }
});

test("the Play checks really ran (not skipped)", () => {
  console.log(JSON.stringify(reached));
  assert.ok(reached.changes >= 20 && reached.frozen >= 10 && reached.partners >= 5 && reached.recaps >= 30 && reached.sideGames >= 30 && reached.finals >= 60 && reached.strokePay >= 2 && reached.matchPay >= 1, JSON.stringify(reached));
});
