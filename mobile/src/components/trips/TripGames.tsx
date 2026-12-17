import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { roundDay } from "@/lib/platform/golfTab";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { GAMES, gameDef, type GameId, type GameResult } from "@/lib/platform/roundGames";
import { gameConfigFrom, gameFormOf, gameOptionsOf } from "@/lib/platform/roundSetupForm";
import { groupPnl, myTripMoney, noTripGames, organizerGames as fromOrganizer, tripGameResult, tripGameSettled, tripGamesHidden, type TripGame } from "@/lib/platform/tripGames";
import { GameOptionsForm, type GameForm } from "~/components/setup/GameOptionsForm.tsx";
import { GamePicker } from "~/components/setup/GamePicker.tsx";
import { useTripGames } from "~/lib/useTripGames.ts";
import { SymbolView } from "expo-symbols";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import { GlassSegments } from "./GlassSegments.tsx";
import { TripSkins } from "./TripSkinsCard.tsx";
import { TripSideGames } from "./TripSideGames.tsx";
import type { SideKind } from "@/lib/platform/tripSideGames";
import { useSideDistances } from "~/lib/useSideDistances.ts";
import { skinsCards } from "@/lib/platform/tripSkins";

/**
 * Golf → Games in the app (website GolfTripGames, project_specs.md Golf Trips part 2d slice 2): games with the people in
 * my group, saved on the trip (supabase/golf_trip_games.sql) through /api/golf-trips/<trip>/games, so every phone in the
 * group sees the same games and picks. Same scoring as Play (`scoreGame`). The organizer's games for each round are made
 * for my group once (the database keeps one copy however many phones open it). Refreshes every 15s and on return to the app.
 */

export type TripGamesContext = { tripId: string; meId: string; group: { profileId: string; name: string; photoUrl?: string | null }[]; organizerGames: Record<string, GameId[]> | undefined };
/** `comp`: the round's competition settings, so games that clash with the trip are left out (owner 2026-12-10). */
type RoundInfo = { number: number; date?: string; course?: string; comp?: { format?: string; matchType?: string } | null };
const firstName = (name: string) => name.split(/\s+/)[0];
const uuid = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); });
const moneyText = (n: number) => (n === 0 ? "$0" : `${n > 0 ? "+" : "−"}$${Math.abs(n) % 1 ? Math.abs(n).toFixed(2) : Math.abs(n)}`);

/**
 * Golf → Games (owner 2026-12-02): a simple P&L and game update page. New game / Edit open Play's own options right
 * here (no new page); the hole picks (Wolf partner, Vegas pairs, Daytona…) are made on the scorecard where scores go
 * in. Games are saved on the trip (supabase/golf_trip_games.sql + golf_trip_games_config.sql), so every phone in the
 * group sees the same games, and scored by Play's `scoreGame`. The organizer's games for each round are made for my
 * group once.
 */
