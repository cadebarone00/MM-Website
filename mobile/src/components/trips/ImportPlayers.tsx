import React, { useEffect, useMemo, useRef, useState } from "react";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import { Animated, LayoutAnimation, PanResponder, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";
import type { TripDraft } from "@/lib/platform/pastTripModel";
import { Avatar } from "~/components/Avatar.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { FriendListItem, GolferResult } from "~/lib/friendsUi.ts";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { colors, fonts, radius, withAlpha } from "~/lib/theme.ts";

type Player = TripDraft["players"][number];
type Person = { id: string; name: string; username: string | null; photoUrl: string | null; me?: true };

/** Accounts show after this many letters (owner 2026-12-09: "show friends first until there is enough typing"). */
const MIN_SEARCH = 2;
const MAX_ROWS = 8;
const numberOrNull = (v: string) => v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v);
/** The other cards glide out of the way (owner 2026-12-09: "like apple apps do it"). */
const smooth = () => LayoutAnimation.configureNext({ duration: 260, update: { type: LayoutAnimation.Types.spring, springDamping: 0.82 },
  create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity }, delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity } });
const GAP = 6; // between cards (styles.column gap)

/** Who matches what was typed: an exact name / @username first, then name / username starting with it, then the rest. */
function rank(people: Person[], words: string): Person[] {
  const score = (p: Person) => {
    const name = p.name.toLowerCase(), user = (p.username ?? "").toLowerCase();
    return name === words || user === words ? 0 : name.startsWith(words) || user.startsWith(words) ? 1 : 2;
  };
  return people.filter((p) => !words || p.name.toLowerCase().includes(words) || (p.username ?? "").toLowerCase().includes(words))
    .sort((a, b) => score(a) - score(b));
}

type Drag = { id: string; from: 0 | 1; to: 0 | 1; index: number; w: number; h: number; x0: number; y0: number };

/**
 * Import a trip → Players (owner 2026-12-09; count and spots 2026-12-14): a big player count (− / + or typed), one search
 * box (nothing shown until typing; then me and my friends first, other accounts once 2 letters are typed, and always
 * "+ Add" for someone without an account), then a spot for every player — filled cards, then Open Spot. Team trips: two columns under the team names; new players land on the left. Hold or slide
 * a card to pick it up; it follows the finger and the other cards open a gap where it will land.
 */
