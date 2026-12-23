import { Avatar } from "~/components/Avatar.tsx";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { allowsDoubles, gameDef, type GameConfig, type HoleInput } from "@/lib/platform/roundGames";
import { snakeList, toggleChoice, withSnakePutt, withVegasLeft, withDaytonaLeft, withDaytonaMiddle, withDouble, withSidePick, withWolfPick, wolfView } from "@/lib/platform/roundScoring";
import { sideGamesOn, type SideGames } from "@/lib/platform/sideGames";
import { colors, fonts, minTap, radius, withAlpha } from "~/lib/theme.ts";

const tap = () => { Haptics.selectionAsync().catch(() => {}); };

/**
 * A hole's game taps under the score boxes (website HolePicks / Double bet / SidePick): the Wolf's partner (one row,
 * Lone Wolf last), Daytona spots, Bingo Bango Bongo, Snake, Double bet, and greenie / longest drive / closest to the pin.
 * Tap the chosen one again to clear it. Every change goes through the shared rules (lib/platform/roundScoring.ts).
 */
export function HoleGame({ game, gameFits, sideGames, hole, range, par, names, input, onChange, locked, wolf, photos }: {
  game: GameConfig | null; gameFits: boolean; sideGames: SideGames | undefined; hole: number; range: [number, number]; par: number[];
  names: string[]; input: HoleInput; onChange: (next: HoleInput) => void; locked: boolean;
  /** Wolf: who is the Wolf on this hole (Who's Losing can change the rotation on the last holes). */
  wolf?: number;
  /** Each player's profile photo (by position) for the pick buttons; none = the default picture (owner 2026-12-02). */
  photos?: (string | null | undefined)[];
}) {
  const kind = game && gameFits ? (game.id === "vegas" && game.vegasTeams === "hole" ? "vegas" : game.id === "snake" && game.snakeTrack === "stats" ? undefined : gameDef(game.id).holeInput) : undefined;
  const sides = sideGamesOn(sideGames, hole, par);
  const doubles = !!game?.doubles && gameFits && allowsDoubles(game.id);
  if (!kind && !doubles && !sides.length) return null;
  return (
    <View style={styles.wrap} pointerEvents={locked ? "none" : "auto"}>
      {kind === "wolf" && <Wolf hole={hole} range={range} names={names} input={input} onChange={onChange} wolf={wolf} photos={photos} />}
      {kind === "daytona" && (
        <>
          <PickRow label="Middle" names={names} chosen={input.daytona?.middle} onPick={(i) => onChange(withDaytonaMiddle(input, names.length, i))} />
          {input.daytona && (
            <PickRow label="Left Pair" names={names} only={names.map((_, i) => i).filter((i) => i !== input.daytona!.middle)}
              isOn={(i) => input.daytona!.left.includes(i)} onPick={(i) => onChange(withDaytonaLeft(input, names.length, i))} />
          )}
        </>
      )}
      {kind === "bbb" && (["bingo", "bango", "bongo"] as const).map((key) => (
        <PickRow key={key} label={key === "bingo" ? "Bingo (First On)" : key === "bango" ? "Bango (Closest)" : "Bongo (First In)"} names={names}
          chosen={input.bbb?.[key]} onPick={(i) => onChange({ ...input, bbb: { ...input.bbb, [key]: toggleChoice(input.bbb?.[key], i) } })} />
      ))}
      {kind === "vegas" && (
        <PickRow label="Left Pair" names={names} isOn={(i) => (input.vegasLeft ?? []).includes(i)} onPick={(i) => onChange(withVegasLeft(input, i))} />
      )}
      {kind === "snake" && (
        <PickRow label="3-Putts" names={names} isOn={(i) => snakeList(input).includes(i)} onPick={(i) => onChange(withSnakePutt(input, i))} />
      )}
      {doubles && (
        <Pressable accessibilityRole="button" accessibilityState={{ selected: input.doubled === true }} onPress={() => { tap(); onChange(withDouble(input)); }}
          // A card like the Wolf card above it (owner 2026-12-09: the outlined button looked like it hung over the card).
          style={({ pressed }) => [styles.card, styles.double, input.doubled && styles.columnOn, pressed && { opacity: 0.7 }]}>
          <Text style={styles.cardTitle}>Double Bet</Text>
          <Text style={[styles.doubleText, input.doubled && styles.doubleTextOn]}>{input.doubled ? "×2" : "Off"}</Text>
        </Pressable>
      )}
      {sides.map((side) => (
        <NameRow key={side} photos={photos} title={side === "greenie" ? "Greenie" : side === "longestDrive" ? "Longest Drive" : "Closest To The Pin"} names={names}
          chosen={input[side] as number | null | undefined} carryOver={side === "greenie"} onPick={(winner) => onChange(withSidePick(input, side, winner))} />
      ))}
    </View>
  );
}