export function TripGames({ match, rounds, saved, roundLive = false, manager = false, sideGames = [], sideOnRound }: { match: GolfMatchPreview; rounds: RoundInfo[]; saved: TripGamesContext; /** The shown round is being played now (Skins → Active). */ roundLive?: boolean;
  manager?: boolean; /** Longest Drive / Closest to the Pin on for any round. */ sideGames?: SideKind[];
  /** Whether a side game is on for one round (owner 2026-12-16: per round). */ sideOnRound?: (round: number, kind: SideKind) => boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const me = saved.group.find((p) => p.profileId === saved.meId)?.name ?? "You";
  const group = [me, ...saved.group.map((p) => p.name).filter((n) => n !== me)];
  const { games, loaded, error, send } = useTripGames(saved.tripId);
  const profileOf = (name: string) => saved.group.find((p) => p.name === name)?.profileId ?? "";
  const create = (game: TripGame) => send({ action: "create", round: game.round, requestId: uuid(),
    game: { gameType: game.config.id, net: game.config.net, birdiesDouble: game.config.birdiesDouble, ...(game.config.teams ? { teams: game.config.teams } : {}),
      players: game.players.map(profileOf), config: game.config } });

  // Organizer → Games: the games put on each round show up for my group, ready to play (asked for once per phone visit).
  const asked = useRef(new Set<string>());
  const wanted = fromOrganizer(saved.organizerGames, group, games, (n) => rounds.find((r) => r.number === n)?.comp ?? null);
  const wantedKey = wanted.map((g) => g.key).join(",");
  useEffect(() => {
    if (!loaded) return;
    for (const g of wanted.filter((g) => !asked.current.has(g.key))) { asked.current.add(g.key); void create(g); }
  }, [wantedKey, loaded]); // eslint-disable-line react-hooks/exhaustive-deps -- runs when the organizer's list (or what's already made) changes

  const [view, setView] = useState<"Active" | "Settled">("Active");
  const side = useSideDistances(saved.tripId, sideGames.length > 0);
  const [panel, setPanel] = useState<null | { edit?: TripGame }>(null);
  const visible = games.filter((g) => g.players.includes(me) && tripGameSettled(match, g) === (view === "Settled"));
  const results = visible.map((g) => tripGameResult(match, g));
  // The group's P&L across these games (owner 2026-12-10), best first; the game cards fold under it.
  const pnl = groupPnl(group, visible, results);
  const hasMoney = results.some((r) => r?.playerMoney);
  const roundList = rounds.length ? rounds : [{ number: match.round, date: match.roundDate, course: match.course }];

  return (
    <View style={{ gap: 14 }}>
      {/* Active / Settled (owner 2026-12-16): the same glass slider as the Golf tab's Team / Indi. */}
      <GlassSegments role="radio" label="Game status" value={view} onPress={setView} items={[{ id: "Active", text: "Active" }, { id: "Settled", text: "Settled" }]} />
      {!panel && <TripSkins key={view} cards={skinsCards(match)} view={view} liveRound={roundLive ? match.round : null}
        courseOf={(n) => { const c = roundList.find((r) => r.number === n)?.course; return c ? courseDisplayName(c) : undefined; }} />}
      {!panel && sideGames.length > 0 && <TripSideGames kinds={sideGames} distances={side.distances} view={view} liveRound={roundLive ? match.round : null} manager={manager}
        rounds={roundList.map((r) => ({ number: r.number, course: r.course ? courseDisplayName(r.course) : undefined, par: r.number === match.round ? match.par : match.roundStandings?.find((x) => x.round === r.number)?.par ?? [] }))}
        onRound={sideOnRound} onClear={(d) => void side.save(d.round, d.hole, d.kind, d.profileId, null)} />}
      {!panel && side.error && <Text style={styles.error} accessibilityRole="alert">{side.error}</Text>}
      <View style={styles.head}>
        <Text style={styles.heading} accessibilityRole="header">Group Games</Text>
        {!panel && <Pressable accessibilityRole="button" accessibilityLabel="New game" onPress={() => setPanel({})} hitSlop={6} style={({ pressed }) => [styles.newButton, pressed && { opacity: 0.8 }]}>
          <SymbolView name="plus" size={14} weight="semibold" tintColor={colors.avatarGold} /><Text style={styles.newText}>New Game</Text>
        </Pressable>}
      </View>
      {panel && <GameSetup key={panel.edit?.key ?? "new"} group={group} rounds={roundList} current={match.round} edit={panel.edit}
        onCancel={() => setPanel(null)}
        onSave={async (game, changed) => {
          const ok = panel.edit
            ? await send({ action: "update", gameId: panel.edit.key, patch: { config: game.config, ...(game.config.teams ? { teams: game.config.teams } : {}), ...(changed.order ? { players: game.players.map(profileOf) } : {}) } })
            : await create(game);
          if (ok) { setPanel(null); setView("Active"); }
        }} />}
      {/* P&L leaderboard: everyone's $ across these games, best first. */}
      {!panel && hasMoney && <GoldBox style={styles.card} accessibilityLabel="P&L">
        <Text style={styles.label}>P&amp;L</Text>
        {pnl.map((row, i) => <View key={row.name} style={[styles.pnlRow, row.name === me && styles.pnlMe]}>
          <Text style={styles.pnlPos}>{i > 0 && pnl[i - 1].money === row.money ? "" : i + 1}</Text>
          <Text style={styles.standingName} numberOfLines={1}>{row.name}</Text>
          <Text style={[styles.standingValue, row.money > 0 && styles.up, row.money < 0 && styles.down]}>{moneyText(row.money)}</Text>
        </View>)}
      </GoldBox>}
      {!loaded && !error && <Text style={styles.empty}>Loading…</Text>}
      {loaded && !visible.length && !panel && <Text style={styles.emptyLine}>{view === "Settled" ? "No settled games." : "No games."}</Text>}
      {/* Simpler games (owner 2026-12-16): the cards show straight away. */}
      {!panel && visible.map((game, i) => (
        <GameCard key={game.key} game={game} result={results[i]} me={me}
          onEdit={view === "Active" ? () => setPanel({ edit: game }) : undefined}
          onRemove={view === "Active" && game.mine !== false ? () => void send({ action: "delete", gameId: game.key }) : undefined} />
      ))}
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
    </View>
  );
}

/** A game: name, my money, the standings. Minimal words. */
function GameCard({ game, result, me, onEdit, onRemove }: { game: TripGame; result: GameResult | null; me: string; onEdit?: () => void; onRemove?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const def = gameDef(game.config.id);
  const mine = myTripMoney(result, game.players, me);
  return <GoldBox style={styles.card} accessibilityLabel={def.name}>
    <View style={styles.cardHead}>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{def.name}</Text>
        <Text style={styles.small}>Round {game.round}</Text>
      </View>
      {mine !== null && <Text style={[styles.cardMoney, mine > 0 && styles.up, mine < 0 && styles.down]}>{moneyText(mine)}</Text>}
    </View>
    {result ? <Standings result={result} /> : <Text style={styles.small}>{game.players.map(firstName).join(" · ")}</Text>}
    {(onEdit || onRemove) && <View style={styles.cardActions}>
      {onEdit && <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${def.name}`} onPress={onEdit} style={styles.smallButton}><Text style={styles.smallButtonText}>Edit</Text></Pressable>}
      {onRemove && <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${def.name}`} onPress={onRemove} style={styles.smallButton}><Text style={styles.smallButtonText}>Remove</Text></Pressable>}
    </View>}
  </GoldBox>;
}

function Standings({ result }: { result: GameResult }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.standings} accessibilityLabel={result.title}>
    {result.standings.map((s, i) => <View key={i} style={styles.standingRow}>
      <Text style={styles.standingName} numberOfLines={1}>{s.label}</Text>
      <Text style={styles.standingValue}>{s.value}{s.money !== undefined ? `${s.value ? " · " : ""}${moneyText(s.money)}` : ""}</Text>
    </View>)}
    {result.note && <Text style={styles.small}>{result.note}</Text>}
  </View>;
}