export function ImportPlayers({ players, team, teamNames, showHcp, count, onCount, onAdd, onChange, onRemove, onPlace, onDragging, onMe }: {
  /** How many players the trip had (owner 2026-12-14): the big number; a spot for each. */ count: number; onCount: (n: number) => void;
  /** My own card found again (after the app reopened): mark it as me. */ onMe: (id: string) => void;
  players: Player[]; team: boolean; teamNames: [string, string]; /** Handicaps? Yes (owner 2026-12-09). */ showHcp: boolean;
  /** `me`: it's me (my own account): the parent marks me as this player instead of inviting. */
  onAdd: (player: Omit<Player, "id">, me: boolean) => void; onChange: (id: string, change: Partial<Player>) => void; onRemove: (id: string) => void;
  /** Dropped: the team and its place among that team's players. */ onPlace: (id: string, team: 0 | 1, index: number) => void;
  /** While a card is held (the page shouldn't scroll). */ onDragging: (on: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  // Search shows only after an "Add Player" spot is tapped (owner 2026-12-19); the team of that spot gets the player.
  const [searching, setSearching] = useState<{ team: 0 | 1 | null } | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [me, setMe] = useState<Person | null>(null);
  const [friends, setFriends] = useState<Person[]>([]);
  const [users, setUsers] = useState<Person[]>([]);
  const words = query.trim().toLowerCase().replace(/^@/, "");
  useEffect(() => {
    void apiGet<{ status: string; friends?: FriendListItem[] }>("/api/app/profile?view=friends").then((r) => setFriends(r.ok && r.data.status === "ok" ? r.data.friends ?? [] : []));
    void apiGet<MyProfileReply>("/api/app/profile").then((r) => {
      const page = r.ok ? r.data.page : undefined;
      if (page?.status === "ok") setMe({ id: "me", name: page.profile.identity.displayName, username: page.profile.identity.username, photoUrl: page.profile.identity.avatarSrc, me: true });
    });
  }, []);
  useEffect(() => {
    if (words.length < MIN_SEARCH) { setUsers([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void apiJson<{ golfers?: GolferResult[] }>(`/api/profile/search?q=${encodeURIComponent(words)}`, { signal: controller.signal })
        .then((r) => { if (r.ok) setUsers(r.body.golfers ?? []); });
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [words]);

  const mine = me ? players.find((p) => !p.profileId && p.username === me.username) : undefined;
  const meAdded = !!mine;
  // The person importing is on the trip with their real account (owner 2026-12-09): added on the first visit (an empty
  // list), and found again when coming back. Removing yourself (you didn't play) sticks.
  useEffect(() => {
    if (!me) return;
    if (mine) onMe(mine.id); // adding me (and putting me on a team) is done by the import screen itself
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when my profile has loaded
  const shown = useMemo(() => {
    const added = new Set(players.flatMap((p) => p.profileId ? [p.profileId] : []));
    const others = words.length < MIN_SEARCH ? [] : rank(users.filter((u) => !friends.some((f) => f.id === u.id) && u.username !== me?.username), words);
    return [...(me && !meAdded ? rank([me], words) : []), ...rank(friends, words), ...others].filter((p) => !added.has(p.id)).slice(0, MAX_ROWS);
  }, [friends, users, words, players, me, meAdded]);
  const add = (p: Person | null) => {
    smooth();
    // Every spot taken: the count grows by one for this player.
    if (players.length >= count) onCount(players.length + 1);
    const side = team ? searching?.team ?? nextTeam() : null;
    if (!p) onAdd({ name: query.trim().replace(/^@/, "").slice(0, 120), handicap: null, team: side }, false);
    else onAdd({ name: p.name, ...(p.me ? {} : { profileId: p.id }), username: p.username, photoUrl: p.photoUrl, handicap: null, team: side }, !!p.me);
    setQuery("");
    setSearching(null);
  };

  // ——— Dragging between the two teams ———
  const area = useRef<React.ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0, w: 0 });
  const slots = useRef(new Map<string, { team: 0 | 1; x: number; y: number; w: number; h: number }>()); // card spots, inside `area`
  const columnTop = useRef<[number, number]>([0, 0]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const pos = useRef(new Animated.ValueXY()).current;
  const lift = useRef(new Animated.Value(1)).current;
  const startTouch = useRef({ x: 0, y: 0 });
  const pending = useRef<string | null>(null);
  const granted = useRef(false);
  const columns: [Player[], Player[]] = [players.filter((p) => (p.team ?? 0) === 0), players.filter((p) => p.team === 1)];
  // Spots per team: half each (the left takes the odd one); the empty ones show under each team's players.
  const spots: [number, number] = [Math.ceil(count / 2), Math.floor(count / 2)];
  const nextTeam = (): 0 | 1 => (spots[0] - columns[0].length >= spots[1] - columns[1].length ? 0 : 1);
  const search = useRef<React.ComponentRef<typeof TextInput>>(null);
  const open = (n: number, side: 0 | 1 | null = null) => Array.from({ length: Math.max(0, n) }, (_, i) => <Pressable key={`open-${i}`} accessibilityRole="button" accessibilityLabel="Add player"
    onPress={() => { setSearching({ team: side }); setTimeout(() => search.current?.focus(), 50); }} style={({ pressed }) => [styles.openSpot, pressed && styles.pressed]}>
    <SymbolView name="plus.circle.fill" size={18} tintColor={colors.goldBright} /><Text style={styles.openText}>Add Player</Text></Pressable>);

  const pickUp = (id: string, pageX: number, pageY: number) => {
    const slot = slots.current.get(id);
    if (!slot || dragRef.current) return;
    {
      const w = origin.current.w;
      // Its column's left edge from the area's width now (the cards can lay out before the area knows its width).
      const x0 = slot.team === 1 ? w / 2 + GAP / 2 + 1 : 0;
      const d: Drag = { id, from: slot.team, to: slot.team, index: columns[slot.team].findIndex((p) => p.id === id), w: slot.w, h: slot.h, x0, y0: slot.y };
      startTouch.current = { x: pageX, y: pageY };
      pos.setValue({ x: pageX - origin.current.x - grab.current.x, y: pageY - origin.current.y - grab.current.y });
      dragRef.current = d;
      setDrag(d);
      Animated.spring(lift, { toValue: 1.05, useNativeDriver: true, speed: 30, bounciness: 6 }).start();
      onDragging(true);
      Haptics.selectionAsync().catch(() => {});
    }
  };
  const target = (pageX: number, pageY: number): { to: 0 | 1; index: number } => {
    const d = dragRef.current!;
    const x = pageX - origin.current.x, y = pageY - origin.current.y;
    const to: 0 | 1 = x < origin.current.w / 2 ? 0 : 1;
    // Where it lands: the cards of that team stacked without it (heights from when it was picked up); before the first
    // one whose middle is below the finger.
    let top = columnTop.current[to], index = 0;
    for (const p of columns[to]) {
      if (p.id === d.id) continue;
      const h = slots.current.get(p.id)?.h ?? d.h;
      if (top + h / 2 < y) index++;
      top += h + GAP;
    }
    return { to, index };
  };
  /** Where the space it's going into is, inside the area. */
  const spot = (d: Drag) => {
    let y = columnTop.current[d.to];
    columns[d.to].filter((p) => p.id !== d.id).slice(0, d.index).forEach((p) => { y += (slots.current.get(p.id)?.h ?? d.h) + GAP; });
    return { x: d.to === 1 ? origin.current.w / 2 + GAP / 2 + 1 : 0, y };
  };
  const drop = () => {
    const d = dragRef.current;
    dragRef.current = null;
    pending.current = null;
    granted.current = false;
    onDragging(false);
    if (!d) return;
    // It glides into its space, then settles there.
    Animated.parallel([
      Animated.spring(pos, { toValue: spot(d), useNativeDriver: true, speed: 22, bounciness: 4 }),
      Animated.spring(lift, { toValue: 1, useNativeDriver: true, speed: 22, bounciness: 4 }),
    ]).start(() => {
      setDrag(null);
      if (d.to !== d.from || d.index !== columns[d.from].findIndex((p) => p.id === d.id)) onPlace(d.id, d.to, d.index);
    });
  };
  // Each card takes the touch the moment it's pressed (owner 2026-12-09: "press the card and drag it seamlessly"), then
  // lifts as soon as the finger moves. Taps on the HCP box and × still go to them.
  const moveTo = (pageX: number, pageY: number) => {
    const d = dragRef.current;
    if (!d) return;
    pos.setValue({ x: pageX - origin.current.x - grab.current.x, y: pageY - origin.current.y - grab.current.y });
    const t = target(pageX, pageY);
    if (t.to !== d.to || t.index !== d.index) { const next = { ...d, ...t }; dragRef.current = next; smooth(); setDrag(next); }
  };
  const api = useRef({ pickUp, moveTo, drop });
  api.current = { pickUp, moveTo, drop };
  const press = useRef({ id: "", x: 0, y: 0 });
  // Where on the card the thumb is, so the floating card stays exactly under it (owner 2026-12-09).
  const grab = useRef({ x: 0, y: 0 });
  const cardRefs = useRef(new Map<string, React.ComponentRef<typeof View>>());
  const responders = useRef(new Map<string, ReturnType<typeof PanResponder.create>>());
  const responder = (id: string) => {
    let r = responders.current.get(id);
    if (!r) {
      r = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => !dragRef.current,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          press.current = { id, x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          const { pageX, pageY } = e.nativeEvent;
          area.current?.measureInWindow((x, y, w) => { origin.current = { x, y, w }; });
          cardRefs.current.get(id)?.measureInWindow((x, y) => { grab.current = { x: pageX - x, y: pageY - y }; });
        },
        onPanResponderMove: (e, g) => {
          if (!dragRef.current && Math.hypot(g.dx, g.dy) > 3) api.current.pickUp(id, press.current.x, press.current.y);
          api.current.moveTo(e.nativeEvent.pageX, e.nativeEvent.pageY);
        },
        onPanResponderRelease: () => api.current.drop(),
        onPanResponderTerminate: () => api.current.drop(),
      });
      responders.current.set(id, r);
    }
    return r;
  };

  const card = (p: Player, t: 0 | 1, hidden = false) => <View key={p.id} ref={(v) => { if (v) cardRefs.current.set(p.id, v); }} style={hidden ? styles.held : undefined} pointerEvents={hidden ? "box-only" : "auto"}
    onLayout={(e) => { if (dragRef.current) return; const { x, y, width, height } = e.nativeEvent.layout; slots.current.set(p.id, { team: t, x: x + (t === 1 ? origin.current.w / 2 + GAP / 2 + 1 : 0), y, w: width, h: height }); }}
    {...responder(p.id).panHandlers}
    accessibilityActions={[{ name: "activate", label: `Move to ${teamNames[t === 0 ? 1 : 0].trim() || `Team ${t === 0 ? 2 : 1}`}` }]}
    onAccessibilityAction={() => onPlace(p.id, t === 0 ? 1 : 0, columns[t === 0 ? 1 : 0].length)}>
    <Card player={p} showHcp={showHcp} onHandicap={(h) => onChange(p.id, { handicap: h })} onRemove={() => { smooth(); onRemove(p.id); }} />
  </View>;
  const gap = drag ? <View key="gap" style={[styles.gap, { height: drag.h }]} /> : null;

  return <View style={styles.wrap}>
    {/* How many played (owner 2026-12-14): − / + or type it; never fewer than the players already listed. */}
    <View style={styles.counter}>
      {/* Typed: kept as typed until done, then set (never below the players already listed). */}
      <TextInput value={typed ?? String(count)} keyboardType="number-pad" returnKeyType="done" maxLength={2} selectTextOnFocus accessibilityLabel="Number of players" style={styles.countValue}
        onChangeText={(v) => setTyped(v.replace(/\D/g, ""))}
        onEndEditing={() => { const n = Math.trunc(Number(typed)); if (typed !== null && n >= 1) onCount(Math.min(64, Math.max(players.length, n))); setTyped(null); }} />
      <AppleStepper label="players" minusDisabled={count <= Math.max(1, players.length)} plusDisabled={count >= 64}
        onMinus={() => onCount(Math.max(1, players.length, count - 1))} onPlus={() => onCount(Math.min(64, count + 1))} />
    </View>
    {searching && <TextInput ref={search} value={query} onChangeText={setQuery} placeholder={searching.team === null ? "Search name or username" : `Add to ${teamNames[searching.team].trim() || `Team ${searching.team + 1}`}`}
      placeholderTextColor={colors.searchFaint} autoCapitalize="none" autoCorrect={false} autoFocus returnKeyType="done"
      onBlur={() => { if (!query.trim()) setSearching(null); }} style={styles.search} accessibilityLabel="Search name or username" maxLength={120} />}
    {/* Suggestions and friends only once something is typed (owner 2026-12-14). */}
    {searching && query.trim() !== "" && <View style={styles.results}>
      {shown.map((p) => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Add ${p.me ? "yourself" : p.name}`} onPress={() => add(p)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
        <Avatar name={p.name} photoUrl={p.photoUrl} size={30} />
        <View style={{ flex: 1 }}><Text style={styles.resultName} numberOfLines={1}>{p.name}{p.me ? <Text style={styles.handle}>  You</Text> : null}</Text>{p.username ? <Text style={styles.handle} numberOfLines={1}>@{p.username}</Text> : null}</View>
        <Text style={styles.plus}>+</Text>
      </Pressable>)}
      {query.trim() ? <Pressable accessibilityRole="button" onPress={() => add(null)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
        <Text style={styles.addRow} numberOfLines={1}>+ Add &quot;{query.trim()}&quot;</Text>
      </Pressable> : null}
    </View>}

    {team ? <View ref={area} style={styles.columns} onLayout={(e) => { origin.current.w = e.nativeEvent.layout.width; }}>
      {([0, 1] as const).map((t) => <View key={t} style={styles.column}>
        <Text style={styles.columnTitle} numberOfLines={1} onLayout={(e) => { columnTop.current[t] = e.nativeEvent.layout.height + 6; }}>{teamNames[t].trim() || `Team ${t + 1}`}</Text>
        {(() => {
          // The held card stays mounted (it owns the finger) but takes no space and can't be seen; the gap shows where it lands.
          const held = drag ? columns[t].find((p) => p.id === drag.id) : undefined;
          const list = columns[t].filter((p) => p.id !== drag?.id).map((p) => card(p, t));
          if (drag && drag.to === t) list.splice(drag.index, 0, gap!);
          if (held) list.push(card(held, t, true));
          return [...list, ...open(spots[t] - columns[t].length, t)];
        })()}
      </View>)}
      {drag && (() => { const p = players.find((x) => x.id === drag.id); return p ? <Animated.View pointerEvents="none" style={[styles.lifted, { width: drag.w, transform: [...pos.getTranslateTransform(), { scale: lift }] }]}>
        <Card player={p} showHcp={showHcp} onHandicap={() => {}} onRemove={() => {}} />
      </Animated.View> : null; })()}
    </View> : <View style={styles.list}>
      {players.map((p) => <Card key={p.id} player={p} showHcp={showHcp} onHandicap={(h) => onChange(p.id, { handicap: h })} onRemove={() => { smooth(); onRemove(p.id); }} />)}
      {open(count - players.length)}
    </View>}
  </View>;
}

/** One small player card (owner 2026-12-09: "smaller with a tiny box for handicap"): photo, name, @username, HCP box, ×. */
function Card({ player, showHcp, onHandicap, onRemove }: { player: Player; showHcp: boolean; onHandicap: (h: number | null) => void; onRemove: () => void }) {
  const [hcp, setHcp] = useState(player.handicap === null ? "" : String(player.handicap < 0 ? `+${-player.handicap}` : player.handicap));
  return <View style={styles.card}>
    <Avatar name={player.name || "?"} photoUrl={player.photoUrl ?? null} size={24} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={styles.cardName} numberOfLines={1}>{player.name}</Text>
      {/* Same height with or without an account (owner 2026-12-09): a guest gets "Guest" on the second line. */}
      <Text style={styles.cardHandle} numberOfLines={1}>{player.username ? `@${player.username}` : "Guest"}</Text>
    </View>
    {showHcp && <TextInput value={hcp} onChangeText={(v) => { setHcp(v); onHandicap(numberOrNull(v.replace(/^\+/, "-"))); }} placeholder="HCP" placeholderTextColor={colors.searchFaint}
      keyboardType="numbers-and-punctuation" style={styles.hcp} accessibilityLabel={`${player.name} handicap`} maxLength={4} selectTextOnFocus />}
    <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${player.name}`} hitSlop={8} onPress={onRemove}><Text style={styles.remove}>×</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  counter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 22, paddingVertical: 4 },
  countButton: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  countOff: { opacity: 0.35 },
  countSign: { fontFamily: fonts.bold, fontSize: 26, color: colors.goldBright, marginTop: -3 },
  countValue: { minWidth: 86, textAlign: "center", fontFamily: fonts.bold, fontSize: 52, color: colors.cream, padding: 0 },
  openSpot: { minHeight: 44, flexDirection: "row", gap: 6, borderRadius: radius.close, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: withAlpha(colors.white, 0.03), alignItems: "center", justifyContent: "center" },
  openText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  search: { minHeight: 46, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.inputOnMaroon, color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  results: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom, overflow: "hidden" },
  result: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  pressed: { backgroundColor: withAlpha(colors.white, 0.08) },
  resultName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  handle: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
  plus: { fontFamily: fonts.bold, fontSize: 20, color: colors.goldBright },
  addRow: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  columns: { flexDirection: "row", gap: 8, alignItems: "flex-start", minHeight: 120 },
  column: { flex: 1, gap: 6, minWidth: 0, minHeight: 120 },
  columnTitle: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase", textAlign: "center" },
  list: { gap: 6 },
  card: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6, paddingHorizontal: 7, borderRadius: radius.close, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardName: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  cardHandle: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk },
  hcp: { width: 36, height: 26, paddingHorizontal: 2, paddingVertical: 0, borderRadius: 6, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.inputOnMaroon, color: colors.cream, fontFamily: fonts.regular, fontSize: 12, textAlign: "center" },
  remove: { fontFamily: fonts.bold, fontSize: 16, color: colors.errorOnMaroon },
  gap: {},
  held: { position: "absolute", left: 0, right: 0, top: 0, opacity: 0 },
  lifted: { position: "absolute", left: 0, top: 0, zIndex: 10, shadowColor: colors.black, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