/** "Cade is the Wolf": the other players as one row of columns, Lone Wolf last (website owner layout 2026-11-22). */
function Wolf({ hole, range, names, input, onChange, wolf, photos }: { hole: number; range: [number, number]; names: string[]; input: HoleInput; onChange: (next: HoleInput) => void; wolf?: number; photos?: (string | null | undefined)[] }) {
  const view = wolfView(hole, range, names, input.wolfPartner, wolf);
  return (
    <View style={styles.card} accessibilityLabel="Wolf partner">
      <Text style={styles.wolfLabel}>Wolf:</Text>
      <Text style={styles.wolfName}>{view.who}</Text>
      <View style={styles.columns}>
        {view.partners.map((i) => <Column key={i} label={names[i]} badge="" person={{ name: names[i], photo: photos?.[i] }} on={input.wolfPartner === i} onPress={() => onChange(withWolfPick(input, i))} />)}
        <Column label="Lone Wolf" badge="" on={input.wolfPartner === null} onPress={() => onChange(withWolfPick(input, null))} />
      </View>
    </View>
  );
}

/** A side game's winner: the group's names in a row (Greenie adds Carry over). */
function NameRow({ title, names, chosen, carryOver, onPick, photos }: { title: string; names: string[]; chosen: number | null | undefined; carryOver: boolean; onPick: (winner: number | null) => void; photos?: (string | null | undefined)[] }) {
  return (
    <View style={styles.card} accessibilityLabel={title}>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={styles.columns}>
        {names.map((name, i) => <Column key={i} label={name} badge="" person={{ name, photo: photos?.[i] }} on={chosen === i} onPress={() => onPick(i)} />)}
        {carryOver && <Column label="Carry Over" badge="→" on={chosen === null} onPress={() => onPick(null)} />}
      </View>
    </View>
  );
}

function Column({ label, badge, on, onPress, person }: { label: string; badge: string; on: boolean; onPress: () => void; person?: { name: string; photo?: string | null } }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={() => { tap(); onPress(); }} style={[styles.column, on && styles.columnOn]}>
      {person ? <View style={[styles.photoRing, on && styles.photoRingOn]}><Avatar name={person.name} photoUrl={person.photo} size={30} onLight /></View>
        : <View style={[styles.badge, on && styles.badgeOn]}><Text style={[styles.badgeText, on && styles.badgeTextOn]}>{badge}</Text></View>}
      <Text style={[styles.columnLabel, on && styles.columnLabelOn]} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

/** A labelled row of name buttons (Daytona, Bingo Bango Bongo, Snake). */
function PickRow({ label, names, chosen, only, isOn, onPick }: { label: string; names: string[]; chosen?: number; only?: number[]; isOn?: (i: number) => boolean; onPick: (i: number) => void }) {
  const list = only ?? names.map((_, i) => i);
  return (
    <View style={styles.pickRow} accessibilityLabel={label}>
      <Text style={styles.pickLabel}>{label}</Text>
      <View style={styles.pickButtons}>
        {list.map((i) => {
          const on = isOn ? isOn(i) : chosen === i;
          return (
            <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onPick(i); }} style={[styles.pick, on && styles.pickOn]}>
              <Text style={[styles.pickText, on && styles.pickTextOn]}>{names[i]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Cream scoring sheet colors (website GolfTripScoring: maroon ink on cream, maroon fill when chosen).
const styles = StyleSheet.create({
  wrap: { gap: 10 },
  card: { gap: 6, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.sheetInk },
  cardHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.sheetMuted },
  wolfLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.sheetMuted },
  wolfName: { fontFamily: fonts.bold, fontSize: 20, color: colors.sheetInk },
  columns: { flexDirection: "row", marginTop: 4 },
  column: { flex: 1, minHeight: 64, alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 6, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.sheetLine },
  columnOn: { backgroundColor: withAlpha(colors.ink, 0.06) },
  badge: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.sheetLine, alignItems: "center", justifyContent: "center" },
  badgeOn: { backgroundColor: colors.sheetInk, borderColor: colors.sheetInk },
  photoRing: { borderRadius: 18, borderWidth: 2, borderColor: "transparent" },
  photoRingOn: { borderColor: colors.sheetInk },
  badgeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.sheetInk },
  badgeTextOn: { color: colors.sheetTop },
  columnLabel: { fontFamily: fonts.regular, fontSize: 12, textAlign: "center", color: colors.sheetMuted },
  columnLabelOn: { fontFamily: fonts.semibold, color: colors.sheetInk },
  double: { minHeight: minTap + 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  doubleText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.sheetMuted },
  doubleTextOn: { fontFamily: fonts.bold, color: colors.sheetInk },
  pickRow: { gap: 6 },
  pickLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.8, color: colors.sheetMuted },
  pickButtons: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pick: { minHeight: 40, paddingHorizontal: 12, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  pickOn: { backgroundColor: colors.sheetInk, borderColor: colors.sheetInk },
  pickText: { fontFamily: fonts.bold, fontSize: 14, color: colors.sheetInk },
  pickTextOn: { color: colors.sheetTop },
});