/**
 * New game / Edit, right on the Games screen (owner 2026-12-02): round, players, the game (Play's list as pills), then
 * Play's options panel (Team / Bet). Edit keeps the round and players; the order can change until a hole has a pick.
 */
function GameSetup({ group, rounds, current, edit, onCancel, onSave }: { group: string[]; rounds: RoundInfo[]; current: number; edit?: TripGame;
  onCancel: () => void; onSave: (game: TripGame, changed: { order: boolean }) => Promise<void> }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [roundIndex, setRoundIndex] = useState(Math.max(0, rounds.findIndex((r) => r.number === (edit?.round ?? current))));
  const round = rounds[roundIndex] ?? rounds[0];
  const [players, setPlayers] = useState<string[]>(edit?.players ?? group);
  const [gameId, setGameId] = useState<GameId | "">(edit?.config.id ?? "");
  const [form, setForm] = useState<GameForm | null>(() => (edit ? gameFormOf(edit.config, edit.players.length) : null));
  const [saving, setSaving] = useState(false);
  const def = gameId ? gameDef(gameId) : null;
  const fits = Boolean(def && def.players.includes(players.length));
  const locked = Boolean(edit?.inputs.some((i) => i && Object.keys(i).length));
  const toggle = (name: string) => { setPlayers((list) => (list.includes(name) ? list.filter((n) => n !== name) : group.filter((n) => list.includes(n) || n === name))); setForm((f) => f && { ...f, teams: [] }); };
  const pickGame = (id: GameId | "") => {
    setGameId(id);
    setForm(id ? { options: gameOptionsOf(null, id), stake: "", nassau: ["", "", ""], teams: players.map((_, i) => (i < players.length / 2 ? 0 : 1)), teamNames: ["", ""] } : null);
  };
  const teams = form && form.teams.length === players.length ? form.teams : players.map((_, i) => (i < players.length / 2 ? 0 : 1));
  const save = async () => {
    if (!def || !fits || !form) return;
    setSaving(true);
    const config = gameConfigFrom(def.id, form.options, form.stake, form.nassau, def.teams ? { teams, teamNames: form.teamNames } : undefined);
    await onSave({ key: edit?.key ?? `${Date.now()}`, round: round.number, players, inputs: edit?.inputs ?? [], started: true, config }, { order: Boolean(edit && edit.players.join() !== players.join()) });
    setSaving(false);
  };
  return <GoldBox style={styles.card} accessibilityLabel={edit ? "Edit game" : "New game"}>
    {!edit && <>
      <Step label={`${round.date ? `${roundDay(round.date)} · ` : ""}Round ${round.number}`} value={courseDisplayName(round.course) || "Course TBD"} prev={roundIndex > 0} next={roundIndex < rounds.length - 1}
        onPrev={() => setRoundIndex(roundIndex - 1)} onNext={() => setRoundIndex(roundIndex + 1)} name="round" />
      <Text style={styles.label}>Players</Text>
      {group.map((name, i) => {
        const on = players.includes(name);
        return <Pressable key={name} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: i === 0 }} disabled={i === 0} onPress={() => toggle(name)} style={styles.playerRow}>
          <View style={[styles.box, on && styles.on]}>{on && <Text style={styles.onText}>✓</Text>}</View>
          <Text style={styles.standingName}>{name}{i === 0 ? "  (You)" : ""}</Text>
        </Pressable>;
      })}
      <Text style={styles.label}>Game</Text>
      {noTripGames(round.comp) && <Text style={styles.small}>No games this round.</Text>}
      <GamePicker inline hide={[...tripGamesHidden(round.comp), ...GAMES.filter((g) => !g.players.includes(players.length)).map((g) => g.id)]} gameId={gameId} playerCount={players.length} onPick={pickGame} />
    </>}
    {edit && def && <Text style={styles.cardTitle}>{def.name}</Text>}
    {def && !fits && <Text style={styles.error}>{def.name}: {def.players.join(", ")} players.</Text>}
    {def && fits && form && <GameOptionsForm gameId={def.id} names={players.map(firstName)} form={{ ...form, teams }} onForm={(part) => setForm({ ...form, ...part })}
      order={locked ? undefined : { people: players.map((n) => ({ key: n, name: n })), onOrder: setPlayers }} />}
    <View style={styles.cardActions}>
      <Pressable accessibilityRole="button" onPress={onCancel} style={[styles.secondary, { flex: 1 }]}><Text style={styles.secondaryText}>Cancel</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={!fits || !form || saving} onPress={() => void save()} style={[styles.primary, { flex: 1 }, (!fits || !form || saving) && styles.dim]}>
        <Text style={styles.primaryText}>{edit ? "Save" : "Add Game"}</Text>
      </Pressable>
    </View>
  </GoldBox>;
}

