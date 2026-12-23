import { createContext, useContext, useMemo, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from "react";
import { Animated, Dimensions, PanResponder, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import type { HomeRosterPlayer } from "@/lib/platform/homeRoster";
import { Avatar } from "~/components/Avatar.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Trip Home → Teams (owner 2026-12-20): the organizer drags a player by the grip on their row to either team, or off
 * their team. Everything that moves is drawn on its own layer above the page (TeamDragArea), so the rows never redraw
 * and the page can't scroll under the finger; both teams show as big boxes, so the lists never have to be scrolled to.
 */
export type DropTeam = 0 | 1 | null;
type Team = { name: string; color: string; text: string };
type Held = { player: HomeRosterPlayer; from: DropTeam; teams: Team[]; onPlace: (team: DropTeam) => void };
/** `x` / `y` = the layer's screen corner; `top` = the boxes' top inside it. */
type Drag = Held & { x: number; y: number; width: number; top: number };

const BOX = 120, OFF = 56, GAP = 12, NEAR = 16, GHOST = 200;
type Layer = { start: (held: Held, x: number, y: number) => void; move: (x: number, y: number) => void; end: (dropped: boolean) => void };
const LayerContext = createContext<Layer | null>(null);
const DraggingContext = createContext(false);

export function TeamDragArea({ children }: { children: ReactNode }) {
  // Base color follows the trip (green, or maroon on Maroon Masters); gold and ivory are shared.
  const page = { backgroundColor: useTripColors().page };
  const root = useRef<ComponentRef<typeof View>>(null);
  const ghost = useRef(new Animated.ValueXY()).current;
  const now = useRef<{ drag: Drag | null; over: DropTeam | undefined; holding: boolean; finger: { x: number; y: number }; from: { x: number; y: number }; moved: boolean }>({ drag: null, over: undefined, holding: false, finger: { x: 0, y: 0 }, from: { x: 0, y: 0 }, moved: false }).current;
  const [drag, setDrag] = useState<Drag | null>(null);
  // undefined = over nothing (letting go there changes nothing).
  const [over, setOver] = useState<DropTeam | undefined>(undefined);

  const layer = useMemo<Layer>(() => {
    const follow = () => {
      const d = now.drag;
      if (!d) return;
      const x = now.finger.x - d.x, y = now.finger.y - d.y;
      ghost.setValue({ x: Math.max(8, Math.min(d.width - GHOST - 8, x - GHOST / 2)), y: y - 58 });
      const inBoxes = y >= d.top - NEAR && y <= d.top + BOX + GAP / 2, inOff = d.from !== null && y > d.top + BOX + GAP / 2 && y <= d.top + BOX + GAP + OFF + NEAR;
      // The boxes can open right under the finger: nothing is picked until it has really moved.
      now.moved ||= Math.hypot(now.finger.x - now.from.x, now.finger.y - now.from.y) > 24;
      const spot: DropTeam | undefined = !now.moved ? undefined : inBoxes ? (x < d.width / 2 ? 0 : 1) : inOff ? null : undefined;
      const next = spot === d.from ? undefined : spot;
      if (next === now.over) return;
      now.over = next;
      setOver(next);
      if (next !== undefined) Haptics.selectionAsync().catch(() => {});
    };
    return {
      start: (held, x, y) => {
        now.holding = true; now.over = undefined; now.finger = { x, y }; now.from = { x, y }; now.moved = false;
        root.current?.measureInWindow((rx, ry, width, height) => {
          if (!now.holding) return;
          const total = BOX + (held.from === null ? 0 : GAP + OFF);
          // In the middle of the screen (owner 2026-12-20), kept inside the page.
          now.drag = { ...held, x: rx, y: ry, width, top: Math.max(16, Math.min(height - total - 16, (Dimensions.get("window").height - total) / 2 - ry)) };
          Haptics.selectionAsync().catch(() => {});
          follow();
          setDrag(now.drag);
        });
      },
      move: (x, y) => { now.finger = { x, y }; follow(); },
      end: (dropped) => {
        const { drag: d, over: team } = now;
        now.holding = false; now.drag = null; now.over = undefined;
        setDrag(null); setOver(undefined);
        if (!dropped || !d || team === undefined) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        d.onPlace(team);
      },
    };
  }, [ghost, now]);

  return <View ref={root} collapsable={false} style={styles.area}>
    <LayerContext.Provider value={layer}><DraggingContext.Provider value={drag !== null}>{children}</DraggingContext.Provider></LayerContext.Provider>
    {drag && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim]}>
      <View style={[styles.boxes, { top: drag.top }]}>
        {drag.teams.map((team, t) => <View key={t} style={[styles.box, { backgroundColor: team.color }, drag.from === t && styles.current, over === t && styles.on]}>
          <Text style={[styles.boxName, { color: team.text }]} numberOfLines={2}>{team.name}</Text>
        </View>)}
      </View>
      {drag.from !== null && <View style={[styles.off, page, { top: drag.top + BOX + GAP }, over === null && styles.on]}><Text style={styles.offText}>Not On A Team</Text></View>}
      <Animated.View style={[styles.ghost, page, { transform: ghost.getTranslateTransform() }]}>
        <Avatar name={drag.player.name} photoUrl={drag.player.avatarUrl} size={28} />
        <Text style={styles.ghostName} numberOfLines={1}>{drag.player.name}</Text>
      </Animated.View>
    </View>}
  </View>;
}