function Step({ label, value, prev, next, onPrev, onNext, name }: { label: string; value: string; prev: boolean; next: boolean; onPrev: () => void; onNext: () => void; name: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.stepBox}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Previous ${name}`} disabled={!prev} onPress={onPrev} style={styles.stepButton}><Text style={[styles.arrow, !prev && styles.dim]}>‹</Text></Pressable>
    <View style={{ flex: 1, alignItems: "center" }} accessibilityLiveRegion="polite"><Text style={styles.small}>{label}</Text><Text style={styles.cardTitle} numberOfLines={1}>{value}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Next ${name}`} disabled={!next} onPress={onNext} style={styles.stepButton}><Text style={[styles.arrow, !next && styles.dim]}>›</Text></Pressable>
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 14, minHeight: 56 },
  switch: { flexDirection: "row", marginHorizontal: gutter, borderBottomWidth: 1, borderBottomColor: colors.boardBorderSoft },
  switchItem: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderTopLeftRadius: radius.control, borderTopRightRadius: radius.control },
  switchText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardInk },
  on: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  onText: { color: colors.maroon900, fontFamily: fonts.bold },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginHorizontal: gutter },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  newButton: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.avatarGold },
  newText: { fontFamily: fonts.capsBold, fontSize: 14, color: colors.avatarGold },
  empty: { marginHorizontal: gutter, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk, textAlign: "center", paddingVertical: 12 },
  error: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 13, color: colors.errorOnMaroon },
  card: { marginHorizontal: gutter, padding: 14, gap: 8, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  label: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  smallButton: { minHeight: 32, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, justifyContent: "center" },
  smallButtonText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.boardInk },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepBox: { flexDirection: "row", alignItems: "center", padding: 6, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft },
  stepButton: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  stepText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  arrow: { fontFamily: fonts.bold, fontSize: 28, color: colors.goldBright },
  dim: { opacity: 0.35 },
  standings: { gap: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  standingRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 3 },
  standingName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  standingValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
  teamRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  arrowButton: { width: minTap, height: 36, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  arrowText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  primary: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.maroon900 },
  secondary: { minHeight: 50, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  cardActions: { flexDirection: "row", gap: 8, justifyContent: "flex-end", marginTop: 4 },
  cardMoney: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, fontVariant: ["tabular-nums"] },
  groupRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginHorizontal: gutter },
  groupPerson: { alignItems: "center", gap: 4, width: 56 },
  groupName: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  pnlRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5, paddingHorizontal: 6, borderRadius: 8 },
  pnlMe: { backgroundColor: "rgba(201,168,110,0.14)" },
  pnlPos: { width: 18, fontFamily: fonts.bold, fontSize: 13, color: colors.boardGold, fontVariant: ["tabular-nums"] },
  pnl: { marginHorizontal: gutter, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  pnlValue: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  up: { color: colors.tripPlayInk },
  down: { color: colors.tripSit },
  playerRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: minTap },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  heading: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 28, color: colors.white },
  emptyLine: { marginHorizontal: gutter, fontFamily: fonts.capsSemibold, fontSize: 14, lineHeight: 20, color: colors.cream },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