/** The page's ScrollView, held still while a player is being dragged. */
export function TeamDragScrollView(props: ComponentProps<typeof ScrollView>) {
  const dragging = useContext(DraggingContext);
  return <ScrollView {...props} scrollEnabled={!dragging} />;
}

/** The handle over a row's right edge (the row itself keeps its tap and press-and-hold). VoiceOver gets one action per place. */
export function TeamGrip({ player, from, teams, onPlace }: Held) {
  const layer = useContext(LayerContext);
  const latest = useRef({ layer, held: { player, from, teams, onPlace } });
  latest.current = { layer, held: { player, from, teams, onPlace } };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: (e) => latest.current.layer?.start(latest.current.held, e.nativeEvent.pageX, e.nativeEvent.pageY),
    onPanResponderMove: (e) => latest.current.layer?.move(e.nativeEvent.pageX, e.nativeEvent.pageY),
    onPanResponderRelease: () => latest.current.layer?.end(true),
    onPanResponderTerminate: () => latest.current.layer?.end(false),
  })).current;
  const places: { to: DropTeam; label: string }[] = [...teams.map((team, t) => ({ to: t as 0 | 1, label: `Put on ${team.name}` })), { to: null, label: "Take off the team" }].filter((p) => p.to !== from);
  if (!layer) return null;
  return <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel={`Move ${player.name}`} style={styles.grip}
    accessibilityActions={places.map((p) => ({ name: p.label, label: p.label }))}
    onAccessibilityAction={(e) => { const place = places.find((p) => p.label === e.nativeEvent.actionName); if (place) onPlace(place.to); }}>
    <SymbolView name="line.3.horizontal" size={18} tintColor={colors.avatarGold} />
  </View>;
}

const styles = StyleSheet.create({
  area: { flex: 1 },
  dim: { backgroundColor: withAlpha(colors.black, 0.6) },
  grip: { position: "absolute", right: 0, top: 0, bottom: 0, width: 48, alignItems: "flex-end", justifyContent: "center" },
  boxes: { position: "absolute", left: gutter, right: gutter, height: BOX, flexDirection: "row", gap: GAP },
  box: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderRadius: radius.card, borderWidth: 3, borderColor: withAlpha(colors.gold, 0.4) },
  boxName: { textAlign: "center", fontFamily: fonts.bold, fontSize: 20 },
  current: { opacity: 0.35 },
  on: { borderColor: colors.goldBright, transform: [{ scale: 1.04 }] },
  off: { position: "absolute", left: gutter, right: gutter, height: OFF, alignItems: "center", justifyContent: "center", borderRadius: 16, borderWidth: 3, borderColor: withAlpha(colors.gold, 0.4), backgroundColor: colors.page },
  offText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  ghost: { position: "absolute", left: 0, top: 0, width: GHOST, height: 46, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.goldBright, backgroundColor: colors.page },
  ghostName: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
});
